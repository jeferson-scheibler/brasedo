import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  ClampToEdgeWrapping,
  CylinderGeometry,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  type Curve,
} from 'three'
import { sorteio } from '../planta'
import type { Pecas } from './pecas'

const v = (x: number, y: number, z: number) => new Vector3(x, y, z)

/** Sequência de sorteios que se repete para a mesma semente. */
function dado(semente: string) {
  let n = Math.floor(sorteio(semente) * 0xffffffff)
  return () => {
    n = (n + 0x6d2b79f5) | 0
    let t = Math.imul(n ^ (n >>> 15), 1 | n)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Tufo {
  centro: Vector3
  rumo: Vector3
  tamanho: number
}

interface Galho {
  curva: Curve<Vector3>
  grossura: number
  tufos: Tufo[]
}

/** Copa em candelabro: galhos nus que saem do alto e sobem na ponta. */
function esqueleto(alto: number, semente: string): Galho[] {
  const r = dado(semente)
  const raio = alto * (0.265 + 0.04 * r())
  const galhos: Galho[] = []
  const brotar = (
    saida: number,
    volta: number,
    alcance: number,
    chegada: number,
    tufos: number,
  ) => {
    const [cx, cz] = [Math.cos(volta), Math.sin(volta)]
    const curva = new CatmullRomCurve3([
      v(0, saida, 0),
      v(cx * alcance * 0.42, saida + (chegada - saida) * 0.18, cz * alcance * 0.42),
      v(cx * alcance * 0.8, saida + (chegada - saida) * 0.58, cz * alcance * 0.8),
      v(cx * alcance, chegada, cz * alcance),
    ])
    const galho: Galho = { curva, grossura: alto * 0.0052, tufos: [] }
    galhos.push(galho)
    for (let i = 0; i < tufos; i++) {
      const t = 1 - (i / tufos) * 0.5
      const ponto = curva.getPoint(t)
      const lado = i === 0 ? 0 : (i % 2 ? 1 : -1) * alto * (0.05 + 0.035 * r())
      const centro = ponto
        .clone()
        .add(v(-cz * lado, i === 0 ? 0 : alto * (0.012 + 0.03 * r()), cx * lado))
      if (i > 0) {
        const raminho = new CatmullRomCurve3([
          curva.getPoint(t - 0.1),
          ponto.lerp(centro, 0.5),
          centro,
        ])
        galhos.push({ curva: raminho, grossura: alto * 0.0028, tufos: [] })
      }
      galho.tufos.push({
        centro,
        rumo: v(cx * 0.75 - cz * lado * 2, 0.75, cz * 0.75 + cx * lado * 2).normalize(),
        tamanho: alto * (0.066 + 0.024 * r()) * (i === 0 ? 1.12 : 0.9),
      })
    }
  }
  const quantos = 25
  for (let i = 0; i < quantos; i++) {
    const t = i / (quantos - 1)
    const subida = t ** 1.15 * 1.45
    brotar(
      alto * (0.67 + 0.29 * t),
      i * 2.39996 + 0.5 * r(),
      raio * Math.max(0.06, Math.cos(subida) ** 0.75) * (0.84 + 0.28 * r()),
      alto * (0.765 + 0.215 * Math.sin(subida) + 0.03 * r()),
      t > 0.85 ? 2 : 4,
    )
  }
  // Galhos velhos que sobraram abaixo da copa.
  for (let i = 0; i < 3; i++) {
    const saida = alto * (0.44 + 0.17 * r())
    brotar(saida, r() * 6.28, raio * (0.3 + 0.25 * r()), saida + alto * 0.035, 1)
  }
  return galhos
}

/** Tubo que afina do pé para a ponta. */
function ramo(
  curva: Curve<Vector3>,
  grossura: number,
  ponta: number,
  passos: number,
  lados: number,
) {
  const tubo = new TubeGeometry(curva, passos, grossura, lados)
  const posicao = tubo.getAttribute('position')
  const ponto = new Vector3()
  for (let i = 0; i <= passos; i++) {
    const eixo = curva.getPointAt(i / passos)
    const fator = 1 + (ponta / grossura - 1) * (i / passos)
    for (let j = 0; j <= lados; j++) {
      const k = i * (lados + 1) + j
      ponto.fromBufferAttribute(posicao, k).sub(eixo).multiplyScalar(fator).add(eixo)
      posicao.setXYZ(k, ponto.x, ponto.y, ponto.z)
    }
  }
  return tubo
}

/** Pompom de grimpas: folhas cruzadas, iluminadas como um volume só. */
function pompom({ centro, rumo, tamanho }: Tufo, meio: Vector3, r: () => number) {
  const FOLHAS = 8
  const posicoes: number[] = []
  const normais: number[] = []
  const uvs: number[] = []
  const lado = new Vector3()
  const cima = new Vector3()
  const normal = new Vector3()
  for (let i = 0; i < FOLHAS; i++) {
    const [abre, volta] = [i < 2 ? 0.25 : 0.55 + 0.75 * r(), i * 2.4 + r()]
    cima
      .set(Math.cos(volta) * Math.sin(abre), Math.cos(abre), Math.sin(volta) * Math.sin(abre))
      .lerp(rumo, 0.38)
      .normalize()
    lado
      .set(r() - 0.5, (r() - 0.5) * 0.5, r() - 0.5)
      .cross(cima)
      .normalize()
    const altura = tamanho * (0.95 + 0.3 * r())
    const canto = (u: number, w: number) => {
      const p = centro
        .clone()
        .addScaledVector(lado, (u - 0.5) * altura * 1.25)
        .addScaledVector(cima, (w - 0.1) * altura)
      posicoes.push(p.x, p.y, p.z)
      normal
        .copy(p)
        .sub(centro)
        .divideScalar(tamanho)
        .add(p.clone().sub(meio).normalize().multiplyScalar(0.8))
        .normalize()
      normais.push(normal.x, normal.y, normal.z)
      uvs.push(u, w)
    }
    for (const [u, w] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ] as const)
      canto(u, w)
  }
  const geometria = new BufferGeometry()
  geometria.setAttribute('position', new BufferAttribute(new Float32Array(posicoes), 3))
  geometria.setAttribute('normal', new BufferAttribute(new Float32Array(normais), 3))
  geometria.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
  return geometria
}

export function plantarAraucaria(
  pecas: Pecas,
  x: number,
  z: number,
  alto: number,
  semente: string,
) {
  const r = dado(`${semente}folhas`)
  const inclina = (r() - 0.5) * 0.12
  const [pe, topo] = [alto * 0.024, alto * 0.0125]
  const tronco = new CylinderGeometry(topo, pe, alto * 0.97, 16, 30, true)
  tronco.translate(0, alto * 0.485, 0)
  const casca = tronco.getAttribute('position')
  const uv = tronco.getAttribute('uv')
  for (let i = 0; i < casca.count; i++) {
    const y = casca.getY(i)
    const raiz = 1 + 0.75 * Math.exp(-y * 7) + 0.05 * Math.sin(y * 9 + i)
    casca.setXYZ(i, casca.getX(i) * raiz + inclina * Math.sin(y * 0.6), y, casca.getZ(i) * raiz)
    uv.setXY(i, uv.getX(i) * 2, y * 0.95)
  }
  tronco.computeVertexNormals()
  const lugar = { x, z }
  pecas.por('casca', tronco, '#d8c8b8', {
    ...lugar,
    sombra: (_, y) => (y > alto * 0.7 ? 0.8 : 1.15 + 0.35 * Math.min(1, y / 2)),
  })

  const meio = v(0, alto * 0.74, 0)
  for (const { curva, grossura, tufos } of esqueleto(alto, semente)) {
    pecas.por('casca', ramo(curva, grossura, grossura * 0.45, 9, 5), '#c0ac9a', {
      ...lugar,
      sombra: () => 0.7,
    })
    for (const tufo of tufos) {
      const tom = ['#cdd8c6', '#b9cbbb', '#d8d6b6', '#a9c0b0'][Math.floor(r() * 4)]
      const { centro, tamanho } = tufo
      pecas.por('grimpa', pompom(tufo, meio, r), tom, {
        ...lugar,
        // O miolo da copa quase não vê o céu.
        sombra: (px, y, pz) => {
          const fora = Math.hypot(px - x, (y - meio.y) * 1.1, pz - z) / (alto * 0.3)
          const cima = (y - centro.y) / tamanho
          return Math.min(1.2, 0.16 + 0.42 * fora ** 1.8 + 0.55 * Math.max(0, cima) ** 1.3)
        },
      })
    }
  }
}

type Tom = readonly [number, number, number]

/** Folha de desenho em memória, para traçar grimpas fio a fio. */
class Prancha {
  readonly #dados: Uint8Array

  constructor(
    readonly largura: number,
    readonly altura: number,
    fundo: Tom,
  ) {
    this.#dados = new Uint8Array(largura * altura * 4)
    for (let i = 0; i < this.#dados.length; i += 4) this.#dados.set([...fundo, 0], i)
  }

  traco(x0: number, y0: number, x1: number, y1: number, grossura: number, cor: Tom) {
    const passos = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.4))
    for (let i = 0; i <= passos; i++) {
      const t = i / passos
      this.#ponto(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, grossura * (1 - 0.55 * t), cor)
    }
  }

  #ponto(x: number, y: number, raio: number, cor: Tom) {
    for (let py = Math.floor(y - raio); py <= Math.ceil(y + raio); py++) {
      for (let px = Math.floor(x - raio); px <= Math.ceil(x + raio); px++) {
        if (px < 0 || py < 0 || px >= this.largura || py >= this.altura) continue
        const alfa = Math.min(1, Math.max(0, raio + 0.5 - Math.hypot(px - x, py - y)))
        if (alfa === 0) continue
        const k = (py * this.largura + px) * 4
        const d = this.#dados
        for (const c of [0, 1, 2] as const) d[k + c] = (d[k + c] ?? 0) * (1 - alfa) + cor[c] * alfa
        d[k + 3] = Math.max(d[k + 3] ?? 0, alfa * 255)
      }
    }
  }

  revelar() {
    const textura = new DataTexture(this.#dados, this.largura, this.altura)
    textura.wrapS = textura.wrapT = ClampToEdgeWrapping
    textura.magFilter = LinearFilter
    textura.minFilter = LinearMipmapLinearFilter
    textura.generateMipmaps = true
    textura.anisotropy = 4
    textura.needsUpdate = true
    return textura
  }
}

/** O desenho é sempre o mesmo; guarda-se a prancha para as próximas cenas. */
const prontas = new Map<string, Prancha>()
function desenhada(nome: string, desenhar: () => Prancha) {
  const prancha = prontas.get(nome) ?? desenhar()
  prontas.set(nome, prancha)
  return prancha.revelar()
}

/** Leque de grimpas, com as acículas duras em volta de cada raminho. */
function desenharGrimpa() {
  const LADO = 512
  const prancha = new Prancha(LADO, LADO, [44, 62, 38])
  const r = dado('grimpa')
  const RAMOS = 13
  for (let i = 0; i < RAMOS; i++) {
    const abre = (((i * 5) % RAMOS) / (RAMOS - 1) - 0.5) * 2.7
    const longe = LADO * (0.66 + 0.2 * r()) * (1 - 0.17 * Math.abs(abre))
    let [x, y] = [LADO / 2, LADO * 0.08]
    const PASSOS = 52
    for (let k = 0; k < PASSOS; k++) {
      const t = k / PASSOS
      const rumo = abre * (1 - 0.32 * t)
      const [nx, ny] = [
        x + (Math.sin(rumo) * longe) / PASSOS,
        y + (Math.cos(rumo) * longe) / PASSOS,
      ]
      prancha.traco(x, y, nx, ny, 2.6, [82, 72, 48])
      for (const lado of [-1, 1, -0.45, 0.45]) {
        const angulo = rumo + lado * (0.75 + 0.3 * r())
        const fio = LADO * (0.052 + 0.024 * r()) * (1 - 0.35 * t)
        const luz = 0.62 + 0.38 * r() + 0.3 * t
        prancha.traco(x, y, x + Math.sin(angulo) * fio, y + Math.cos(angulo) * fio, 2.1, [
          Math.min(255, 70 * luz + 22 * t),
          Math.min(255, 98 * luz + 18 * t),
          Math.min(255, 60 * luz),
        ])
      }
      ;[x, y] = [nx, ny]
    }
  }
  return prancha
}

/** Casca grossa em anéis partidos, com manchas de líquen. */
function desenharCasca() {
  const [L, A] = [128, 256]
  const prancha = new Prancha(L, A, [70, 60, 52])
  const r = dado('casca')
  for (let y = 0; y < A; y += 7) {
    for (let x = -10; x < L + 10;) {
      const placa = 9 + 24 * r()
      const nivel = y + 5 * r()
      const luz = 0.62 + 0.5 * r()
      const liquen = r() < 0.12
      const cor: Tom = liquen ? [178, 180, 160] : [150 * luz, 130 * luz, 112 * luz]
      for (let k = 0; k < 3; k++) {
        const dy = nivel + k * 1.7
        const claro = 1.1 - 0.2 * k
        prancha.traco(x + 2 * r(), dy, x + placa - 3 * r(), dy + 2.4 * (r() - 0.5), 1.5, [
          Math.min(255, cor[0] * claro),
          Math.min(255, cor[1] * claro),
          Math.min(255, cor[2] * claro),
        ])
      }
      x += placa
    }
  }
  return prancha
}

export const MATA = { especies: 5, largura: 0.78, altura: 1.14 }

/** Retratos das árvores para os morros: três araucárias e dois capões de mato. */
function desenharMata() {
  const [L, A] = [144, 210]
  const prancha = new Prancha(L * MATA.especies, A, [90, 90, 90])
  const escala = A / MATA.altura
  for (let especie = 0; especie < MATA.especies; especie++) {
    const r = dado(`mata${String(especie)}`)
    const centro = L * (especie + 0.5)
    const cinza = (luz: number): Tom => {
      const n = Math.min(255, Math.max(20, luz * 255))
      return [n, n, n]
    }
    if (especie > 2) {
      const copas = Array.from({ length: 9 }, () => ({
        x: (r() - 0.5) * L * 0.66,
        y: A * (0.04 + 0.24 * r()),
        raio: L * (0.1 + 0.08 * r()),
      })).sort((a, b) => b.y - a.y)
      for (const { x, y, raio } of copas) {
        for (let i = 0; i < 260; i++) {
          const [volta, d] = [r() * 6.28, Math.sqrt(r()) * raio * (0.88 + 0.2 * r())]
          const [dx, dy] = [Math.cos(volta) * d, Math.sin(volta) * d]
          const luz = 0.34 + (0.2 * (dy - dx * 0.7)) / raio + 0.14 * r()
          const px = centro + x + dx
          prancha.traco(px, y + dy, px + 3 * (r() - 0.5), y + dy + 3 * r(), 1.9, cinza(luz))
        }
      }
      continue
    }
    const galhos = esqueleto(1, `retrato${String(especie)}`)
    prancha.traco(centro, 0, centro, escala * 0.95, 3.2, cinza(0.42))
    for (const { curva, grossura } of galhos) {
      const pontos = curva.getPoints(6)
      pontos.slice(1).forEach((p, i) => {
        const a = pontos[i] ?? p
        prancha.traco(
          centro + a.x * escala,
          a.y * escala,
          centro + p.x * escala,
          p.y * escala,
          Math.max(0.9, grossura * escala),
          cinza(0.28),
        )
      })
    }
    const tufos = galhos.flatMap((galho) => galho.tufos).sort((a, b) => a.centro.z - b.centro.z)
    for (const { centro: c, rumo, tamanho } of tufos) {
      const [x, y] = [centro + c.x * escala, c.y * escala]
      const base = 0.3 + 0.55 * (c.y - 0.74) - 0.4 * c.x + 0.3 * c.z
      for (let i = 0; i < 55; i++) {
        const volta = r() * 6.28
        const abre = Math.sqrt(r())
        const [dx, dy] = [
          Math.cos(volta) * abre + rumo.x * 0.35,
          Math.sin(volta) * abre * 0.85 + 0.4,
        ]
        const longe = tamanho * escala * (0.55 + 0.35 * r())
        const luz = base + 0.16 * dy - 0.1 * dx + 0.12 * r()
        prancha.traco(
          x + dx * longe * 0.35,
          y + dy * longe * 0.35,
          x + dx * longe,
          y + dy * longe,
          1.35,
          cinza(luz),
        )
      }
    }
  }
  return prancha
}

const colorida = (textura: DataTexture) => {
  textura.colorSpace = SRGBColorSpace
  return textura
}
export const texturaGrimpa = () => colorida(desenhada('grimpa', desenharGrimpa))
export const texturaCasca = () => colorida(desenhada('casca', desenharCasca))
export const texturaMata = () => desenhada('mata', desenharMata)
