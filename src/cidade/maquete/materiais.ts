import {
  AdditiveBlending,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type IUniform,
  type Material,
  type Plane,
  type Texture,
  type Vector4,
  type WebGLProgramParametersWithUniforms,
} from 'three'
import type { Acabamento } from './pecas'
import {
  texturaBrilho,
  texturaFolhas,
  texturaManchas,
  texturaPedras,
  texturaSala,
  texturaTecido,
} from './texturas'

export interface Clima extends Record<string, IUniform<number>> {
  /** Parte das janelas acesas, de 0 a 1. */
  acesas: IUniform<number>
  /** Tamanho das mordidas de Morda, de 0 a 1. */
  roida: IUniform<number>
  tempo: IUniform<number>
}

export const criarTexturas = () => ({
  brilho: texturaBrilho(),
  tecido: texturaTecido(),
  folhas: texturaFolhas(),
  sala: texturaSala(),
  manchas: texturaManchas(),
  tijolos: texturaPedras(4, 8, 0.07),
  calcada: texturaPedras(6, 8, 0.2),
})
export type Texturas = ReturnType<typeof criarTexturas>

export interface Ambiente {
  texturas: Texturas
  clima: Clima
}

type Programa = WebGLProgramParametersWithUniforms

const trocar = (fonte: string, trecho: string, depois: string) =>
  fonte.replace(`#include <${trecho}>`, `#include <${trecho}>\n${depois}`)

function comJanelas(material: Material, clima: Clima, halo: boolean) {
  material.onBeforeCompile = (programa: Programa) => {
    programa.uniforms['uAcesas'] = clima.acesas
    programa.vertexShader = trocar(
      `attribute float sorte;\nvarying float vSorte;\n${programa.vertexShader}`,
      'begin_vertex',
      'vSorte = sorte;',
    )
    programa.fragmentShader = trocar(
      `uniform float uAcesas;\nvarying float vSorte;\n${programa.fragmentShader}`,
      'color_fragment',
      `float aceso = smoothstep(vSorte, vSorte + .05, uAcesas);
      ${halo ? 'diffuseColor.a *= aceso;' : 'diffuseColor.rgb = mix(vec3(.012, .018, .024), diffuseColor.rgb * 2.1, aceso);'}`,
    )
  }
  material.customProgramCacheKey = () => (halo ? 'halo' : 'vidro')
}

/** Fura a capa onde Morda roeu; por baixo aparece o miolo. */
export function comMordidas(
  material: Material,
  clima: Clima,
  mordidas: Vector4[],
  manchas?: Texture,
) {
  material.onBeforeCompile = (programa: Programa) => {
    programa.uniforms['uRoida'] = clima.roida
    programa.uniforms['uMordidas'] = { value: mordidas }
    programa.vertexShader = trocar(
      `varying vec3 vLocal;\n${programa.vertexShader}`,
      'begin_vertex',
      'vLocal = position;',
    )
    programa.fragmentShader = trocar(
      `uniform float uRoida;\nuniform vec4 uMordidas[${String(mordidas.length)}];\nvarying vec3 vLocal;\n${programa.fragmentShader}`,
      'clipping_planes_fragment',
      `for (int i = 0; i < ${String(mordidas.length)}; i++) {
        vec3 d = vLocal - uMordidas[i].xyz;
        float raio = uMordidas[i].w * uRoida * (1. + .13 * sin(7. * atan(d.y, d.x + d.z) + float(i)));
        if (length(d) < raio) discard;
      }`,
    )
    if (manchas) {
      programa.uniforms['uManchas'] = { value: manchas }
      programa.fragmentShader = trocar(
        `uniform sampler2D uManchas;\n${programa.fragmentShader}`,
        'color_fragment',
        `vec2 onde = vec2(vLocal.x + vLocal.z * .8, vLocal.y);
        float gasto = texture2D(uManchas, onde * .23 + uMordidas[1].yw).r;
        float fio = texture2D(uManchas, onde * vec2(1.7, .35)).r;
        diffuseColor.rgb *= .74 + .34 * gasto;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .33, .24), smoothstep(.62, 1., fio * gasto) * .3);`,
      )
    }
  }
  material.customProgramCacheKey = () => (manchas ? 'gasta' : 'roida')
}

export interface Opcoes {
  texturas: Texturas
  clima: Clima
  mordidas?: Vector4[]
  corte?: Plane | null
}

export function criarMateriais({ texturas, clima, mordidas = [], corte = null }: Opcoes) {
  const clippingPlanes = corte ? [corte] : null
  const comum = { vertexColors: true, clippingPlanes, clipShadows: true }
  const materiais = {
    tecido: new MeshStandardMaterial({
      ...comum,
      roughness: 0.78,
      bumpMap: texturas.tecido,
      bumpScale: 0.6,
      side: DoubleSide,
    }),
    tinta: new MeshStandardMaterial({ ...comum, roughness: 0.72 }),
    ouro: new MeshStandardMaterial({ ...comum, metalness: 0.9, roughness: 0.32 }),
    vidro: new MeshBasicMaterial({ ...comum, map: texturas.sala }),
    halo: new MeshBasicMaterial({
      ...comum,
      map: texturas.brilho,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
    }),
    folhas: new MeshStandardMaterial({ ...comum, map: texturas.folhas, roughness: 0.95 }),
    pedra: new MeshStandardMaterial({
      ...comum,
      map: texturas.tijolos,
      bumpMap: texturas.tijolos,
      bumpScale: 1.4,
      roughness: 0.9,
    }),
  } satisfies Record<Acabamento, Material>
  comJanelas(materiais.vidro, clima, false)
  comJanelas(materiais.halo, clima, true)
  if (mordidas.length) {
    comMordidas(materiais.tecido, clima, mordidas, texturas.manchas)
    comMordidas(materiais.ouro, clima, mordidas)
  }
  return materiais
}
export type Materiais = ReturnType<typeof criarMateriais>

export const VELA = '#ffb648'
