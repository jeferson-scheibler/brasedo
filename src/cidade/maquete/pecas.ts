import {
  BoxGeometry,
  BufferAttribute,
  Color,
  ExtrudeGeometry,
  Group,
  Matrix4,
  Mesh,
  Path,
  Shape,
  Vector2,
  type BufferGeometry,
  type Material,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type Acabamento =
  'tecido' | 'tinta' | 'ouro' | 'vidro' | 'halo' | 'folhas' | 'pedra' | 'casca' | 'grimpa'

/** Camada que a câmera vê, mas o reflexo do rio ignora. */
export const SO_VISTA = 1

export interface Ajuste {
  x?: number
  y?: number
  z?: number
  giroX?: number
  giroY?: number
  giroZ?: number
  /** Acompanha a curva da lombada. */
  curva?: (x: number) => number
  /** Parede em que a peça é encaixada, depois da curva. */
  parede?: Matrix4
  /** Escurece cantos e encontros, como a luz faria. */
  sombra?: (x: number, y: number, z: number) => number
  /** Quanto fogo é preciso para esta janela acender. */
  sorte?: number
  /** Retângulo da peça que recebe a textura inteira: x, y, largura, altura. */
  quadro?: readonly [number, number, number, number]
  /** Eixo ao longo do qual as folhas se empilham. */
  folhas?: 'x' | 'y'
}

const ATRIBUTOS = new Set(['position', 'normal', 'uv'])
const matriz = new Matrix4()
const tinta = new Color()

/** Junta as peças por acabamento, para desenhar cada construção em poucas chamadas. */
export class Pecas {
  readonly #partes = new Map<Acabamento, BufferGeometry[]>()

  por(
    acabamento: Acabamento,
    original: BufferGeometry,
    cor = '#ffffff',
    ajuste: Ajuste = {},
  ): this {
    const { x = 0, y = 0, z = 0, giroX = 0, giroY = 0, giroZ = 0 } = ajuste
    const peca = original.index ? original.toNonIndexed() : original
    for (const nome of Object.keys(peca.attributes)) {
      if (!ATRIBUTOS.has(nome)) peca.deleteAttribute(nome)
    }
    if (giroX) peca.applyMatrix4(matriz.makeRotationX(giroX))
    if (giroY) peca.applyMatrix4(matriz.makeRotationY(giroY))
    if (giroZ) peca.applyMatrix4(matriz.makeRotationZ(giroZ))
    peca.translate(x, y, z)

    const posicao = peca.getAttribute('position')
    const uv = peca.getAttribute('uv')
    const cores = new Float32Array(posicao.count * 3)
    tinta.set(cor)
    for (let i = 0; i < posicao.count; i++) {
      const px = posicao.getX(i)
      const py = posicao.getY(i)
      const pz = posicao.getZ(i)
      if (ajuste.curva) posicao.setZ(i, pz + ajuste.curva(px))
      if (ajuste.quadro) {
        const [qx, qy, ql, qa] = ajuste.quadro
        uv.setXY(i, (px - qx) / ql, (py - qy) / qa)
      }
      if (ajuste.folhas) uv.setXY(i, 0, (ajuste.folhas === 'x' ? px : py) * 3.2)
      const luz = ajuste.sombra?.(px, py, pz) ?? 1
      cores.set([tinta.r * luz, tinta.g * luz, tinta.b * luz], i * 3)
    }
    if (ajuste.parede) peca.applyMatrix4(ajuste.parede)
    peca.setAttribute('color', new BufferAttribute(cores, 3))
    if (acabamento === 'vidro' || acabamento === 'halo') {
      const sorte = new Float32Array(posicao.count).fill(ajuste.sorte ?? 0)
      peca.setAttribute('sorte', new BufferAttribute(sorte, 1))
    }
    const lista = this.#partes.get(acabamento) ?? []
    lista.push(peca)
    this.#partes.set(acabamento, lista)
    return this
  }

  montar(materiais: Record<Acabamento, Material>): Group {
    const grupo = new Group()
    for (const [acabamento, partes] of this.#partes) {
      const malha = new Mesh(mergeGeometries(partes), materiais[acabamento])
      for (const parte of partes) parte.dispose()
      malha.name = acabamento
      malha.castShadow = acabamento !== 'halo' && acabamento !== 'vidro'
      malha.receiveShadow = malha.castShadow
      if (acabamento === 'halo') malha.renderOrder = 2
      if (acabamento === 'grimpa') malha.layers.set(SO_VISTA)
      grupo.add(malha)
    }
    this.#partes.clear()
    return grupo
  }
}

export const caixa = (l: number, a: number, p: number) => new BoxGeometry(l, a, p)

export const extrudar = (forma: Shape, fundo: number) =>
  new ExtrudeGeometry(forma, { depth: fundo, bevelEnabled: false, curveSegments: 7 })

const contornoArco = <T extends Path>(traco: T, l: number, a: number): T => {
  traco.moveTo(-l / 2, 0)
  traco.lineTo(l / 2, 0)
  traco.lineTo(l / 2, a - l / 2)
  traco.absarc(0, a - l / 2, l / 2, 0, Math.PI, false)
  traco.lineTo(-l / 2, 0)
  return traco
}

export const arco = (l: number, a: number) => contornoArco(new Shape(), l, a)

export function molduraArco(l: number, a: number, borda: number) {
  const forma = contornoArco(new Shape(), l + 2 * borda, a + borda)
  forma.holes.push(contornoArco(new Path(), l, a))
  return forma
}

const VOLTA = 0.17
const PASSOS = 14

export const curvaDaLombada = (l: number) => (x: number) =>
  VOLTA * Math.max(0, 1 - ((2 * x) / l) ** 2)

/** Extruda uma planta baixa para cima e arredonda a luz na frente curva. */
function erguer(pontos: Vector2[], altura: number, l: number): BufferGeometry {
  const corpo = extrudar(new Shape(pontos), altura)
  corpo.rotateX(-Math.PI / 2)
  const posicao = corpo.getAttribute('position')
  const normal = corpo.getAttribute('normal')
  for (let i = 0; i < posicao.count; i++) {
    if (normal.getZ(i) < 0.3 || Math.abs(normal.getY(i)) > 0.5) continue
    const inclina = (8 * VOLTA * posicao.getX(i)) / l ** 2
    const modulo = Math.hypot(inclina, 1)
    normal.setXYZ(i, inclina / modulo, 0, 1 / modulo)
  }
  return corpo
}

function frente(l: number, sobra: number): Vector2[] {
  const total = l + 2 * sobra
  const curva = curvaDaLombada(total)
  return Array.from({ length: PASSOS + 1 }, (_, i) => {
    const x = -total / 2 + (total * i) / PASSOS
    return new Vector2(x, -curva(x) - sobra)
  })
}

/** Capa dura: lombada curva, sulco da dobradiça e as duas pastas. */
export function capa(l: number, a: number, p: number, espessura: number) {
  const m = l / 2
  const sulco = 0.035
  return erguer(
    [
      new Vector2(-m, p),
      new Vector2(-m, 0.27),
      new Vector2(-m + sulco, 0.2),
      new Vector2(-m, 0.13),
      ...frente(l, 0),
      new Vector2(m, 0.13),
      new Vector2(m - sulco, 0.2),
      new Vector2(m, 0.27),
      new Vector2(m, p),
      new Vector2(m - espessura, p),
      new Vector2(m - espessura, espessura),
      new Vector2(-m + espessura, espessura),
      new Vector2(-m + espessura, p),
    ],
    a,
    l,
  )
}

/** Placa com a mesma planta do livro; serve de base, cornija e miolo. */
export function laje(l: number, a: number, p: number, sobra = 0) {
  const m = l / 2 + sobra
  return erguer([...frente(l, sobra), new Vector2(m, p + sobra), new Vector2(-m, p + sobra)], a, l)
}

/** Nervura da encadernação: um filete que cruza a lombada. */
export function nervura(l: number, a: number, saliencia: number) {
  const m = l / 2 + saliencia
  return erguer([...frente(l, saliencia), new Vector2(m, 0.1), new Vector2(-m, 0.1)], a, l)
}
