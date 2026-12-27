import {
  AdditiveBlending,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  type IUniform,
  type Material,
  type Plane,
  type Texture,
  type Vector4,
  type WebGLProgramParametersWithUniforms,
} from 'three'
import { texturaCasca, texturaGrimpa, texturaMata } from './araucaria'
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

function comRepeticao<T extends Texture>(textura: T): T {
  textura.wrapS = textura.wrapT = RepeatWrapping
  return textura
}

export const criarTexturas = () => ({
  brilho: texturaBrilho(),
  tecido: texturaTecido(),
  folhas: texturaFolhas(),
  sala: texturaSala(),
  manchas: texturaManchas(),
  casca: comRepeticao(texturaCasca()),
  grimpa: texturaGrimpa(),
  mata: texturaMata(),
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

/** Balança a folhagem e ilumina os dois lados da folha pelo volume da copa. */
function comVento(material: Material, clima: Clima) {
  material.onBeforeCompile = (programa: Programa) => {
    programa.uniforms['uTempo'] = clima.tempo
    programa.vertexShader = trocar(
      `uniform float uTempo;\n${programa.vertexShader}`,
      'begin_vertex',
      `float sopro = sin(uTempo * .9 + position.x * 1.3) * .6 + sin(uTempo * 2.3 + position.x * 5. + position.y * 4.) * .25;
      transformed.x += sopro * .022 * (.4 + uv.y);
      transformed.y += sopro * .008 * uv.y;`,
    )
    programa.fragmentShader = programa.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'float faceDirection = 1.; vec3 normal = normalize(vNormal); normal = normalize(vec3(normal.xy, max(normal.z, .3))); vec3 nonPerturbedNormal = normal;',
    )
  }
  material.customProgramCacheKey = () => 'grimpa'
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
    casca: new MeshStandardMaterial({
      ...comum,
      map: texturas.casca,
      bumpMap: texturas.casca,
      bumpScale: 2.6,
      roughness: 0.95,
    }),
    grimpa: new MeshStandardMaterial({
      ...comum,
      map: texturas.grimpa,
      color: new Color('#d9ffd0').multiplyScalar(2.6),
      alphaTest: 0.4,
      alphaToCoverage: true,
      side: DoubleSide,
      roughness: 1,
      envMapIntensity: 0.35,
    }),
  } satisfies Record<Acabamento, Material>
  comVento(materiais.grimpa, clima)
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
