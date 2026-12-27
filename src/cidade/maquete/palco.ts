import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Raycaster,
  Scene,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  type IUniform,
  type Texture,
  type WebGLRenderer,
} from 'three'
import type { Previa } from '../Desenho'
import { sorteio, type Planta } from '../planta'
import {
  criarCoruja,
  criarGato,
  criarMorda,
  criarPostes,
  criarRio,
  criarRua,
  FRENTE,
} from './cenario'
import { criarBarco, criarFogueira } from './cais'
import { criarCeu, tomDoCeu } from './ceu'
import { criarLeitor, soltarPaginas } from './objetos'
import { SO_VISTA } from './pecas'
import { criarSerra } from './serra'
import { criarLivro, ESCALA, type LivroEmPe } from './livro'
import { criarTexturas, type Clima } from './materiais'

export type Pintor = Pick<WebGLRenderer, 'setSize' | 'setPixelRatio' | 'dispose'> & {
  render: (cena: Scene, camera: PerspectiveCamera) => void
  shadowMap?: { autoUpdate: boolean; needsUpdate: boolean }
  /** Recursos de lente, quando houver. */
  foco?: number
  noite?: number
}

export interface EstadoDaCidade {
  planta: Planta
  /** Dias lidos na semana, até a meta. */
  fogo: number
  acesas: number
  roida: boolean
  previa: Previa | null
  foco: string | undefined
}

export interface OpcoesDoPalco {
  pintor: Pintor
  /** Relógio partilhado com a lente. */
  tempo?: IUniform<number>
  /** Abre com a câmera junto ao leitor. */
  abertura?: boolean
  reflexo?: Texture | null
  /** Sem movimento próprio, para quem prefere menos animação. */
  parado?: boolean
  resolucaoDoRio?: number
}

const ABERTURA = 24
const ALTURA_VISIVEL = 10.4
const GIRO = 0.36
const SUBIDA = 0.085
const FAGULHAS = 60
const BRANCO = new Color('#ffffff')
const suave = (atual: number, alvo: number, passo: number, ritmo: number) =>
  MathUtils.damp(atual, alvo, ritmo, passo)

export class Palco {
  readonly cena = new Scene()
  readonly camera = new PerspectiveCamera(ABERTURA, 1, 0.5, 160)
  readonly clima: Clima
  livros: LivroEmPe[] = []
  escolhido: string | null = null

  readonly #pintor: Pintor
  readonly #parado: boolean
  readonly #texturas = criarTexturas()
  readonly #ceu
  readonly #leitor
  readonly #paginas = soltarPaginas(16)
  #serra: ReturnType<typeof criarSerra> | null = null
  #lugarDoLeitor = 0
  #entrada = 1
  #conta = 0
  readonly #sol = new DirectionalLight('#ffffff', 2)
  readonly #contra = new DirectionalLight('#ffffff', 2)
  readonly #ambiente = new HemisphereLight('#ffffff', '#222222', 0.95)
  readonly #nevoa = new Fog('#000000', 24, 66)
  readonly #coruja
  readonly #morda
  readonly #gato
  readonly #barco
  readonly #fogueira
  readonly #fumaca = new Group()
  #nuvens: Sprite[] = []
  readonly #fagulhas
  readonly #voo = Array.from({ length: FAGULHAS }, () => ({ vida: 0, impulso: new Vector3() }))
  readonly #resolucao: number
  #cenario = new Group()
  #rio: ReturnType<typeof criarRio> | null = null
  #assinatura = ''
  #largura = 10
  #fogo = -1
  #fogoAlvo = 0
  #acesasAlvo = 0
  #roidaAlvo = 0
  #x = 0
  #xAlvo = 0
  #zoom = 1
  #inclina = new Vector2()
  #inclinaAlvo = new Vector2()
  #foco: string | undefined
  #sujo = true
  #densidade = 1
  #lentos = 0

  constructor({
    pintor,
    tempo = { value: 0 },
    abertura = false,
    reflexo = null,
    parado = false,
    resolucaoDoRio = 640,
  }: OpcoesDoPalco) {
    this.clima = { acesas: { value: 0 }, roida: { value: 0 }, tempo }
    this.#ceu = criarCeu(this.#texturas, tempo)
    this.#entrada = abertura && !parado ? 0 : 1
    this.#pintor = pintor
    this.#parado = parado
    this.#resolucao = resolucaoDoRio
    const ambiente = { texturas: this.#texturas, clima: this.clima }
    this.#coruja = criarCoruja(ambiente)
    this.#morda = criarMorda(ambiente)
    this.#gato = criarGato(ambiente)
    this.#leitor = criarLeitor(ambiente)
    this.#barco = criarBarco(ambiente)
    this.#fogueira = criarFogueira(ambiente)
    this.#fagulhas = new Points(
      new BufferGeometry().setAttribute(
        'position',
        new BufferAttribute(new Float32Array(FAGULHAS * 3).fill(-99), 3),
      ),
      new PointsMaterial({
        color: '#ffe9a8',
        size: 0.42,
        map: this.#texturas.brilho,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    )
    this.#fagulhas.frustumCulled = false

    this.cena.fog = this.#nevoa
    this.cena.environment = reflexo
    this.cena.environmentIntensity = 0.3
    this.camera.layers.enable(SO_VISTA)
    this.#sol.castShadow = true
    this.#sol.shadow.mapSize.set(2048, 2048)
    this.#sol.shadow.bias = -0.0006
    this.#sol.shadow.normalBias = 0.03
    this.#sol.shadow.radius = 4
    const quadro = this.#sol.shadow.camera
    quadro.left = quadro.bottom = -11
    quadro.right = quadro.top = 11
    quadro.far = 50
    this.#coruja.grupo.scale.setScalar(1.15)
    this.cena.add(
      this.#ceu.grupo,
      this.#ambiente,
      this.#sol,
      this.#sol.target,
      this.#contra,
      this.#contra.target,
      this.#coruja.grupo,
      this.#morda.grupo,
      this.#gato.grupo,
      this.#leitor,
      this.#paginas.malha,
      this.#barco,
      this.#fogueira.grupo,
      this.#fumaca,
      this.#fagulhas,
    )
  }

  /** Posição da câmera ao longo da rua. */
  get x(): number {
    return this.#x
  }

  atualizar({ planta, fogo, acesas, roida, previa, foco }: EstadoDaCidade) {
    const obras = planta.quadras.flatMap((quadra) => quadra.obras)
    const assinatura = JSON.stringify([planta.largura, obras.map(({ livro }) => livro)])
    if (assinatura !== this.#assinatura) {
      this.#assinatura = assinatura
      this.#reconstruir(planta)
    }
    const progresso = new Map(obras.map((obra) => [obra.livro.id, obra.progresso]))
    const paginas = new Map(obras.map(({ livro }) => [livro.id, livro.paginas]))
    for (const livro of this.livros) {
      const lido = progresso.get(livro.id) ?? 0
      const espiada =
        previa?.livroId === livro.id ? previa.pagina / (paginas.get(livro.id) ?? 1) : 0
      livro.progresso = Math.min(1, Math.max(lido, espiada))
    }
    this.#fogoAlvo = fogo
    this.#acesasAlvo = acesas
    this.#roidaAlvo = roida ? 1 : 0
    const primeira = this.#fogo < 0
    if (primeira || foco !== this.#foco || (previa && !this.escolhido)) {
      this.#foco = foco
      if (!primeira) this.escolhido = null
      this.irPara(foco ?? this.livros.at(-1)?.id)
    }
    if (primeira) {
      this.#x = this.#xAlvo
      this.#fogo = fogo
      this.clima.acesas.value = acesas
      this.clima.roida.value = this.#roidaAlvo
      this.#pintarClima()
    }
    this.#sujo = true
  }

  irPara(id: string | undefined) {
    const livro = this.livros.find((candidato) => candidato.id === id)
    // O leitor senta em frente ao livro da vez.
    this.#lugarDoLeitor = livro ? livro.grupo.position.x + livro.l / 2 + 0.1 : this.#largura / 2
    this.#xAlvo = livro ? livro.grupo.position.x + 0.25 : this.#largura / 2
    this.#limitar()
  }

  /** Arrasta a rua; `pixels` é o deslocamento do dedo. */
  arrastar(pixels: number, larguraDaTela: number) {
    this.#xAlvo -= (pixels / larguraDaTela) * ALTURA_VISIVEL * this.camera.aspect * this.#zoom
    this.#limitar()
  }

  inclinar(x: number, y: number) {
    if (!this.#parado) this.#inclinaAlvo.set(x, y)
  }

  /** Toque na tela, em coordenadas de -1 a 1. Devolve o livro tocado. */
  tocar(x: number, y: number): string | null {
    const raio = new Raycaster()
    raio.setFromCamera(new Vector2(x, y), this.camera)
    let perto = Infinity
    let tocado: string | null = null
    const ponto = new Vector3()
    for (const { id, grupo, l, p, topo } of this.livros) {
      const { x: meio } = grupo.position
      const volume = new Box3(
        new Vector3(meio - l / 2, 0, -p),
        new Vector3(meio + l / 2, topo, 0.3),
      )
      if (!raio.ray.intersectBox(volume, ponto)) continue
      const distancia = ponto.distanceTo(raio.ray.origin)
      if (distancia < perto) {
        perto = distancia
        tocado = id
      }
    }
    this.escolhido = tocado === this.escolhido ? null : tocado
    this.irPara(this.escolhido ?? undefined)
    if (!this.escolhido) this.#xAlvo = this.#x
    this.#sujo = true
    return this.escolhido
  }

  /** Onde o topo de um livro aparece, em fração da tela. */
  lugarNaTela(id: string): { x: number; y: number } | null {
    const livro = this.livros.find((candidato) => candidato.id === id)
    if (!livro) return null
    const ponto = new Vector3(livro.grupo.position.x, livro.topo + 0.1, -livro.p * 0.3)
    ponto.project(this.camera)
    return { x: (ponto.x + 1) / 2, y: (1 - ponto.y) / 2 }
  }

  celebrar(id: string) {
    const livro = this.livros.find((candidato) => candidato.id === id)
    if (!livro || this.#parado) return
    const { x } = livro.grupo.position
    const y = livro.progresso >= 1 ? livro.topo : Math.max(0.3, livro.a * livro.progresso)
    const posicao = this.#fagulhas.geometry.getAttribute('position')
    this.#voo.forEach((fagulha, i) => {
      const s = (nota: string) => sorteio(`${nota}${String(i)}`) - 0.5
      posicao.setXYZ(i, x + s('x') * livro.l, y, 0.1 + s('z') * 0.6)
      fagulha.vida = 1 + s('vida') * 0.7
      fagulha.impulso.set(s('ix') * 3.4, 2.6 + s('iy') * 3, s('iz') * 2.2)
    })
    posicao.needsUpdate = true
  }

  redimensionar(largura: number, altura: number, densidade: number) {
    if (!largura || !altura) return
    this.camera.aspect = largura / altura
    this.camera.updateProjectionMatrix()
    this.#densidade = Math.min(1.5, densidade)
    this.#pintor.setPixelRatio(this.#densidade)
    this.#pintor.setSize(largura, altura, false)
    this.#limitar()
    this.#sujo = true
  }

  /** Troca nitidez por fluidez quando o aparelho não acompanha. */
  #aliviar(passo: number) {
    this.#lentos = passo > 0.038 ? this.#lentos + 1 : Math.max(0, this.#lentos - 1)
    if (this.#lentos < 50 || this.#densidade <= 0.8) return
    this.#lentos = 0
    this.#densidade *= 0.8
    this.#pintor.setPixelRatio(this.#densidade)
  }

  /** Sombra e reflexo custam caro e mudam devagar: um quadro para cada. */
  #revezar() {
    const { shadowMap } = this.#pintor
    const par = this.#conta++ % 2 === 0
    const tudo = this.#parado || this.#conta < 3
    if (shadowMap) {
      shadowMap.autoUpdate = false
      shadowMap.needsUpdate = tudo || par
    }
    if (this.#rio) this.#rio.espelho.vez = tudo || !par
  }

  /** Avança a cena e desenha, se algo mudou. */
  quadro(passo: number): boolean {
    const tempo = (this.clima.tempo.value += this.#parado ? 0 : passo)
    let mexeu = this.#sujo || !this.#parado
    this.#sujo = false
    for (const livro of this.livros) mexeu = livro.avancar(passo) || mexeu

    const { acesas, roida } = this.clima
    acesas.value = suave(acesas.value, this.#acesasAlvo, passo, 1.6)
    roida.value = suave(roida.value, this.#roidaAlvo, passo, 2)
    if (Math.abs(this.#fogo - this.#fogoAlvo) > 0.002) {
      this.#fogo = suave(this.#fogo, this.#fogoAlvo, passo, 1.6)
      this.#pintarClima()
      mexeu = true
    }
    this.#entrada = Math.min(1, this.#entrada + passo / 4.2)
    const antes = this.#x + this.#zoom
    this.#x = suave(this.#x, this.#xAlvo, passo, 6)
    this.#zoom = suave(this.#zoom, this.escolhido ? 0.74 : 1, passo, 4)
    this.#inclina.lerp(this.#inclinaAlvo, Math.min(1, passo * 4))
    mexeu ||= Math.abs(antes - this.#x - this.#zoom) > 0.0004
    if (!mexeu) return false
    this.#aliviar(passo)

    this.#posicionarCamera()
    this.#animar(tempo, passo)
    this.#revezar()
    this.#pintor.render(this.cena, this.camera)
    return true
  }

  descartar() {
    for (const livro of this.livros) livro.descartar()
    this.cena.traverse((no) => {
      if (no instanceof Mesh) (no as Mesh).geometry.dispose()
    })
    for (const textura of Object.values(this.#texturas)) textura.dispose()
    this.#rio?.rio.dispose()
    this.#pintor.dispose()
  }

  #limitar() {
    const meia = (ALTURA_VISIVEL * this.camera.aspect) / 2 - 1.2
    const sobra = Math.max(0, this.#largura / 2 - Math.max(0, meia))
    const centro = this.#largura / 2
    this.#xAlvo = MathUtils.clamp(this.#xAlvo, centro - sobra, centro + sobra)
  }

  #reconstruir(planta: Planta) {
    const ambiente = { texturas: this.#texturas, clima: this.clima }
    for (const livro of this.livros) {
      this.cena.remove(livro.grupo)
      livro.descartar()
    }
    this.cena.remove(this.#cenario)
    this.#cenario.traverse((no) => {
      if (no instanceof Mesh) (no as Mesh).geometry.dispose()
    })
    this.#rio?.rio.dispose()

    this.#largura = planta.largura * ESCALA
    const { quadras } = planta
    this.livros = quadras.flatMap(({ obras }) => obras.map((obra) => criarLivro(obra, ambiente)))
    for (const { grupo } of this.livros) this.cena.add(grupo)
    const ultima = quadras.at(-1)
    const postes = quadras.map(({ x }) => (x - 27) * ESCALA)
    if (ultima) postes.push((ultima.x + ultima.largura + 26) * ESCALA)
    this.#rio = criarRio(this.#largura, this.clima.tempo, this.#resolucao)
    this.#serra = criarSerra(this.#largura, this.#texturas)
    this.#cenario = new Group().add(
      criarRua(planta, ambiente),
      criarPostes(postes, ambiente),
      this.#serra.grupo,
      this.#rio.rio,
    )
    this.cena.add(this.#cenario)
    this.#leitor.position.set(this.#lugarDoLeitor, 0.04, FRENTE - 0.2)
    this.#gato.grupo.position.set(((quadras[1]?.x ?? 0) + 1) * ESCALA, 0, 0.95)
    this.#gato.grupo.rotation.y = 0.25
    this.#acenderChamines()
    if (this.#fogo >= 0) this.#pintarClima()
  }

  #acenderChamines() {
    this.#fumaca.clear()
    this.#nuvens = []
    for (const { chamine, grupo, id } of this.livros) {
      if (!chamine) continue
      for (let i = 0; i < 5; i++) {
        const nuvem = new Sprite(
          new SpriteMaterial({
            map: this.#texturas.brilho,
            color: '#cfc4b4',
            transparent: true,
            depthWrite: false,
          }),
        )
        nuvem.userData = { livro: id, fase: i / 5, origem: chamine.clone().add(grupo.position) }
        this.#fumaca.add(nuvem)
        this.#nuvens.push(nuvem)
      }
    }
  }

  #pintarClima() {
    const tom = tomDoCeu(this.#fogo)
    this.#ceu.pintar(tom, this.#fogo)
    this.#pintor.noite = MathUtils.clamp(1 - this.#fogo / 2.6, 0, 1)
    this.#serra?.pintar(tom)
    this.#nevoa.color.copy(tom.nevoa)
    this.#sol.color.copy(tom.luz).lerp(BRANCO, 0.45)
    this.#sol.intensity = tom.forca
    this.#contra.color.copy(tom.contra)
    this.#ambiente.color.copy(tom.meio).lerp(tom.luz, 0.4)
    this.#ambiente.groundColor.copy(tom.chao)
    this.#rio?.tom
      .copy(tom.luz)
      .lerp(BRANCO, 0.75)
      .multiplyScalar(0.45 + 0.16 * this.#fogo)
  }

  #posicionarCamera() {
    // A abertura começa baixa, junto ao leitor, e recua até mostrar a rua.
    const t = this.#entrada
    const recuo = t * t * (3 - 2 * t)
    const quadro = ALTURA_VISIVEL * this.#zoom * MathUtils.lerp(0.36, 1, recuo)
    const distancia = quadro / 2 / Math.tan(MathUtils.degToRad(ABERTURA / 2))
    const tempo = this.clima.tempo.value
    const giro = GIRO + this.#inclina.x * 0.16 + Math.sin(tempo * 0.21) * 0.006
    const subida = SUBIDA + this.#inclina.y * 0.04 + Math.sin(tempo * 0.33) * 0.003
    const x = MathUtils.lerp(this.#lugarDoLeitor, this.#x, recuo)
    const alvoY = MathUtils.lerp(1.05, 2.72 - (1 - this.#zoom) * 0.4, recuo)
    this.camera.position.set(
      x + Math.sin(giro) * Math.cos(subida) * distancia,
      alvoY + Math.sin(subida) * distancia,
      Math.cos(giro) * Math.cos(subida) * distancia,
    )
    this.camera.lookAt(x, alvoY, 0)
    this.#pintor.foco = distancia
    this.#ceu.grupo.position.x = this.#x
    this.#ceu.grupo.rotation.y = GIRO
    this.#sol.position.set(this.#x - 13, 8.5, 9)
    this.#sol.target.position.set(this.#x, 1.5, -1)
    this.#contra.position.set(this.#x - 7, 6, -14)
    this.#contra.target.position.set(this.#x, 2, 0)
  }

  #animar(tempo: number, passo: number) {
    this.#leitor.position.x = this.#lugarDoLeitor
    this.#fogueira.grupo.position.set(this.#lugarDoLeitor + 1.15, -0.86, FRENTE + 0.95)
    this.#fogueira.animar(tempo, this.#fogo, GIRO)
    this.#serra?.animar(tempo)
    this.#paginas.animar(tempo, this.#x, ALTURA_VISIVEL * this.camera.aspect)
    const { grupo: coruja, asas } = this.#coruja
    const { grupo: morda, asas: mantos } = this.#morda
    const ameaca = this.clima.roida.value
    const alcance = ALTURA_VISIVEL * this.camera.aspect
    const volta = this.#parado ? 0.42 : (tempo / 26 + 0.28) % 1
    coruja.visible = ameaca < 0.4
    coruja.position.set(
      this.#x + (volta - 0.5) * alcance * 1.9,
      6.5 + Math.sin(volta * 9) * 0.4,
      -1.6 + Math.sin(volta * 5) * 0.8,
    )
    coruja.rotation.set(0.4, 0.85, Math.sin(tempo * 1.4) * 0.08)
    const bate = Math.sin(tempo * 6.5) * 0.5 * (0.55 + 0.45 * Math.sin(tempo * 0.7)) + 0.16
    asas[0].rotation.z = -bate
    asas[1].rotation.z = bate

    morda.visible = ameaca > 0.02
    morda.position.set(
      this.#x + 0.35 + Math.sin(tempo * 0.5) * 0.6,
      5.95 + (1 - ameaca) * 5 + Math.sin(tempo * 1.1) * 0.18,
      0.4,
    )
    morda.scale.setScalar(MathUtils.clamp(alcance / 13, 0.7, 0.92))
    morda.rotation.set(0.95, 0.25 + Math.sin(tempo * 0.4) * 0.2, Math.sin(tempo * 0.6) * 0.08)
    const abre = 0.22 + Math.sin(tempo * 3.4) * 0.3
    mantos[0].rotation.z = -abre
    mantos[1].rotation.z = abre

    this.#gato.rabo.rotation.y = Math.sin(tempo * 1.2) * 0.35
    this.#gato.rabo.rotation.z = Math.sin(tempo * 1.7) * 0.12
    this.#barco.position.x = this.#x - 1.7 + Math.sin(tempo * 0.06) * 0.7
    this.#barco.position.z = FRENTE + 2.5
    this.#barco.position.y = -1.14 + Math.sin(tempo * 1.4) * 0.025
    this.#barco.rotation.set(Math.sin(tempo * 1.1) * 0.05, 0.35, Math.sin(tempo * 1.4) * 0.06)
    this.livros.forEach(({ bandeira }, i) => {
      if (bandeira) bandeira.rotation.y = 0.25 + Math.sin(tempo * 2.3 + i) * 0.3
    })

    const prontos = new Set(this.livros.filter((l) => l.progresso >= 1).map(({ id }) => id))
    for (const nuvem of this.#nuvens) {
      const { livro, fase, origem } = nuvem.userData as {
        livro: string
        fase: number
        origem: Vector3
      }
      const t = (tempo * 0.13 + fase) % 1
      nuvem.visible = prontos.has(livro)
      nuvem.position.set(origem.x + 0.55 * t ** 1.4, origem.y + 1.3 * t, origem.z)
      nuvem.scale.setScalar(0.25 + 0.75 * t)
      nuvem.material.opacity = 0.42 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.04))
    }

    const posicao = this.#fagulhas.geometry.getAttribute('position')
    this.#fagulhas.visible = this.#voo.some(({ vida }) => vida > 0)
    this.#voo.forEach((fagulha, i) => {
      if (fagulha.vida <= 0) return
      fagulha.vida -= passo
      fagulha.impulso.y -= 2.2 * passo
      const { x, y, z } = fagulha.impulso
      const fim = fagulha.vida <= 0
      posicao.setXYZ(
        i,
        posicao.getX(i) + x * passo,
        fim ? -99 : posicao.getY(i) + y * passo,
        posicao.getZ(i) + z * passo,
      )
    })
    posicao.needsUpdate = true
  }
}
