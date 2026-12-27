import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sorteio } from '../planta'
import { MATA } from './araucaria'
import type { Tom } from './ceu'
import type { Texturas } from './materiais'
import { SO_VISTA } from './pecas'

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
    const terreno = new ShapeGeometry(morro)
    // A mata cresce em capões; entre eles fica o campo aberto.
    const mata: BufferGeometry[] = []
    for (let x = -margem, i = 0; arvores > 0 && x < largura + margem; i++) {
      const s = (nota: string) => sorteio(`mata${String(camada)}${nota}${String(i)}`)
      x += 0.28 + 0.75 * s('x')
      const capao = Math.sin(x * 0.52 + camada * 1.9) + 0.6 * Math.sin(x * 1.27 + camada)
      if (capao < 0.75 - arvores * 1.5) continue
      const pinheiro = s('p') < 0.5
      const especie = pinheiro ? Math.floor(s('e') * 3) : 3 + Math.floor(s('e') * 2)
      const tamanho = alto * (pinheiro ? 0.75 + 0.6 * s('a') : 0.8 + 0.5 * s('a'))
      const vira = s('v') < 0.5 ? -1 : 1
      const quadro = new PlaneGeometry(tamanho * MATA.largura, tamanho * MATA.altura)
      const uv = quadro.getAttribute('uv')
      for (let k = 0; k < uv.count; k++) {
        const u = vira > 0 ? uv.getX(k) : 1 - uv.getX(k)
        uv.setX(k, (especie + 0.01 + u * 0.98) / MATA.especies)
      }
      const fundo = 0.05 + 0.4 * s('z')
      mata.push(
        quadro.translate(x, cume(x) - 0.16 - fundo * 0.4 + (tamanho * MATA.altura) / 2, fundo),
      )
    }
    const cores = {
      cor: { value: new Color() },
      nevoa: { value: new Color() },
      topo: { value: base + onda },
    }
    const malha = new Mesh(
      terreno,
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

    if (mata.length) {
      const bosque = new Mesh(
        mergeGeometries(mata),
        new ShaderMaterial({
          uniforms: { ...cores, retratos: { value: texturas.mata } },
          side: DoubleSide,
          alphaToCoverage: true,
          vertexShader: `
            varying float vAlto; varying vec2 vUv;
            void main() { vUv = uv; vAlto = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
          fragmentShader: `
            uniform vec3 cor; uniform vec3 nevoa; uniform float topo; uniform sampler2D retratos;
            varying float vAlto; varying vec2 vUv;
            void main() {
              vec4 folha = texture2D(retratos, vUv);
              if (folha.a < .35) discard;
              float luz = smoothstep(.12, .72, folha.r);
              vec3 tinta = cor * vec3(1.02, .92, .72) * (.32 + .9 * luz) + nevoa * .1 * luz;
              gl_FragColor = vec4(mix(nevoa, tinta, smoothstep(-.8, topo * .8, vAlto)), smoothstep(.35, .6, folha.a));
            }`,
        }),
      )
      bosque.position.z = z
      bosque.layers.set(SO_VISTA)
      grupo.add(bosque)
    }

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
  const capim = new Mesh(geometria, new MeshStandardMaterial({ color: '#3b3a26', roughness: 1 }))
  capim.layers.set(SO_VISTA)
  return capim
}
