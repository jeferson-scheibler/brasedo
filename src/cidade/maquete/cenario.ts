import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type IUniform,
} from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { BAIRROS } from '../../estante/estante'
import { sorteio, type Planta } from '../planta'
import { ESCALA, type Ambiente } from './livro'
import { criarMateriais, VELA } from './materiais'
import { caixa, extrudar, Pecas } from './pecas'
import { texturaPlaca } from './texturas'

const FRENTE = 1.75
const FUNDO = -3.6
const AGUA = -1.05
const SOBRA = 34
const FERRO = '#2a1d47'

export function criarRua({ largura, quadras }: Planta, ambiente: Ambiente): Group {
  const { texturas } = ambiente
  const grupo = new Group()
  const total = largura * ESCALA + 2 * SOBRA
  const meio = (largura * ESCALA) / 2

  const calcada = texturas.calcada.clone()
  calcada.repeat.set(total / 2.6, (FRENTE - FUNDO) / 2.6)
  const piso = new Mesh(
    new PlaneGeometry(total, FRENTE - FUNDO).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({
      color: '#a493c4',
      map: calcada,
      bumpMap: calcada,
      bumpScale: 2.2,
      roughness: 0.85,
    }),
  )
  piso.position.set(meio, 0, (FRENTE + FUNDO) / 2)
  piso.receiveShadow = true

  const tijolos = texturas.tijolos.clone()
  tijolos.repeat.set(total / 2.4, 0.62)
  const muro = new Mesh(
    new PlaneGeometry(total, 1.4),
    new MeshStandardMaterial({
      color: '#8f7db8',
      map: tijolos,
      bumpMap: tijolos,
      bumpScale: 2.4,
      roughness: 0.9,
    }),
  )
  muro.position.set(meio, -0.8, FRENTE)
  muro.receiveShadow = true
  grupo.add(piso, muro)

  const pecas = new Pecas()
  const PEDRA = 1.3
  for (let i = 0, x = meio - total / 2; x < meio + total / 2; x += PEDRA, i++) {
    const tom = new Color('#c9b8df').multiplyScalar(0.82 + 0.18 * sorteio(`guia${String(i)}`))
    pecas.por('tinta', caixa(PEDRA - 0.03, 0.17, 0.36), `#${tom.getHexString()}`, {
      x: x + PEDRA / 2,
      y: -0.045,
      z: FRENTE - 0.06,
    })
    if (i % 3 === 0) {
      pecas
        .por('tinta', new CylinderGeometry(0.075, 0.095, 0.3, 12), FERRO, {
          x,
          y: 0.17,
          z: FRENTE - 0.12,
        })
        .por('ouro', new CylinderGeometry(0.1, 0.1, 0.04, 12), '#d9a95c', {
          x,
          y: 0.31,
          z: FRENTE - 0.12,
        })
        .por('tinta', new SphereGeometry(0.085, 12, 8), FERRO, { x, y: 0.35, z: FRENTE - 0.12 })
      const corrente = new CatmullRomCurve3(
        [0, 0.25, 0.5, 0.75, 1].map(
          (t) => new Vector3(t * PEDRA * 3, 0.24 - 0.62 * t * (1 - t), 0),
        ),
      )
      pecas.por('tinta', new TubeGeometry(corrente, 18, 0.014, 5), FERRO, { x, z: FRENTE - 0.12 })
    }
  }

  quadras.forEach(({ x, largura: l, obras }, i) => {
    const inicio = x * ESCALA
    const fim = inicio + l * ESCALA
    if (i > 0) plantarArvore(pecas, inicio - 0.75, -1.7, `arvore${String(i)}`)
    if (obras.length === 0) abrirTerreno(pecas, (inicio + fim) / 2)
  })
  plantarArvore(pecas, -1.3, -1.9, 'ponta-a')
  plantarArvore(pecas, largura * ESCALA + 1.2, -1.9, 'ponta-b')
  grupo.add(pecas.montar(criarMateriais(ambiente)))

  for (const { bairro, x, largura: l } of quadras) {
    const mapa = texturaPlaca(BAIRROS[bairro].nome)
    const placa = new Mesh(
      caixa(1.9, 0.475, 0.05),
      new MeshStandardMaterial({
        map: mapa,
        color: '#ffffff',
        roughness: 0.25,
        emissive: '#ffffff',
        emissiveMap: mapa,
        emissiveIntensity: 0.32,
      }),
    )
    placa.position.set((x + l / 2) * ESCALA, -0.45, FRENTE + 0.03)
    grupo.add(placa)
  }
  return grupo
}

function plantarArvore(pecas: Pecas, x: number, z: number, semente: string) {
  const s = (nota: string) => sorteio(semente + nota)
  const alto = 1.25 + 0.5 * s('alto')
  pecas.por('tinta', new CylinderGeometry(0.06, 0.12, alto, 8), '#6b3f3a', { x, y: alto / 2, z })
  pecas.por('tinta', new TorusGeometry(0.36, 0.05, 6, 18), '#cbb9dd', {
    giroX: Math.PI / 2,
    x,
    y: 0.05,
    z,
  })
  for (let i = 0; i < 5; i++) {
    const raio = 0.4 + 0.26 * s(`r${String(i)}`)
    const volta = (i * Math.PI * 2) / 5
    const afasta = i === 0 ? 0 : 0.34
    const copa = new IcosahedronGeometry(raio, 1)
    copa.computeVertexNormals()
    pecas.por('tinta', copa, ['#3f8f74', '#357f70', '#58a676'][i % 3], {
      x: x + Math.cos(volta) * afasta,
      y: alto + 0.3 + (i === 0 ? 0.42 : 0.24 * s(`y${String(i)}`)),
      z: z + Math.sin(volta) * afasta,
      sombra: (_, y) => 0.62 + 0.42 * Math.min(1, Math.max(0, (y - alto + 0.1) / 1.2)),
    })
  }
}

/** Terreno à espera do primeiro livro do bairro. */
function abrirTerreno(pecas: Pecas, x: number) {
  for (let fiada = 0; fiada < 3; fiada++) {
    for (let i = 0; i < 4 - fiada; i++) {
      const tom = new Color('#c4614a').multiplyScalar(
        0.8 + 0.3 * sorteio(`t${String(fiada)}${String(i)}`),
      )
      pecas.por('tinta', caixa(0.33, 0.14, 0.2), `#${tom.getHexString()}`, {
        x: x - 0.95 + i * 0.36 + fiada * 0.18,
        y: 0.07 + fiada * 0.145,
        z: 0.1,
      })
    }
  }
  pecas
    .por('tinta', caixa(0.07, 1.25, 0.07), '#8a5a3c', { x: x + 0.62, y: 0.62, z: 0 })
    .por('tinta', caixa(1.05, 0.56, 0.05), '#f3cf96', { x: x + 0.62, y: 1.12, z: 0.05 })
    .por('tinta', caixa(0.72, 0.045, 0.02), '#7b4030', { x: x + 0.62, y: 1.22, z: 0.08 })
    .por('tinta', caixa(0.5, 0.045, 0.02), '#7b4030', { x: x + 0.51, y: 1.08, z: 0.08 })
  for (const [i, cor] of ['#4a55b3', '#dd9c2c', '#a92f45'].entries()) {
    pecas.por('tinta', caixa(0.62, 0.11, 0.44), cor, {
      x: x + 0.05 * i - 0.1,
      y: 0.06 + i * 0.12,
      z: 0.85,
      giroY: 0.15 * i,
    })
  }
}

export function criarPostes(posicoes: number[], ambiente: Ambiente) {
  const grupo = new Group()
  const pecas = new Pecas()
  const luzes: PointLight[] = []
  for (const x of posicoes) {
    const z = 1.05
    pecas
      .por('tinta', new CylinderGeometry(0.13, 0.17, 0.16, 8), FERRO, { x, y: 0.08, z })
      .por('tinta', new CylinderGeometry(0.075, 0.12, 0.2, 8), FERRO, { x, y: 0.26, z })
      .por('tinta', new CylinderGeometry(0.035, 0.05, 1.6, 10), FERRO, { x, y: 1.1, z })
      .por('ouro', new TorusGeometry(0.052, 0.017, 6, 14), '#d9a95c', {
        giroX: Math.PI / 2,
        x,
        y: 1.5,
        z,
      })
      .por('tinta', caixa(0.46, 0.028, 0.028), FERRO, { x, y: 1.72, z })
      .por('tinta', new CylinderGeometry(0.15, 0.08, 0.08, 6), FERRO, { x, y: 1.93, z })
      .por('vidro', new CylinderGeometry(0.165, 0.115, 0.36, 6), VELA, {
        x,
        y: 2.15,
        z,
        sorte: 0,
        sombra: () => 1.35,
      })
      .por('tinta', new ConeGeometry(0.24, 0.2, 6), FERRO, { x, y: 2.43, z })
      .por('ouro', new SphereGeometry(0.035, 8, 8), '#d9a95c', { x, y: 2.55, z })
      .por('halo', new PlaneGeometry(2.7, 2.7), VELA, { x, y: 2.15, z: z + 0.2, sorte: 0 })
      .por('halo', new PlaneGeometry(3.4, 2.2).rotateX(-Math.PI / 2), VELA, {
        x,
        y: 0.015,
        z,
        sorte: 0,
      })
    for (let i = 0; i < 6; i++) {
      const volta = (i * Math.PI) / 3
      pecas.por('tinta', new CylinderGeometry(0.011, 0.011, 0.37, 4), FERRO, {
        x: x + Math.sin(volta) * 0.145,
        y: 2.15,
        z: z + Math.cos(volta) * 0.145,
      })
    }
    // Só alguns postes iluminam de fato; muitas luzes pesam no celular.
    if (luzes.length < 5) {
      const luz = new PointLight('#ff9d3c', 9, 6.5, 1.7)
      luz.position.set(x, 2.1, z + 0.35)
      luzes.push(luz)
      grupo.add(luz)
    }
  }
  grupo.add(pecas.montar(criarMateriais(ambiente)))
  return grupo
}

/** Outros quarteirões ao longe, feitos dos mesmos livros. */
export function criarHorizonte(largura: number, ambiente: Ambiente): Group {
  const grupo = new Group()
  const materiais = criarMateriais(ambiente)
  const camadas = [
    { z: -11, alto: 1.5, varia: 2.6, cor: '#6a5aa8' },
    { z: -19, alto: 1.9, varia: 3.9, cor: '#7a68b8' },
    { z: -30, alto: 2.4, varia: 5.4, cor: '#8a78c8' },
  ]
  camadas.forEach(({ z, alto, varia, cor }, camada) => {
    const pecas = new Pecas()
    const margem = 14 - z * 0.8
    for (let i = 0, x = -margem; x < largura + margem; i++) {
      const s = (nota: string) => sorteio(`fundo${String(camada)}${nota}${String(i)}`)
      const l = 0.8 + 0.8 * s('l') + camada * 0.25
      const a = alto + varia * s('a') ** 1.5
      const centro = x + l / 2
      const tom = `#${new Color(cor).multiplyScalar(0.7 + 0.5 * s('c')).getHexString()}`
      pecas.por('tinta', caixa(l, a, 1.6), tom, { x: centro, y: a / 2, z })
      const tipo = s('t')
      if (tipo < 0.35) {
        const cone = new ConeGeometry(l * 0.72, l * (0.6 + s('h')), 4).rotateY(Math.PI / 4)
        pecas.por('tinta', cone, tom, { x: centro, y: a + (l * (0.6 + s('h'))) / 2, z })
      } else if (tipo < 0.6) {
        pecas.por('tinta', new SphereGeometry(l / 2, 14, 8), tom, { x: centro, y: a, z })
      } else {
        pecas.por('tinta', caixa(l + 0.16, 0.14, 1.76), tom, { x: centro, y: a, z })
      }
      for (let y = 0.7, k = 0; y < a - 0.4; y += 0.55, k++) {
        for (const coluna of [-0.27, 0, 0.27]) {
          const sorte = s(`j${String(k)}${String(coluna)}`)
          if (sorte > 0.4) continue
          pecas.por('vidro', new PlaneGeometry(0.11, 0.2), '#ffb35a', {
            x: centro + coluna * l,
            y,
            z: z + 0.81,
            sorte: sorte * 2.4,
          })
        }
      }
      x += l + (s('v') < 0.3 ? 0.7 : 0.05)
    }
    const malhas = pecas.montar(materiais)
    malhas.traverse((no) => {
      no.castShadow = no.receiveShadow = false
    })
    grupo.add(malhas)
  })
  const chao = new Mesh(
    new PlaneGeometry(largura + 120, 40).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ color: '#3a2c6a', roughness: 1 }),
  )
  chao.position.set(largura / 2, -0.06, FUNDO - 20)
  grupo.add(chao)
  return grupo
}

export function criarRio(largura: number, tempo: IUniform<number>, resolucao: number) {
  const total = largura + 2 * SOBRA
  const rio = new Reflector(new PlaneGeometry(total, 26), {
    textureWidth: resolucao,
    textureHeight: resolucao,
    clipBias: 0.002,
    multisample: 0,
    shader: {
      name: 'Rio',
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        uTempo: { value: 0 },
        uTom: { value: new Color('#2a1d5c') },
      },
      vertexShader: `
        uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vMundo;
        void main() {
          vUv = textureMatrix * vec4(position, 1.);
          vMundo = (modelMatrix * vec4(position, 1.)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform vec3 uTom; uniform sampler2D tDiffuse; uniform float uTempo;
        varying vec4 vUv; varying vec3 vMundo;
        void main() {
          float longe = vMundo.z - ${FRENTE.toFixed(2)};
          float onda = sin(vMundo.z * 8. + uTempo * 1.3 + sin(vMundo.x * 1.1 + uTempo * .5) * 1.6)
            + .6 * sin(vMundo.z * 17. - uTempo * 1.9 + vMundo.x * 2.3);
          vec2 uv = vUv.xy / vUv.w;
          uv.x += onda * .0024 * (1. + longe * .55);
          uv.y += onda * .0012;
          vec3 reflexo = texture2D(tDiffuse, uv).rgb;
          reflexo += texture2D(tDiffuse, uv + vec2(.0022, .003)).rgb;
          reflexo += texture2D(tDiffuse, uv - vec2(.0022, .003)).rgb;
          reflexo /= 3.;
          float crista = smoothstep(1.25, 1.6, onda) * .07;
          vec3 cor = mix(reflexo * .84, uTom, clamp(.16 + longe * .085, 0., .82)) + crista * (reflexo + .25);
          cor *= .55 + .45 * smoothstep(0., .35, longe);
          gl_FragColor = vec4(cor, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  })
  const material = rio.material as unknown as { uniforms: Record<string, IUniform> }
  material.uniforms['uTempo'] = tempo
  rio.rotation.x = -Math.PI / 2
  rio.position.set(largura / 2, AGUA, FRENTE + 13)
  const tom = material.uniforms['uTom']?.value as Color
  return { rio, tom }
}

/** Barquinho dobrado com uma página. */
export function criarBarquinho(): Mesh {
  const [c, h] = [0.6, 0.27]
  const p: Record<string, [number, number, number]> = {
    proa: [-c, h, 0],
    popa: [c, h, 0],
    fundoA: [-c * 0.62, 0, 0],
    fundoB: [c * 0.62, 0, 0],
    bordoA: [0, h * 0.95, 0.24],
    bordoB: [0, h * 0.82, -0.24],
    vela: [0, h * 2.05, 0],
    pe: [-c * 0.42, h * 0.75, 0.02],
    mao: [c * 0.42, h * 0.75, 0.02],
  }
  const faces = [
    ['proa', 'fundoA', 'bordoA'],
    ['fundoA', 'fundoB', 'bordoA'],
    ['fundoB', 'popa', 'bordoA'],
    ['proa', 'bordoB', 'fundoA'],
    ['fundoA', 'bordoB', 'fundoB'],
    ['fundoB', 'bordoB', 'popa'],
    ['pe', 'mao', 'vela'],
  ]
  const vertices = faces.flat().flatMap((nome) => p[nome] ?? [0, 0, 0])
  const geometria = new BufferGeometry()
  geometria.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  geometria.computeVertexNormals()
  const barco = new Mesh(
    geometria,
    new MeshStandardMaterial({
      color: '#fff3dc',
      roughness: 0.9,
      side: DoubleSide,
      emissive: '#fff3dc',
      emissiveIntensity: 0.16,
    }),
  )
  barco.position.set(0, AGUA, FRENTE + 0.55)
  barco.scale.setScalar(0.85)
  return barco
}

const NOITE = '#171030'

export function criarGato(ambiente: Ambiente) {
  const grupo = new Group()
  const pecas = new Pecas()
  const orelha = () => new ConeGeometry(0.05, 0.1, 4)
  pecas
    .por('tinta', new SphereGeometry(0.17, 18, 14).scale(1, 1.35, 1.1), NOITE, { y: 0.2 })
    .por('tinta', new SphereGeometry(0.12, 18, 14).scale(1.08, 0.94, 1), NOITE, { y: 0.5, z: 0.07 })
    .por('tinta', orelha(), NOITE, { x: -0.07, y: 0.62, z: 0.06, giroZ: 0.2 })
    .por('tinta', orelha(), NOITE, { x: 0.07, y: 0.62, z: 0.06, giroZ: -0.2 })
    .por('tinta', new SphereGeometry(0.045, 10, 8), NOITE, { x: -0.07, y: 0.04, z: 0.19 })
    .por('tinta', new SphereGeometry(0.045, 10, 8), NOITE, { x: 0.07, y: 0.04, z: 0.19 })
    .por('ouro', new TorusGeometry(0.095, 0.014, 6, 18), '#ff6a21', {
      giroX: Math.PI / 2,
      y: 0.4,
      z: 0.04,
    })
  for (const x of [-0.045, 0.045]) {
    pecas.por('vidro', new CircleGeometry(0.021, 12), '#ffd75e', {
      x,
      y: 0.52,
      z: 0.188,
      sorte: 0,
      sombra: () => 1.3,
    })
  }
  const curva = new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(0.14, 0.02, -0.04),
    new Vector3(0.24, 0.12, 0),
    new Vector3(0.22, 0.26, 0.02),
    new Vector3(0.29, 0.34, 0.02),
  ])
  const rabo = new Mesh(
    new TubeGeometry(curva, 20, 0.032, 8),
    new MeshStandardMaterial({ color: NOITE, roughness: 0.8 }),
  )
  rabo.position.set(0.1, 0.06, -0.08)
  grupo.add(pecas.montar(criarMateriais(ambiente)), rabo)
  return { grupo, rabo }
}

export interface Voador {
  grupo: Group
  asas: [Group, Group]
}

/** Coruja carteira, com uma carta lacrada nas garras. */
export function criarCoruja(ambiente: Ambiente): Voador {
  const grupo = new Group()
  const pecas = new Pecas()
  const [creme, marrom] = ['#f7e6c6', '#b98657']
  pecas
    .por('tinta', new SphereGeometry(0.2, 20, 16).scale(1, 1.12, 1.25), creme, {
      sombra: (_, y) => 0.85 + y,
    })
    .por('tinta', new SphereGeometry(0.17, 20, 16).scale(1.12, 0.95, 0.95), creme, {
      y: 0.17,
      z: 0.2,
    })
    .por('tinta', new ConeGeometry(0.05, 0.12, 5), marrom, {
      x: -0.12,
      y: 0.33,
      z: 0.19,
      giroZ: 0.4,
    })
    .por('tinta', new ConeGeometry(0.05, 0.12, 5), marrom, {
      x: 0.12,
      y: 0.33,
      z: 0.19,
      giroZ: -0.4,
    })
    .por('ouro', new ConeGeometry(0.028, 0.07, 6), '#f0a53c', {
      giroX: Math.PI / 2 + 0.6,
      y: 0.13,
      z: 0.38,
    })
    .por('tinta', caixa(0.2, 0.03, 0.3), marrom, { y: -0.02, z: -0.33 })
    .por('tinta', caixa(0.36, 0.23, 0.02), '#fff8e8', { y: -0.37, z: 0.06 })
    .por('ouro', new CylinderGeometry(0.035, 0.035, 0.015, 12), '#d8402f', {
      giroX: Math.PI / 2,
      y: -0.36,
      z: 0.078,
    })
  for (const lado of [-1, 1]) {
    pecas
      .por('tinta', new CylinderGeometry(0.078, 0.078, 0.02, 18), '#fffaf0', {
        giroX: Math.PI / 2,
        x: lado * 0.075,
        y: 0.19,
        z: 0.355,
      })
      .por('vidro', new CircleGeometry(0.052, 18), '#ffb52e', {
        x: lado * 0.075,
        y: 0.19,
        z: 0.368,
        sorte: 0,
      })
      .por('tinta', new SphereGeometry(0.027, 10, 8), '#1a0d24', {
        x: lado * 0.072,
        y: 0.19,
        z: 0.362,
      })
      .por('tinta', caixa(0.012, 0.16, 0.006), '#c9a987', {
        x: lado * 0.075,
        y: -0.34,
        z: 0.072,
        giroZ: 0,
      })
      .por('ouro', new CylinderGeometry(0.012, 0.012, 0.09, 5), '#f0a53c', {
        x: lado * 0.07,
        y: -0.23,
        z: 0.05,
      })
  }
  grupo.add(pecas.montar(criarMateriais(ambiente)))
  const pena = new Shape()
  pena.moveTo(0, 0.17)
  pena.bezierCurveTo(0.35, 0.26, 0.7, 0.2, 0.95, 0.02)
  pena.quadraticCurveTo(0.82, -0.05, 0.76, -0.12)
  pena.quadraticCurveTo(0.65, -0.1, 0.58, -0.19)
  pena.quadraticCurveTo(0.45, -0.15, 0.38, -0.23)
  pena.quadraticCurveTo(0.2, -0.16, 0, -0.14)
  return { grupo, asas: criarAsas(grupo, pena, creme, marrom, 0.15) }
}

function criarAsas(
  corpo: Group,
  forma: Shape,
  cor: string,
  ponta: string,
  afasta: number,
): [Group, Group] {
  const claro = new Color(cor)
  const escuro = new Color(ponta)
  const geometria = extrudar(forma, 0.02)
  geometria.rotateX(-Math.PI / 2)
  geometria.computeBoundingBox()
  const alcance = geometria.boundingBox?.max.x ?? 1
  const posicao = geometria.getAttribute('position')
  const cores = new Float32Array(posicao.count * 3)
  const mistura = new Color()
  for (let i = 0; i < posicao.count; i++) {
    mistura.copy(claro).lerp(escuro, (posicao.getX(i) / alcance) ** 1.5)
    mistura.toArray(cores, i * 3)
  }
  geometria.setAttribute('color', new BufferAttribute(cores, 3))
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
    side: DoubleSide,
  })
  const asa = (lado: 1 | -1) => {
    const articulacao = new Group()
    articulacao.position.x = lado * afasta
    const malha = new Mesh(geometria, material)
    malha.scale.x = lado
    malha.castShadow = true
    articulacao.add(malha)
    corpo.add(articulacao)
    return articulacao
  }
  return [asa(-1), asa(1)]
}

export function criarMorda(ambiente: Ambiente): Voador {
  const grupo = new Group()
  const pecas = new Pecas()
  const [pelo, sombra] = ['#8a6f8f', '#3a2247']
  pecas
    .por('tinta', new SphereGeometry(0.3, 20, 16).scale(1, 0.95, 1.2), pelo, {
      sombra: (_, y) => 0.8 + y,
    })
    .por('tinta', new SphereGeometry(0.2, 18, 14), pelo, { y: 0.06, z: 0.42 })
  for (let i = 0; i < 6; i++) {
    pecas.por(
      'tinta',
      new SphereGeometry(0.25 - i * 0.03, 16, 12).scale(1, 0.9, 0.62),
      i % 2 ? sombra : pelo,
      { y: -0.03 - i * 0.02, z: -0.3 - i * 0.17 },
    )
  }
  for (let i = 0; i < 9; i++) {
    const volta = (i / 9) * Math.PI * 2
    pecas.por('tinta', new IcosahedronGeometry(0.11, 0), '#d8c3cf', {
      x: Math.cos(volta) * 0.2,
      y: 0.02 + Math.sin(volta) * 0.19,
      z: 0.27,
    })
  }
  for (const lado of [-1, 1]) {
    pecas.por('vidro', new SphereGeometry(0.085, 14, 12), '#ff5a1c', {
      x: lado * 0.12,
      y: 0.1,
      z: 0.55,
      sorte: 0,
      sombra: () => 1.3,
    })
    pecas.por('halo', new PlaneGeometry(0.75, 0.75), '#ff5a1c', {
      x: lado * 0.12,
      y: 0.1,
      z: 0.66,
      sorte: 0,
    })
    const antena = new CatmullRomCurve3([
      new Vector3(lado * 0.06, 0.2, 0.5),
      new Vector3(lado * 0.2, 0.5, 0.7),
      new Vector3(lado * 0.48, 0.62, 0.78),
    ])
    pecas.por('tinta', new TubeGeometry(antena, 14, 0.018, 5), sombra)
    for (let i = 1; i < 9; i++) {
      const ponto = antena.getPoint(i / 9)
      pecas.por('tinta', caixa(0.012, 0.15 * Math.sin((i / 9) * Math.PI), 0.012), sombra, {
        x: ponto.x,
        y: ponto.y,
        z: ponto.z,
      })
    }
  }
  // Coroa de rainha.
  for (let i = 0; i < 7; i++) {
    const volta = (i / 7) * Math.PI * 2
    pecas.por('ouro', new ConeGeometry(0.028, 0.13, 4), '#f0c065', {
      x: Math.cos(volta) * 0.1,
      y: 0.3,
      z: 0.42 + Math.sin(volta) * 0.1,
    })
  }
  pecas.por('ouro', new TorusGeometry(0.105, 0.02, 6, 20), '#f0c065', {
    giroX: Math.PI / 2,
    y: 0.24,
    z: 0.42,
  })
  grupo.add(pecas.montar(criarMateriais(ambiente)))

  const forma = new Shape()
  forma.moveTo(0, 0.4)
  forma.bezierCurveTo(0.7, 1.15, 1.7, 1.35, 2.35, 1.05)
  forma.bezierCurveTo(2.2, 0.7, 2.25, 0.45, 1.95, 0.2)
  forma.quadraticCurveTo(1.75, 0.18, 1.55, 0)
  forma.bezierCurveTo(1.75, -0.35, 1.55, -0.95, 1, -1.05)
  forma.bezierCurveTo(0.55, -1.1, 0.2, -0.7, 0, -0.3)
  const asas = criarAsas(grupo, forma, '#a8848f', '#33193f', 0.16)
  asas.forEach((asa, i) => {
    const lado = i ? 1 : -1
    const manchas = new Pecas()
    for (const [x, z, r] of [
      [1.5, -0.68, 0.24],
      [0.98, 0.5, 0.18],
    ] as const) {
      const anel = (raio: number, cor: string, y: number, acabamento: 'tinta' | 'vidro') =>
        manchas.por(acabamento, new CylinderGeometry(raio, raio, 0.012, 24), cor, {
          x: lado * x,
          y,
          z,
          sorte: 0,
        })
      anel(r * 1.45, '#e8c9a8', 0.022, 'tinta')
      anel(r * 1.15, '#2a1235', 0.03, 'tinta')
      anel(r * 0.72, '#ff6a21', 0.038, 'vidro')
      anel(r * 0.3, '#1d0b28', 0.046, 'tinta')
    }
    asa.add(manchas.montar(criarMateriais(ambiente)))
  })
  return { grupo, asas }
}
