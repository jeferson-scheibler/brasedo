import {
  BufferAttribute,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LatheGeometry,
  MathUtils,
  Object3D,
  PlaneGeometry,
  PointLight,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import { sorteio } from '../planta'
import { criarMateriais, type Ambiente } from './materiais'
import { caixa, Pecas } from './pecas'

const LENHA = '#8a5a38'
const CORTE = '#e2bd84'

/** Tora deitada entre dois pontos, com o corte claro nas pontas. */
function porTora(pecas: Pecas, de: Vector3, ate: Vector3, raio: number, cor = LENHA) {
  const deitar = (peca: BufferGeometry) => {
    const guia = new Object3D()
    guia.position.lerpVectors(de, ate, 0.5)
    guia.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), ate.clone().sub(de).normalize())
    guia.updateMatrix()
    return peca.applyMatrix4(guia.matrix)
  }
  const comprido = de.distanceTo(ate)
  pecas
    .por('tinta', deitar(new CylinderGeometry(raio * 0.92, raio, comprido, 10)), cor)
    .por(
      'tinta',
      deitar(new CylinderGeometry(raio * 0.74, raio * 0.8, comprido + 0.012, 10)),
      CORTE,
    )
}

const LINGUAS = [
  [-0.27, -0.02, 0.62, 0.3],
  [0.27, 0, 0.68, 0.3],
  [-0.13, 0.05, 0.92, 0.36],
  [0.14, 0.03, 1, 0.36],
  [0, -0.04, 1.32, 0.42],
  [-0.2, 0.15, 0.5, 0.24],
  [0.19, 0.17, 0.56, 0.24],
  [0.01, 0.2, 0.7, 0.28],
] as const
const FAISCAS = 7

/** A brasa da semana: cada dia lido faz o fogo subir. */
export function criarFogueira(ambiente: Ambiente) {
  const grupo = new Group()
  const pecas = new Pecas()
  for (let i = 0; i < 6; i++) {
    const tom = ['#a77a52', '#95683f', '#b08660'][i % 3]
    pecas.por('tinta', caixa(0.27, 0.07, 1.25 + 0.12 * sorteio(`tabua${String(i)}`)), tom, {
      x: -0.72 + i * 0.29,
      y: -0.045,
    })
  }
  for (const x of [-0.82, 0.82]) {
    for (const z of [-0.5, 0.52]) {
      pecas
        .por('tinta', new CylinderGeometry(0.06, 0.07, 0.62, 9), '#6e4a30', { x, y: -0.08, z })
        .por('tinta', new CylinderGeometry(0.05, 0.05, 0.02, 9), CORTE, { x, y: 0.235, z })
    }
  }
  for (let i = 0; i < 13; i++) {
    const s = (nota: string) => sorteio(`pedra${nota}${String(i)}`)
    const volta = (i / 13) * Math.PI * 2
    const cor = ['#a9a49c', '#8f8a84', '#bdb6aa'][Math.floor(s('c') * 3)]
    pecas.por('tinta', new SphereGeometry(0.075 + 0.03 * s('r'), 10, 7).scale(1.25, 0.75, 1), cor, {
      x: Math.cos(volta) * 0.5,
      y: 0.035,
      z: Math.sin(volta) * 0.42,
      giroY: s('g') * 3,
    })
  }
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
  porTora(pecas, v(-0.42, 0.07, 0.16), v(0.36, 0.07, 0.24), 0.065)
  porTora(pecas, v(-0.34, 0.07, -0.2), v(0.42, 0.08, -0.08), 0.065, '#76492d')
  porTora(pecas, v(-0.34, 0.06, 0.2), v(0.08, 0.42, -0.04), 0.055, '#6d4329')
  porTora(pecas, v(0.36, 0.06, 0.16), v(-0.07, 0.44, -0.02), 0.055, '#7c5033')
  porTora(pecas, v(0.02, 0.05, -0.32), v(0.01, 0.42, 0.02), 0.05, '#6d4329')
  grupo.add(pecas.montar(criarMateriais(ambiente)))

  const uniforms = { uTempo: ambiente.clima.tempo, uAltura: { value: 0.2 } }
  const forma = new PlaneGeometry(1, 1, 1, 1).translate(0, 0.5, 0)
  const chamas = new InstancedMesh(
    forma,
    new ShaderMaterial({
      uniforms,
      side: DoubleSide,
      vertexShader: `
        attribute float fase; uniform float uAltura; varying vec2 vUv; varying float vFase;
        void main() {
          vUv = uv; vFase = fase;
          vec3 p = position;
          if (fase < 20.) p.y *= uAltura;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `
        uniform float uTempo; varying vec2 vUv; varying float vFase;
        void main() {
          float y = vUv.y;
          float t = uTempo * 2.6 + vFase * 2.1;
          float eixo = (sin(y * 5.2 - t) * .2 + sin(y * 9. - t * 1.7) * .06) * y;
          float largo = .47 * pow(y + .015, .34) * pow(1. - y, .78) * 1.45;
          float lado = abs(vUv.x - .5 - eixo) / max(largo, .001);
          if (lado > 1.) discard;
          float calor = (1. - lado * lado * .75) * (1.12 - y * .95);
          float passo = floor(calor * 5.) / 5. * .75 + calor * .25;
          vec3 cor = mix(vec3(.34, .035, .008), vec3(.62, .13, .012), smoothstep(.02, .38, passo));
          cor = mix(cor, vec3(.95, .42, .05), smoothstep(.34, .66, passo));
          cor = mix(cor, vec3(1.7, 1.2, .4), smoothstep(.66, .95, passo));
          gl_FragColor = vec4(cor, 1.);
        }`,
    }),
    LINGUAS.length + FAISCAS,
  )
  forma.setAttribute(
    'fase',
    new InstancedBufferAttribute(
      Float32Array.from({ length: LINGUAS.length + FAISCAS }, (_, i) =>
        i < LINGUAS.length ? i : 20 + i,
      ),
      1,
    ),
  )
  chamas.frustumCulled = false
  const lingua = new Object3D()
  grupo.add(chamas)

  const luz = new PointLight('#ff8a35', 0, 7, 1.7)
  luz.position.set(0, 0.7, 0.3)
  grupo.add(luz)

  return {
    grupo,
    animar(tempo: number, fogo: number, giro: number) {
      const forca = Math.min(1, Math.max(0, fogo / 4))
      uniforms.uAltura.value = MathUtils.lerp(0.34, 1.12, forca)
      luz.intensity = (3 + 13 * forca) * (1 + 0.08 * Math.sin(tempo * 9) * Math.sin(tempo * 5.3))
      LINGUAS.forEach(([x, z, alto, largo], i) => {
        const abre = 0.55 + 0.45 * forca
        lingua.position.set(x * abre, 0.1, z)
        lingua.rotation.set(0, giro, -x * 0.5)
        lingua.scale.set(largo * (0.75 + 0.25 * forca), alto, 1)
        lingua.updateMatrix()
        chamas.setMatrixAt(i, lingua.matrix)
      })
      for (let i = 0; i < FAISCAS; i++) {
        const s = (nota: string) => sorteio(`faisca${nota}${String(i)}`)
        const t = (tempo * (0.16 + 0.1 * s('v')) + s('f')) % 1
        const tamanho = (0.05 + 0.05 * s('t')) * (1 - t) * forca
        lingua.position.set(
          (s('x') - 0.5) * 0.7 + Math.sin(tempo * 1.4 + i * 2) * 0.12 * t,
          0.7 + 1.7 * t,
          0.1,
        )
        lingua.scale.set(tamanho, tamanho * 1.9, 1)
        lingua.updateMatrix()
        chamas.setMatrixAt(LINGUAS.length + i, lingua.matrix)
      }
      chamas.instanceMatrix.needsUpdate = true
    },
  }
}

const COMPRIDO = 1.15
const boca = (t: number) => 0.42 * (1 - Math.abs(t) ** 2.6) + 0.012
const borda = (t: number) => 0.3 + 0.2 * t * t

/** Barco de madeira, com a tinta azul gasta pela água. */
export function criarBarco(ambiente: Ambiente): Group {
  const casco = (folga: number) => {
    const forma = new PlaneGeometry(1, 1, 22, 12)
    const ponto = forma.getAttribute('position') as BufferAttribute
    for (let i = 0; i < ponto.count; i++) {
      const t = ponto.getX(i) * 2
      const volta = ponto.getY(i) * Math.PI
      const fundo = borda(t) - 0.06 * t ** 4
      ponto.setXYZ(
        i,
        t * (COMPRIDO - folga),
        borda(t) - fundo * Math.cos(volta) ** 0.62 + folga * 0.6,
        Math.sin(volta) * (boca(t) - folga * 0.4),
      )
    }
    forma.computeVertexNormals()
    return forma
  }
  const pecas = new Pecas()
  pecas
    .por('tecido', casco(0), '#3f83a8', {
      sombra: (x, y) => 0.72 + 0.34 * sorteio(`t${y.toFixed(1)}${(x * 2).toFixed(0)}`),
    })
    .por('tecido', casco(0.035), '#8f6038')
  for (const lado of [-1, 1]) {
    const fio = Array.from({ length: 13 }, (_, i) => {
      const t = -1 + i / 6
      return new Vector3(t * COMPRIDO, borda(t), lado * boca(t))
    })
    pecas
      .por('tinta', new TubeGeometry(new CatmullRomCurve3(fio), 28, 0.026, 6), '#b98450')
      .por('tinta', new CylinderGeometry(0.035, 0.04, 0.42, 8), '#7a5234', {
        x: lado * (COMPRIDO + 0.01),
        y: 0.42,
      })
  }
  for (const x of [-0.5, 0.05, 0.6]) {
    pecas.por('tinta', caixa(0.17, 0.03, boca(x / COMPRIDO) * 1.9), '#d8ab70', { x, y: 0.24 })
  }
  porTora(pecas, new Vector3(-0.4, 0.27, 0.05), new Vector3(1.2, 0.72, 0.34), 0.017, '#c1935c')
  pecas.por('tinta', caixa(0.3, 0.11, 0.02), '#c1935c', { x: 1.28, y: 0.74, z: 0.36, giroZ: 0 })
  return pecas.montar(criarMateriais(ambiente))
}

/** Bojo do vidro de um lampião de querosene. */
export const bojo = (raio: number, alto: number) =>
  new LatheGeometry(
    Array.from({ length: 10 }, (_, i) => {
      const t = i / 9
      return new Vector2(raio * (0.72 + 0.42 * Math.sin(Math.PI * t ** 0.85)), alto * t)
    }),
    18,
  )
