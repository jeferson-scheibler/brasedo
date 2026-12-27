import {
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  LineCurve3,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Matrix4,
} from 'three'
import { sorteio } from '../planta'
import { criarMateriais, VELA, type Ambiente } from './materiais'
import { caixa, Pecas } from './pecas'

const FERRO = '#1f1c1d'
const COURO = '#4a2f22'
const PAPEL = '#f1e4c8'

const cano = (de: Vector3, ate: Vector3, raio: number) =>
  new TubeGeometry(new LineCurve3(de, ate), 1, raio, 6)
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)

/** Quem lê: pala, chapéu e o livro aberto no colo, à beira do cais. */
export function criarLeitor(ambiente: Ambiente) {
  const grupo = new Group()
  const pecas = new Pecas()
  const pala = (de: number, ate: number) => {
    const raio = (y: number) => 0.055 + 0.2 * (1 - y / 0.4) ** 0.8
    const perfil = Array.from({ length: 5 }, (_, i) => {
      const y = de + ((ate - de) * i) / 4
      return new Vector2(raio(y), y)
    })
    return new LatheGeometry(perfil, 22).scale(1.08, 1, 0.92)
  }
  for (const [de, ate, cor] of [
    [0, 0.035, '#e9d9b8'],
    [0.035, 0.09, '#7d2a22'],
    [0.09, 0.105, '#e9d9b8'],
    [0.105, 0.125, '#33251f'],
    [0.125, 0.14, '#e9d9b8'],
    [0.14, 0.395, '#8f3226'],
  ] as const) {
    pecas.por('tinta', pala(de, ate), cor, {
      sombra: (x, _, z) => 0.86 + 0.14 * Math.sin(Math.atan2(z, x) * 9),
    })
  }
  pecas
    .por('tinta', new TorusGeometry(0.062, 0.026, 8, 18), '#d9c9a4', { giroX: Math.PI / 2, y: 0.4 })
    .por('tinta', new SphereGeometry(0.078, 18, 14).scale(0.92, 1.05, 1), '#a8714d', {
      y: 0.475,
      z: 0.02,
    })
    .por('tinta', new SphereGeometry(0.012, 8, 6), '#94603f', { y: 0.465, z: 0.1 })
    .por('tinta', new SphereGeometry(0.079, 16, 10).scale(0.95, 0.9, 0.9), '#2a1c17', {
      y: 0.485,
      z: -0.012,
    })
    .por('tinta', new CylinderGeometry(0.185, 0.19, 0.012, 28), COURO, {
      giroX: 0.16,
      y: 0.525,
      z: 0.012,
    })
    .por('tinta', new CylinderGeometry(0.066, 0.083, 0.085, 20), COURO, {
      giroX: 0.16,
      y: 0.565,
      z: 0.006,
    })
    .por('tinta', new CylinderGeometry(0.085, 0.086, 0.02, 20), '#c2402a', {
      giroX: 0.16,
      y: 0.538,
      z: 0.01,
    })
  for (const lado of [-1, 1]) {
    pecas
      .por('tinta', cano(v(lado * 0.07, 0.05, 0.1), v(lado * 0.085, 0.045, 0.33), 0.042), '#39322f')
      .por('tinta', cano(v(lado * 0.085, 0.05, 0.32), v(lado * 0.09, -0.2, 0.35), 0.038), '#39322f')
      .por('tinta', caixa(0.065, 0.055, 0.13), COURO, { x: lado * 0.09, y: -0.225, z: 0.385 })
      .por('tinta', new SphereGeometry(0.024, 10, 8), '#a8714d', {
        x: lado * 0.085,
        y: 0.175,
        z: 0.255,
      })
      .por('tinta', caixa(0.12, 0.012, 0.165), '#274b52', {
        giroZ: lado * 0.3,
        giroX: 0.55,
        x: lado * 0.06,
        y: 0.196,
        z: 0.265,
      })
      .por('tinta', caixa(0.108, 0.018, 0.15), PAPEL, {
        giroZ: lado * 0.3,
        giroX: 0.55,
        x: lado * 0.057,
        y: 0.209,
        z: 0.262,
      })
  }
  // Pavio faz companhia e ilumina a página.
  pecas
    .por('ouro', new CylinderGeometry(0.05, 0.06, 0.025, 12), '#c99a4e', {
      x: 0.33,
      y: 0.013,
      z: 0.08,
    })
    .por('vidro', new CylinderGeometry(0.043, 0.038, 0.095, 12), VELA, {
      x: 0.33,
      y: 0.075,
      z: 0.08,
      sorte: 0,
      sombra: () => 1.8,
    })
    .por('ouro', new CylinderGeometry(0.018, 0.055, 0.035, 12), '#c99a4e', {
      x: 0.33,
      y: 0.14,
      z: 0.08,
    })
    .por('ouro', new TorusGeometry(0.045, 0.006, 6, 16, Math.PI), '#c99a4e', {
      x: 0.33,
      y: 0.155,
      z: 0.08,
    })
    .por('halo', new PlaneGeometry(1.1, 1.1), VELA, { x: 0.33, y: 0.08, z: 0.14, sorte: 0 })
    .por('tinta', caixa(0.19, 0.035, 0.14), '#40584a', { x: -0.34, y: 0.018, z: 0.05, giroY: 0.3 })
    .por('tinta', caixa(0.17, 0.03, 0.13), '#a5672c', { x: -0.33, y: 0.05, z: 0.05, giroY: -0.15 })
  const luz = new PointLight('#ff9a3a', 0.6, 2.4, 1.6)
  luz.position.set(0.24, 0.24, 0.3)
  grupo.add(pecas.montar(criarMateriais(ambiente)), luz)
  grupo.scale.setScalar(1.45)
  return grupo
}

/** Banco com a cuia, a térmica e um livro esquecido. */
function banco(pecas: Pecas, x: number, z: number) {
  for (const dz of [-0.09, 0, 0.09]) {
    pecas.por('tinta', caixa(0.95, 0.03, 0.075), '#6b4a34', { x, y: 0.3, z: z + dz })
  }
  for (const y of [0.43, 0.53]) {
    pecas.por('tinta', caixa(0.95, 0.07, 0.025), '#6b4a34', { x, y, z: z - 0.17 })
  }
  for (const dx of [-0.38, 0.38]) {
    pecas
      .por('tinta', cano(v(x + dx, 0, z + 0.12), v(x + dx, 0.29, z + 0.1), 0.018), FERRO)
      .por('tinta', cano(v(x + dx, 0, z - 0.2), v(x + dx, 0.58, z - 0.19), 0.018), FERRO)
      .por('tinta', cano(v(x + dx, 0.28, z - 0.2), v(x + dx, 0.28, z + 0.12), 0.015), FERRO)
  }
  const cuia = [
    [0.012, 0],
    [0.045, 0.018],
    [0.056, 0.05],
    [0.045, 0.085],
    [0.038, 0.1],
    [0.047, 0.12],
  ].map(([r = 0, y = 0]) => new Vector2(r, y))
  pecas
    .por('tinta', new LatheGeometry(cuia, 16), '#7a3e22', { x: x - 0.02, y: 0.315, z })
    .por('tinta', new CylinderGeometry(0.043, 0.04, 0.012, 14), '#6d8f3a', {
      x: x - 0.02,
      y: 0.43,
      z,
    })
    .por('ouro', cano(v(x - 0.02, 0.4, z), v(x + 0.045, 0.53, z + 0.01), 0.006), '#e8dcc0')
    .por('tinta', new CylinderGeometry(0.045, 0.045, 0.21, 14), '#2f4a40', {
      x: x + 0.14,
      y: 0.42,
      z: z - 0.02,
    })
    .por('ouro', new CylinderGeometry(0.032, 0.045, 0.06, 14), '#cfc6b4', {
      x: x + 0.14,
      y: 0.555,
      z: z - 0.02,
    })
    .por('tinta', caixa(0.2, 0.03, 0.15), '#8f3226', { x: x - 0.28, y: 0.33, z })
    .por('tinta', caixa(0.18, 0.02, 0.14), PAPEL, { x: x - 0.275, y: 0.353, z })
}

/** Bicicleta de entregar cartas. */
function bicicleta(pecas: Pecas, x: number, z: number) {
  const r = 0.19
  const [tras, frente] = [v(x - 0.29, r, z), v(x + 0.29, r, z)]
  const [selim, pedal, guidao] = [v(x - 0.12, 0.43, z), v(x - 0.03, 0.17, z), v(x + 0.2, 0.44, z)]
  for (const roda of [tras, frente]) {
    pecas.por('tinta', new TorusGeometry(r, 0.014, 6, 28), FERRO, { x: roda.x, y: roda.y, z })
    for (let i = 0; i < 7; i++) {
      const volta = (i * Math.PI) / 7
      const raio = v(Math.cos(volta) * r, Math.sin(volta) * r, 0)
      pecas.por('ouro', cano(roda.clone().sub(raio), roda.clone().add(raio), 0.0025), '#cfc6b4')
    }
  }
  for (const [a, b] of [
    [tras, pedal],
    [pedal, selim],
    [selim, tras],
    [pedal, guidao],
    [selim, guidao],
    [guidao, frente],
  ] as const) {
    pecas.por('tinta', cano(a, b, 0.012), '#2f5f5c')
  }
  pecas
    .por('tinta', cano(guidao, v(x + 0.17, 0.55, z), 0.01), FERRO)
    .por('tinta', cano(v(x + 0.15, 0.55, z - 0.12), v(x + 0.15, 0.55, z + 0.12), 0.01), FERRO)
    .por('tinta', new SphereGeometry(0.05, 10, 8).scale(1.5, 0.45, 1), COURO, {
      x: x - 0.13,
      y: 0.47,
      z,
    })
    .por('tinta', caixa(0.17, 0.13, 0.2), '#a07444', { x: x + 0.32, y: 0.47, z })
  for (let i = 0; i < 4; i++) {
    pecas.por('tinta', caixa(0.012, 0.13, 0.17), PAPEL, { x: x + 0.27 + i * 0.03, y: 0.53, z })
  }
}

function caixaDeCorreio(pecas: Pecas, x: number, z: number) {
  pecas
    .por('tinta', new CylinderGeometry(0.16, 0.17, 0.08, 20), FERRO, { x, y: 0.04, z })
    .por('tinta', new CylinderGeometry(0.14, 0.14, 0.62, 20), '#a83322', { x, y: 0.38, z })
    .por(
      'tinta',
      new SphereGeometry(0.155, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1),
      '#a83322',
      { x, y: 0.69, z },
    )
    .por('tinta', new CylinderGeometry(0.157, 0.157, 0.025, 20), '#8b2719', { x, y: 0.69, z })
    .por('tinta', caixa(0.14, 0.022, 0.03), '#140d0c', { x, y: 0.6, z: z + 0.127 })
    .por('tinta', caixa(0.12, 0.075, 0.01), PAPEL, { x: x + 0.01, y: 0.61, z: z + 0.135 })
    .por('ouro', caixa(0.11, 0.1, 0.01), '#d8b46a', { x, y: 0.42, z: z + 0.139 })
}

function caixotes(pecas: Pecas, x: number, z: number) {
  const LOMBADAS = ['#8f3226', '#2d5a5c', '#c08a34', '#40584a', '#5b3a4c', '#d9c9a4']
  const caixote = (cx: number, y: number, semente: string) => {
    for (const dz of [-0.14, 0.14]) {
      for (const dy of [0.04, 0.13])
        pecas.por('tinta', caixa(0.5, 0.07, 0.016), '#94704c', { x: cx, y: y + dy, z: z + dz })
    }
    for (const dx of [-0.245, 0.245])
      pecas.por('tinta', caixa(0.016, 0.18, 0.28), '#7d5c3e', { x: cx + dx, y: y + 0.09, z })
    for (let i = 0, px = -0.21; px < 0.2; i++) {
      const s = sorteio(`${semente}${String(i)}`)
      const l = 0.028 + 0.03 * s
      const a = 0.2 + 0.09 * sorteio(`${semente}a${String(i)}`)
      pecas.por('tinta', caixa(l, a, 0.19), LOMBADAS[Math.floor(s * 6)], {
        x: cx + px + l / 2,
        y: y + a / 2,
        z,
      })
      px += l + 0.004
    }
  }
  caixote(x, 0, 'a')
  caixote(x + 0.42, 0, 'b')
}

const OBJETOS = [caixaDeCorreio, banco, bicicleta, caixotes]
export const porObjeto = (pecas: Pecas, qual: number, x: number, z: number) => {
  OBJETOS[qual % OBJETOS.length]?.(pecas, x, z)
}

/** Varal de cordel: folhetos presos num barbante. */
export function estenderCordel(pecas: Pecas, de: Vector3, ate: Vector3, semente: string) {
  const barbante = new CatmullRomCurve3(
    [0, 0.25, 0.5, 0.75, 1].map((t) =>
      de
        .clone()
        .lerp(ate, t)
        .add(v(0, -0.34 * 4 * t * (1 - t) * 0.6, 0)),
    ),
  )
  pecas.por('tinta', new TubeGeometry(barbante, 24, 0.006, 4), '#cdb88f')
  const CAPAS = ['#e6d3a3', '#c8674a', '#7f9d8d', '#d9a645', '#b9c4bd']
  for (let i = 0; i < 7; i++) {
    const ponto = barbante.getPoint((i + 0.7) / 7.4)
    const s = sorteio(`${semente}${String(i)}`)
    const giroY = 0.5 + 0.5 * s
    const capa = CAPAS[i % CAPAS.length]
    const { x, y, z } = ponto
    const frente = v(Math.sin(giroY), 0, Math.cos(giroY)).multiplyScalar(0.009)
    pecas
      .por('tinta', caixa(0.2, 0.28, 0.012), capa, { giroY, x, y: y - 0.15, z })
      .por('tinta', caixa(0.14, 0.12, 0.004), '#2b201c', {
        giroY,
        x: x + frente.x,
        y: y - 0.17,
        z: z + frente.z,
      })
      .por('tinta', caixa(0.14, 0.018, 0.004), '#2b201c', {
        giroY,
        x: x + frente.x,
        y: y - 0.06,
        z: z + frente.z,
      })
      .por('tinta', caixa(0.018, 0.05, 0.03), '#a5794f', { giroY, x, y: y - 0.01, z })
  }
}

/** Hera que sobe pela quina e se espalha pela parede. */
export function subirHera(
  pecas: Pecas,
  parede: Matrix4,
  lado: number,
  altura: number,
  largura: number,
  semente: string,
) {
  const folha = new Shape()
  folha.moveTo(0, -0.045)
  folha.quadraticCurveTo(0.05, -0.02, 0.042, 0.018)
  folha.lineTo(0, 0.055)
  folha.lineTo(-0.042, 0.018)
  folha.quadraticCurveTo(-0.05, -0.02, 0, -0.045)
  for (let i = 0; i < 210; i++) {
    const s = (nota: string) => sorteio(`${semente}${nota}${String(i)}`)
    const t = s('t') ** 1.35
    const alcance =
      largura * (1 - t) ** 0.8 * (0.35 + 0.65 * sorteio(`${semente}g${String(Math.floor(t * 9))}`))
    pecas.por(
      'tinta',
      new ShapeGeometry(folha, 2),
      ['#33492f', '#456038', '#5b7340', '#7a5a34'][Math.floor(s('c') ** 1.3 * 4)],
      {
        giroZ: s('g') * 6.28,
        giroX: (s('i') - 0.5) * 0.9,
        x: lado * (alcance * s('x') - 0.02),
        y: 0.12 + t * altura,
        z: 0.02 + 0.055 * s('z'),
        parede,
      },
    )
  }
}

/** Folhas soltas que o Minuano leva pela rua. */
export function soltarPaginas(quantas: number) {
  const forma = new PlaneGeometry(0.2, 0.27, 4, 4)
  const pontos = forma.getAttribute('position')
  for (let i = 0; i < pontos.count; i++) {
    const [x, y] = [pontos.getX(i), pontos.getY(i)]
    pontos.setZ(i, 0.05 * Math.sin(y * 13) + x * x * 2.4)
  }
  forma.computeVertexNormals()
  const malha = new InstancedMesh(
    forma,
    new MeshStandardMaterial({
      color: '#f4e8cf',
      side: DoubleSide,
      roughness: 0.9,
      emissive: new Color('#f4e8cf'),
      emissiveIntensity: 0.07,
    }),
    quantas,
  )
  malha.frustumCulled = false
  malha.castShadow = true
  const folha = new Object3D()
  return {
    malha,
    animar(tempo: number, centro: number, alcance: number) {
      for (let i = 0; i < quantas; i++) {
        const s = (nota: string) => sorteio(`pagina${nota}${String(i)}`)
        const t = (tempo * (0.028 + 0.022 * s('v')) + s('f')) % 1
        folha.position.set(
          centro + (t - 0.5) * alcance * 1.7,
          0.5 + 5.6 * s('y') + Math.sin(tempo * 0.8 + i * 2.3) * 0.55 + t * 0.8,
          -2.6 + 5.4 * s('z') + Math.sin(tempo * 0.5 + i) * 0.4,
        )
        folha.rotation.set(tempo * (0.5 + s('a')) + i, tempo * (0.4 + s('b')), tempo * 0.6 + i * 2)
        folha.updateMatrix()
        malha.setMatrixAt(i, folha.matrix)
      }
      malha.instanceMatrix.needsUpdate = true
    },
  }
}

/** Silhueta de alguém lendo junto à janela. */
export function silhuetaLendo(): Shape {
  const corpo = new Shape()
  corpo.moveTo(-0.085, 0)
  corpo.quadraticCurveTo(-0.09, 0.11, -0.03, 0.135)
  corpo.absarc(0, 0.19, 0.045, Math.PI * 1.25, -Math.PI * 0.25, true)
  corpo.quadraticCurveTo(0.06, 0.12, 0.06, 0.085)
  corpo.lineTo(0.12, 0.115)
  corpo.lineTo(0.13, 0.095)
  corpo.lineTo(0.075, 0.05)
  corpo.lineTo(0.085, 0)
  return corpo
}
