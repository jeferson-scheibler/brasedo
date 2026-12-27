import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  ShaderMaterial,
  SphereGeometry,
  AdditiveBlending,
  CircleGeometry,
} from 'three'
import { sorteio } from '../planta'
import type { Texturas } from './materiais'

/** Um clima por dia lido na semana: da noite azul ao céu em brasa. */
const NIVEIS = [
  {
    topo: '#070c28',
    meio: '#16245e',
    base: '#4a63b0',
    luz: '#a9bcff',
    forca: 1.5,
    chao: '#1b2450',
    nevoa: '#2b3c80',
    contra: '#4c6dff',
  },
  {
    topo: '#0f0a32',
    meio: '#3a2378',
    base: '#9058ac',
    luz: '#cdb6ff',
    forca: 1.7,
    chao: '#2a1b52',
    nevoa: '#553583',
    contra: '#9a6cff',
  },
  {
    topo: '#190b3a',
    meio: '#6b2a84',
    base: '#e0628a',
    luz: '#ffdadd',
    forca: 2,
    chao: '#3a1a4d',
    nevoa: '#93407f',
    contra: '#ff6fa8',
  },
  {
    topo: '#260d3f',
    meio: '#9a2f70',
    base: '#ff8a55',
    luz: '#ffdcc0',
    forca: 2.4,
    chao: '#4a1d45',
    nevoa: '#c4556a',
    contra: '#ff7a5c',
  },
  {
    topo: '#3c1046',
    meio: '#d0404f',
    base: '#ffc069',
    luz: '#ffe6c4',
    forca: 2.35,
    chao: '#5a2440',
    nevoa: '#e8795a',
    contra: '#ff8a3a',
  },
] as const

export interface Tom {
  topo: Color
  meio: Color
  base: Color
  luz: Color
  chao: Color
  nevoa: Color
  contra: Color
  forca: number
}

/** Mistura os climas vizinhos para o céu mudar aos poucos. */
export function tomDoCeu(fogo: number): Tom {
  const nivel = Math.min(NIVEIS.length - 1, Math.max(0, fogo))
  const i = Math.min(NIVEIS.length - 2, Math.floor(nivel))
  const a = NIVEIS[i] ?? NIVEIS[0]
  const b = NIVEIS[i + 1] ?? NIVEIS[4]
  const t = nivel - i
  const cor = (nome: Exclude<keyof typeof a, 'forca'>) =>
    new Color(a[nome]).lerp(new Color(b[nome]), t)
  return {
    topo: cor('topo'),
    meio: cor('meio'),
    base: cor('base'),
    luz: cor('luz'),
    chao: cor('chao'),
    nevoa: cor('nevoa'),
    contra: cor('contra'),
    forca: a.forca + (b.forca - a.forca) * t,
  }
}

export function criarCeu(texturas: Texturas) {
  const grupo = new Group()
  const cores = {
    topo: { value: new Color() },
    meio: { value: new Color() },
    base: { value: new Color() },
  }
  const abobada = new Mesh(
    new SphereGeometry(70, 32, 24),
    new ShaderMaterial({
      uniforms: cores,
      side: BackSide,
      depthWrite: false,
      fog: false,
      vertexShader:
        'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `
        uniform vec3 topo; uniform vec3 meio; uniform vec3 base; varying vec3 vDir;
        float grao(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          float h = normalize(vDir).y;
          vec3 cor = mix(base, meio, smoothstep(.0, .17, h));
          cor = mix(cor, topo, smoothstep(.13, .42, h));
          gl_FragColor = vec4(cor + (grao(gl_FragCoord.xy) - .5) / 160., 1.);
          #include <colorspace_fragment>
        }`,
    }),
  )
  abobada.renderOrder = -10
  grupo.add(abobada)

  const quantas = 420
  const pontos = new Float32Array(quantas * 3)
  const brilhos = new Float32Array(quantas * 3)
  for (let i = 0; i < quantas; i++) {
    const s = (nota: string) => sorteio(`estrela${nota}${String(i)}`)
    const volta = (s('a') - 0.5) * 2.6
    const alto = 0.1 + 0.75 * s('b')
    pontos.set(
      [
        Math.sin(volta) * Math.cos(alto) * 62,
        Math.sin(alto) * 62,
        -Math.cos(volta) * Math.cos(alto) * 62,
      ],
      i * 3,
    )
    brilhos.fill(0.25 + 0.75 * s('c') ** 3, i * 3, i * 3 + 3)
  }
  const nuvem = new BufferGeometry()
  nuvem.setAttribute('position', new BufferAttribute(pontos, 3))
  nuvem.setAttribute('color', new BufferAttribute(brilhos, 3))
  const estrelas = new Points(
    nuvem,
    new PointsMaterial({
      size: 2.4,
      sizeAttenuation: false,
      map: texturas.brilho,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: AdditiveBlending,
    }),
  )
  estrelas.renderOrder = -9
  grupo.add(estrelas)

  const claroes = (cor: string, tamanho: number, opacity: number) => {
    const malha = new Mesh(
      new PlaneGeometry(tamanho, tamanho),
      new MeshBasicMaterial({
        color: cor,
        map: texturas.brilho,
        transparent: true,
        opacity,
        depthWrite: false,
        fog: false,
        blending: AdditiveBlending,
      }),
    )
    malha.renderOrder = -8
    malha.position.z = -1
    return malha
  }

  const lua = new Group()
  const disco = new Mesh(
    new CircleGeometry(2.5, 48),
    new MeshBasicMaterial({ color: '#fff0cf', fog: false }),
  )
  disco.renderOrder = -7
  lua.add(claroes('#ffe9c4', 20, 0.42), disco)
  for (const [x, y, r] of [
    [0.8, 0.95, 0.5],
    [-0.75, -0.5, 0.72],
    [0.95, -0.95, 0.34],
    [-0.85, 1, 0.26],
    [0.15, 0.1, 0.2],
  ] as const) {
    const cratera = new Mesh(
      new CircleGeometry(r, 24),
      new MeshBasicMaterial({ color: '#e6d0a8', fog: false }),
    )
    cratera.position.set(x, y, 0.05)
    cratera.renderOrder = -6
    lua.add(cratera)
  }

  const sol = new Group()
  const brasa = new Mesh(
    new CircleGeometry(5.2, 64),
    new MeshBasicMaterial({ color: '#ffe0a0', fog: false }),
  )
  brasa.renderOrder = -7
  sol.add(claroes('#ff8a3a', 46, 0.75), brasa)
  grupo.add(lua, sol)

  return {
    grupo,
    pintar(tom: Tom, fogo: number) {
      cores.topo.value.copy(tom.topo)
      cores.meio.value.copy(tom.meio)
      cores.base.value.copy(tom.base)
      estrelas.material.opacity = Math.max(0.12, 1 - fogo * 0.24)
      const troca = Math.min(1, Math.max(0, fogo - 3))
      lua.position.set(5, 11.5 + troca * 20, -56)
      lua.visible = troca < 1
      sol.position.set(3, -9 + troca * 15.5, -58)
      sol.visible = troca > 0
    },
  }
}
