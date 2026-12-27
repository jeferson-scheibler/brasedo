import {
  Color,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  WebGLRenderer,
  BackSide,
} from 'three'
import { Palco } from './palco'

/** Estúdio em miniatura, só para o dourado ter o que refletir. */
function criarReflexo(pintor: WebGLRenderer) {
  const estudio = new Scene()
  estudio.add(
    new Mesh(
      new SphereGeometry(20, 16, 12),
      new MeshBasicMaterial({ color: '#3a2a66', side: BackSide }),
    ),
  )
  for (const [x, y, z, l, a, cor, forca] of [
    [6, 9, 9, 9, 5, '#ffd9a0', 5],
    [-9, 3, 7, 4, 9, '#ff9a5c', 2.5],
    [0, 14, -4, 14, 5, '#b9a6ff', 2],
  ] as const) {
    const painel = new Mesh(
      new PlaneGeometry(l, a),
      new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(forca) }),
    )
    painel.position.set(x, y, z)
    painel.lookAt(0, 0, 0)
    estudio.add(painel)
  }
  const gerador = new PMREMGenerator(pintor)
  const { texture } = gerador.fromScene(estudio, 0.05)
  gerador.dispose()
  return texture
}

export async function abrirPalco(canvas: HTMLCanvasElement, parado: boolean): Promise<Palco> {
  await Promise.all([document.fonts.load('40px Marcellus'), document.fonts.load('700 40px Ubuntu')])
  const pintor = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  pintor.toneMapping = NeutralToneMapping
  pintor.toneMappingExposure = 1.12
  pintor.shadowMap.enabled = true
  pintor.shadowMap.type = PCFShadowMap
  pintor.localClippingEnabled = true
  return new Palco({ pintor, reflexo: criarReflexo(pintor), parado })
}
