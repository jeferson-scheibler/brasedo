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
  type IUniform,
} from 'three'
import { sorteio } from '../planta'
import type { Texturas } from './materiais'

/** Cada dia lido adianta a madrugada: da noite fechada ao sol na serra. */
const NIVEIS = [
  {
    topo: '#071a30',
    meio: '#12324a',
    base: '#2c5a70',
    luz: '#9dc4d8',
    forca: 1.15,
    chao: '#0a1416',
    nevoa: '#284655',
    contra: '#7fb4cf',
  },
  {
    topo: '#0c2438',
    meio: '#1d4255',
    base: '#46646b',
    luz: '#b4cdd4',
    forca: 1.4,
    chao: '#0f1b1b',
    nevoa: '#46626a',
    contra: '#9fc3cc',
  },
  {
    topo: '#173a55',
    meio: '#43636f',
    base: '#c98c63',
    luz: '#e8c6a4',
    forca: 1.9,
    chao: '#162a24',
    nevoa: '#66706a',
    contra: '#e0a878',
  },
  {
    topo: '#23648a',
    meio: '#7fa3a8',
    base: '#eda45c',
    luz: '#ffcf98',
    forca: 2.7,
    chao: '#1f3829',
    nevoa: '#8b8570',
    contra: '#ffb46c',
  },
  {
    topo: '#2f86b5',
    meio: '#86bccb',
    base: '#f6b765',
    luz: '#ffd29a',
    forca: 3.3,
    chao: '#27482f',
    nevoa: '#b8ad8e',
    contra: '#ffc27a',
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

export function criarCeu(texturas: Texturas, tempo: IUniform<number>) {
  const grupo = new Group()
  const cores = {
    topo: { value: new Color() },
    meio: { value: new Color() },
    base: { value: new Color() },
    tempo,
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
        uniform vec3 topo; uniform vec3 meio; uniform vec3 base; uniform float tempo; varying vec3 vDir;
        float grao(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float ruido(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(grao(i), grao(i + vec2(1, 0)), f.x), mix(grao(i + vec2(0, 1)), grao(i + 1.), f.x), f.y);
        }
        float nuvens(vec2 p) {
          float soma = 0.; float peso = .5;
          for (int i = 0; i < 5; i++) { soma += peso * ruido(p); p = p * 2.07 + 3.1; peso *= .5; }
          return soma;
        }
        void main() {
          vec3 dir = normalize(vDir);
          float h = dir.y;
          vec3 cor = mix(base, meio, smoothstep(.02, .2, h));
          cor = mix(cor, topo, smoothstep(.16, .5, h));
          vec2 p = vec2(atan(dir.x, -dir.z) * 3.2 + tempo * .004, h * 15.);
          float n = smoothstep(.46, .78, nuvens(p + nuvens(p * .7)));
          float acesa = smoothstep(.45, .02, h);
          cor = mix(cor, mix(meio * .8, base * 1.35, acesa), n * .62 * smoothstep(.0, .08, h));
          gl_FragColor = vec4(cor, 1.);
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
    new CircleGeometry(1.9, 48),
    new MeshBasicMaterial({ color: new Color('#e9eef0').multiplyScalar(1.7), fog: false }),
  )
  disco.renderOrder = -7
  lua.add(claroes('#bcd8e6', 17, 0.3), disco)
  for (const [x, y, r] of [
    [0.8, 0.95, 0.5],
    [-0.75, -0.5, 0.72],
    [0.95, -0.95, 0.34],
    [-0.85, 1, 0.26],
    [0.15, 0.1, 0.2],
  ] as const) {
    const cratera = new Mesh(
      new CircleGeometry(r * 0.76, 24),
      new MeshBasicMaterial({ color: '#c9d2d4', fog: false }),
    )
    cratera.position.set(x * 0.76, y * 0.76, 0.05)
    cratera.renderOrder = -6
    lua.add(cratera)
  }

  const sol = new Group()
  const brasa = new Mesh(
    new CircleGeometry(2.7, 64),
    new MeshBasicMaterial({ color: new Color('#ffb04a').multiplyScalar(0.95), fog: false }),
  )
  brasa.renderOrder = -7
  sol.add(claroes('#ffae5c', 44, 0.6), brasa)
  grupo.add(lua, sol)

  return {
    grupo,
    sol,
    pintar(tom: Tom, fogo: number): number {
      cores.topo.value.copy(tom.topo)
      cores.meio.value.copy(tom.meio)
      cores.base.value.copy(tom.base)
      estrelas.material.opacity = Math.max(0, 1 - fogo * 0.36)
      const troca = Math.min(1, Math.max(0, fogo - 2.2) / 1.8)
      lua.position.set(6, 12.5 + troca * 20, -56)
      lua.visible = troca < 1
      sol.position.set(-6.5, -3 + troca * 9.3, -58)
      sol.visible = troca > 0
      return troca
    },
  }
}
