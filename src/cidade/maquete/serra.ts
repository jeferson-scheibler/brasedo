import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sorteio } from '../planta'
import type { Tom } from './ceu'
import type { Texturas } from './materiais'
import type { Pecas } from './pecas'

/** Araucária: tronco nu e a copa em taça, com as grimpas viradas para cima. */
export function plantarAraucaria(
  pecas: Pecas,
  x: number,
  z: number,
  alto: number,
  semente: string,
) {
  const s = (nota: string) => sorteio(semente + nota)
  const torto = (s('t') - 0.5) * 0.3
  const eixo = new CatmullRomCurve3([
    new Vector3(x, 0, z),
    new Vector3(x + torto, alto * 0.5, z),
    new Vector3(x + torto * 0.6, alto, z),
  ])
  pecas.por('tinta', new TubeGeometry(eixo, 10, 0.085, 7), '#5d4a3f', {
    sombra: (px, y) => 0.7 + 0.25 * Math.sin(y * 21 + px * 9) * (y < alto ? 1 : 0),
  })
  const andares = [
    { y: 0.78, alcance: 1.4, galhos: 8 },
    { y: 0.87, alcance: 1.65, galhos: 11 },
    { y: 0.95, alcance: 1.3, galhos: 10 },
    { y: 1, alcance: 0.65, galhos: 7 },
  ]
  andares.forEach(({ y, alcance, galhos }, andar) => {
    for (let i = 0; i < galhos; i++) {
      const nota = `${String(andar)}-${String(i)}`
      const volta = ((i + s(`v${nota}`) * 0.6) / galhos) * Math.PI * 2 + andar
      const longe = alcance * (0.8 + 0.35 * s(`r${nota}`))
      const [dx, dz] = [Math.cos(volta), Math.sin(volta)]
      const base = alto * y
      const ponta = new Vector3(
        x + torto * 0.7 + dx * longe,
        base + 0.34 + 0.18 * s(`p${nota}`),
        z + dz * longe,
      )
      const galho = new CatmullRomCurve3([
        new Vector3(x + torto * 0.7, base, z),
        new Vector3(x + torto * 0.7 + dx * longe * 0.55, base - 0.02, z + dz * longe * 0.55),
        ponta,
      ])
      pecas.por('tinta', new TubeGeometry(galho, 6, 0.022, 4), '#4d3f36')
      for (const t of [0.72, 0.88, 1]) {
        const centro = galho.getPoint(t)
        for (let k = 0; k < 9; k++) {
          const giro = (k / 9) * Math.PI * 2 + t * 5
          const abre = k === 0 ? 0 : 0.95
          const comprimento = (0.22 + 0.1 * s(`c${nota}${String(k)}`)) * (0.7 + 0.35 * t)
          const agulha = new ConeGeometry(0.036, comprimento, 3, 1, true)
          agulha.translate(0, comprimento / 2, 0)
          agulha.rotateX(abre)
          agulha.rotateY(giro)
          const verde = ['#2f4d3a', '#3a5a3f', '#28443a', '#4c6743'][
            Math.floor(s(`g${nota}${String(k)}`) * 4)
          ]
          pecas.por('tinta', agulha, verde, { x: centro.x, y: centro.y - 0.04, z: centro.z })
        }
      }
    }
  })
}

/** Silhueta barata da araucária, para a mata distante. */
function silhueta(x: number, y: number, alto: number): BufferGeometry[] {
  const partes: BufferGeometry[] = [
    new PlaneGeometry(alto * 0.035, alto).translate(x, y + alto / 2, 0),
  ]
  for (const [nivel, raio] of [
    [0.6, 0.2],
    [0.7, 0.31],
    [0.79, 0.36],
    [0.88, 0.32],
    [0.96, 0.22],
    [1.02, 0.11],
  ] as const) {
    const copa = new Shape()
    const r = raio * alto
    copa.moveTo(-r, r * 0.34)
    copa.quadraticCurveTo(-r * 0.4, -r * 0.16, 0, -r * 0.1)
    copa.quadraticCurveTo(r * 0.4, -r * 0.16, r, r * 0.34)
    for (let i = 1; i < 8; i++) copa.lineTo(r - (r * i) / 4, r * (i % 2 ? 0.1 : 0.32))
    copa.lineTo(-r, r * 0.34)
    partes.push(new ShapeGeometry(copa, 4).translate(x, y + nivel * alto, 0))
  }
  return partes.map((parte) => parte.toNonIndexed())
}

const CAMADAS = [
  { z: -13, base: 0.5, onda: 0.9, fator: 0.06, arvores: 0.85, alto: 2.3 },
  { z: -22, base: 1.7, onda: 1.7, fator: 0.26, arvores: 0.8, alto: 2 },
  { z: -34, base: 3.6, onda: 2.6, fator: 0.46, arvores: 0.55, alto: 1.8 },
  { z: -48, base: 6, onda: 3.6, fator: 0.66, arvores: 0, alto: 0 },
]

/** Coxilhas em camadas, com neblina nos vales e algumas casas acordadas. */
export function criarSerra(largura: number, texturas: Texturas) {
  const grupo = new Group()
  const camadas = CAMADAS.map(({ z, base, onda, fator, arvores, alto }, camada) => {
    const margem = 14 - z * 0.9
    const cume = (x: number) =>
      base +
      onda *
        (0.5 + 0.32 * Math.sin(x * 0.13 + camada * 2.1) + 0.18 * Math.sin(x * 0.31 + camada * 4.7))
    const morro = new Shape()
    morro.moveTo(-margem, -2)
    for (let x = -margem; x <= largura + margem; x += 0.6) morro.lineTo(x, cume(x))
    morro.lineTo(largura + margem, -2)
    const partes = [new ShapeGeometry(morro).toNonIndexed()]
    for (let x = -margem, i = 0; x < largura + margem; i++) {
      const s = (nota: string) => sorteio(`mata${String(camada)}${nota}${String(i)}`)
      x += 0.35 + 2.1 * s('x') ** 2
      if (s('tem') < arvores)
        partes.push(...silhueta(x, cume(x) - 0.12, alto * (0.6 + 0.7 * s('a'))))
    }
    const cores = {
      cor: { value: new Color() },
      nevoa: { value: new Color() },
      topo: { value: base + onda },
    }
    const malha = new Mesh(
      mergeGeometries(partes),
      new ShaderMaterial({
        uniforms: cores,
        vertexShader:
          'varying float vAlto; void main() { vAlto = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `
          uniform vec3 cor; uniform vec3 nevoa; uniform float topo; varying float vAlto;
          void main() { gl_FragColor = vec4(mix(nevoa, cor, smoothstep(-.8, topo * .8, vAlto)), 1.); }`,
      }),
    )
    malha.position.z = z
    grupo.add(malha)

    if (camada < 3) {
      const janelas: BufferGeometry[] = []
      for (let i = 0; i < largura / 5 + 6; i++) {
        const s = (nota: string) => sorteio(`casa${String(camada)}${nota}${String(i)}`)
        const x = -margem + (largura + 2 * margem) * s('x')
        const y = cume(x) * (0.55 + 0.3 * s('y'))
        for (const dx of [0, 0.2])
          janelas.push(new PlaneGeometry(0.1, 0.13).translate(x + dx, y, 0.1))
      }
      const luzes = new Mesh(
        mergeGeometries(janelas),
        new MeshBasicMaterial({ color: new Color('#ffb45a').multiplyScalar(2.6), fog: false }),
      )
      luzes.position.z = z
      grupo.add(luzes)
    }
    return { cores, fator }
  })

  const campo = new Mesh(
    new PlaneGeometry(largura + 120, 24).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ color: '#4a5140', roughness: 1 }),
  )
  campo.position.set(largura / 2, -0.06, -15.5)
  grupo.add(campo)

  const bruma = new MeshBasicMaterial({
    map: texturas.brilho,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    fog: false,
  })
  const veus: Mesh[] = []
  for (let i = 0; i < Math.ceil(largura / 4) + 8; i++) {
    const s = (nota: string) => sorteio(`bruma${nota}${String(i)}`)
    const veu = new Mesh(new PlaneGeometry(12 + 10 * s('l'), 1.7 + 1.8 * s('a')), bruma)
    veu.position.set(-14 + i * 4 + 2 * s('x'), 0.7 + 1.6 * s('y'), -6 - 20 * s('z'))
    veu.renderOrder = 1
    veus.push(veu)
    grupo.add(veu)
  }

  return {
    grupo,
    pintar(tom: Tom) {
      bruma.color.copy(tom.nevoa)
      for (const { cores, fator } of camadas) {
        cores.cor.value.copy(tom.chao).lerp(tom.nevoa, fator)
        cores.nevoa.value.copy(tom.nevoa).lerp(tom.base, fator * 0.5)
      }
    },
    animar(tempo: number) {
      veus.forEach((veu, i) => {
        veu.position.x += Math.sin(tempo * 0.05 + i * 1.7) * 0.0035
      })
    },
  }
}

/** Capim no primeiro plano, fora de foco, para a cena ter profundidade. */
export function criarCapim(largura: number): Mesh {
  const hastes: BufferGeometry[] = []
  for (let i = 0; i < largura * 2.4 + 60; i++) {
    const s = (nota: string) => sorteio(`capim${nota}${String(i)}`)
    const moita = Math.floor(i / 11)
    const x = -8 + moita * 4.6 + sorteio(`moita${String(moita)}`) * 2.4 + s('x') * 1.3
    const alto = 0.9 + 1.1 * s('a')
    const haste = new CylinderGeometry(0.004, 0.028, alto, 4).translate(0, alto / 2, 0)
    if (s('p') < 0.4) {
      const pendao = new CylinderGeometry(0.012, 0.045, 0.34, 5).translate(0, alto + 0.12, 0)
      pendao.rotateZ((s('i') - 0.5) * 0.7)
      hastes.push(pendao.translate(x, -1.15, 6.2 + s('z') * 1.4))
    }
    haste.rotateZ((s('i') - 0.5) * 0.7)
    hastes.push(haste.translate(x, -1.15, 6.2 + s('z') * 1.4))
  }
  const geometria = mergeGeometries(hastes.map((haste) => haste.toNonIndexed()))
  const quantos = geometria.getAttribute('position').count
  geometria.setAttribute('color', new BufferAttribute(new Float32Array(quantos * 3).fill(1), 3))
  return new Mesh(geometria, new MeshStandardMaterial({ color: '#3b3a26', roughness: 1 }))
}
