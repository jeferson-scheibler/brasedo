import {
  DataTexture,
  DepthTexture,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type IUniform,
  type PerspectiveCamera,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { sorteio } from '../planta'

const VERTICE =
  'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }'

const CLAROS = `
  uniform sampler2D tCena; varying vec2 vUv;
  void main() {
    vec3 c = texture2D(tCena, vUv).rgb;
    float forca = max(c.r, max(c.g, c.b));
    gl_FragColor = vec4(min(c, vec3(6.)) * smoothstep(.85, 1.9, forca), 1.);
  }`

const BORRAO = `
  uniform sampler2D tCena; uniform vec2 uPasso; varying vec2 vUv;
  void main() {
    vec3 soma = texture2D(tCena, vUv).rgb * .196;
    for (int i = 1; i < 6; i++) {
      float peso = i == 1 ? .175 : i == 2 ? .121 : i == 3 ? .065 : i == 4 ? .028 : .013;
      soma += (texture2D(tCena, vUv + uPasso * float(i)).rgb + texture2D(tCena, vUv - uPasso * float(i)).rgb) * peso;
    }
    gl_FragColor = vec4(soma, 1.);
  }`

/** Achata a cor em pinceladas e guarda, no alfa, o detalhe que virou traço. */
const BANHO = `
  uniform sampler2D tCena; uniform vec2 uPixel; varying vec2 vUv;
  vec3 ler(vec2 uv) { return pow(1. - exp(-texture2D(tCena, uv).rgb * 2.1), vec3(.4545)); }
  void main() {
    vec3 centro = ler(vUv);
    vec3 melhor = centro;
    float menor = 1e3;
    for (int q = 0; q < 4; q++) {
      vec2 lado = vec2(q == 0 || q == 2 ? 1. : -1., q < 2 ? 1. : -1.);
      vec3 soma = centro;
      vec3 quad = centro * centro;
      for (int i = 0; i < 8; i++) {
        vec2 passo = vec2(float((i + 1) % 3), float((i + 1) / 3)) * 1.5;
        vec3 c = ler(vUv + lado * passo * uPixel);
        soma += c;
        quad += c * c;
      }
      soma /= 9.;
      vec3 varia = abs(quad / 9. - soma * soma);
      float v = varia.r + varia.g + varia.b;
      if (v < menor) { menor = v; melhor = soma; }
    }
    float detalhe = dot(centro - melhor, vec3(.3, .59, .11));
    gl_FragColor = vec4(melhor, clamp(.5 + detalhe * 1.6, 0., 1.));
  }`

const FOLHA = `
  uniform sampler2D tCena; uniform sampler2D tFundo; uniform sampler2D tBrilho; uniform sampler2D tHalo;
  uniform sampler2D tPapel; uniform vec2 uPixel; uniform vec2 uProporcao; uniform float uPerto;
  uniform float uLonge; uniform float uTempo; uniform mat4 uMundo; uniform float uFoco; uniform float uNoite;
  uniform vec2 uMarca;
  varying vec2 vUv;

  const vec3 PAPEL = vec3(.985, .965, .918);
  const vec3 NANQUIM = vec3(.105, .072, .066);

  float cru(vec2 uv) { return texture2D(tFundo, uv).r; }
  float distancia(float z) { return uPerto * uLonge / (uLonge - z * (uLonge - uPerto)); }
  float luzDe(vec3 c) { return dot(c, vec3(.3, .59, .11)); }

  /* O fundo é linear na tela em qualquer plano: só dobra e contorno sobram. */
  float quebra(vec2 uv, float z, vec2 passo) {
    return abs(cru(uv + passo) + cru(uv - passo) - 2. * z);
  }

  void main() {
    vec2 tela = vUv * uProporcao;
    float vez = floor(uTempo * 2.5);
    vec4 grao = texture2D(tPapel, tela * 1.7);
    vec4 mao = texture2D(tPapel, tela * .55 + vez * vec2(.37, .61));

    float z = cru(vUv);
    float d = distancia(z);
    bool ceu = z > .9999;
    vec4 p = uMundo * vec4(vUv * 2. - 1., z * 2. - 1., 1.);
    vec3 mundo = p.xyz / p.w;
    vec2 onde = ceu ? vec2(mundo.x, mundo.y) * .02 : vec2(mundo.x + mundo.z * .6, mundo.y + mundo.z * .35) * .11;
    vec4 agua = texture2D(tPapel, onde);
    vec4 gota = texture2D(tPapel, onde * 2.9 + .3);

    /* Aquarela: tons em degraus, pigmento na borda e grão do papel. */
    vec2 treme = (mao.rg - .5) * uPixel * 3.;
    vec4 banho = texture2D(tCena, vUv + treme);
    vec3 cor = banho.rgb;
    cor += (banho.a - .5) * 1.1 * (1. - smoothstep(uFoco + 4., uFoco + 14., d));
    float luz = luzDe(cor);
    float longe = smoothstep(uFoco + 7., uFoco + 30., d);
    float alvo = luz + (agua.r - .5) * .08 + (gota.g - .5) * .02;
    float degrau = (floor(alvo * 6.) + smoothstep(.32, .68, fract(alvo * 6.))) / 6.;
    float novo = mix(alvo, degrau, .62);
    novo = mix(.17, 1., pow(clamp(novo, 0., 1.), .82));
    cor *= novo / max(luz, .04);
    cor = mix(vec3(luzDe(cor)), cor, 1.28);

    vec3 a = texture2D(tCena, vUv + vec2(3.2, 0.) * uPixel).rgb;
    vec3 b = texture2D(tCena, vUv - vec2(3.2, 0.) * uPixel).rgb;
    vec3 c = texture2D(tCena, vUv + vec2(0., 3.2) * uPixel).rgb;
    vec3 e = texture2D(tCena, vUv - vec2(0., 3.2) * uPixel).rgb;
    float poca = smoothstep(.03, .3, length(a - b) + length(c - e));
    cor *= 1. - .16 * poca;

    vec3 halo = texture2D(tHalo, vUv).rgb;
    vec3 brilho = texture2D(tBrilho, vUv).rgb;
    float clarao = 1. - exp(-luzDe(halo) * 1.5 - luzDe(brilho) * .5);
    float acesa = max(smoothstep(.6, .85, max(cor.r, cor.g)), clarao);
    cor *= mix(vec3(1.), vec3(.5, .62, .86), uNoite * (1. - acesa));
    cor = mix(cor, vec3(1., .82, .45), clarao * .62);

    /* A folha: a tinta acaba antes da margem, em mancha irregular. */
    vec2 beira = min(vUv, 1. - vUv) * uProporcao;
    float topo = (1. - vUv.y) * uProporcao.y;
    vec4 borra = texture2D(tPapel, vec2(mundo.x * .012, 0.) + tela * .42);
    float falha = (borra.r - .5) * .62 + (borra.g - .5) * .2 + (grao.g - .5) * .03;
    float cobre = ceu
      ? min(beira.x * 1.6, topo * 2.4) + falha + .02
      : beira.x * 2.6 + falha * .6 + .02;
    /* O canto da marca fica sempre em papel. */
    vec2 canto = vec2(tela.x, topo) / uMarca;
    if (ceu) cobre = min(cobre, (pow(dot(canto * canto * canto, vec2(1.)), .333) - 1.12) * .3 + falha * .4);
    float tinta = smoothstep(0., .022, cobre);
    float orla = tinta * smoothstep(.075, .012, cobre);
    float dilui = ceu ? .06 + .3 * smoothstep(.45, .75, agua.g) : .06 + .3 * longe;
    vec3 lavada = mix(cor, PAPEL, dilui);
    lavada *= 1. - orla * .2;
    lavada *= 1. - (grao.b - .5) * .17 * (1.15 - luzDe(lavada));
    vec3 folha = mix(PAPEL, lavada, tinta);
    float pingo = texture2D(tPapel, tela * 1.05 + .17).r;
    folha = mix(folha, mix(cor, PAPEL, .45), (1. - tinta) * smoothstep(.735, .75, pingo) * step(-.3, cobre));

    /* Nanquim: contorno que engrossa e afina, dobras finas e hachura. */
    vec2 pena = uPixel * (.5 + .8 * mao.r);
    vec2 uv = vUv + (mao.gr - .5) * uPixel * 3.4;
    float zz = cru(uv);
    float dd = distancia(zz);
    float escala = dd * dd * (uLonge - uPerto) / (uLonge * uPerto) * uFoco / dd;
    float salto = max(max(quebra(uv, zz, vec2(pena.x, 0.)), quebra(uv, zz, vec2(0., pena.y))),
      max(quebra(uv, zz, pena * .75), quebra(uv, zz, vec2(pena.x, -pena.y) * .75))) * escala;
    float perto = 1. - smoothstep(uFoco + 3., uFoco + 16., dd);
    float traco = smoothstep(.09, .3, salto) + .55 * smoothstep(.014, .034, salto) * perto;
    float sulco = smoothstep(.09, .24, .5 - banho.a) * .6 * perto;
    float risca = abs(fract((mundo.x * .8 + mundo.y + mundo.z * .8) * 8.5 + agua.b * .5) - .5) * 2.;
    float hachura = smoothstep(.3, .1, risca) * smoothstep(.34, .2, luz + (gota.r - .5) * .16) * perto * (ceu ? 0. : .5);
    float nanquim = clamp(max(traco * mix(.5, 1., perto), max(sulco, hachura)), 0., 1.);
    nanquim *= 1. - .5 * smoothstep(.56, .72, grao.a);
    nanquim *= smoothstep(-.32, -.05, cobre + (ceu ? 1. : 0.));
    float frente = perto * smoothstep(-3.1, -2.4, mundo.z);
    nanquim *= mix(.62, 1., frente);
    vec3 pigmento = mix(mix(NANQUIM, lavada * .45, .7), NANQUIM, frente);
    folha = mix(folha, pigmento, nanquim * .93);

    folha *= 1. - (grao.b - .5) * .05;
    gl_FragColor = vec4(folha, 1.);
  }`

/** Ruído que se repete sem emenda: manchas, água e fibra do papel. */
function texturaPapel(lado = 256) {
  const dados = new Uint8Array(lado * lado * 4)
  const canal = (semente: number, malhas: readonly number[], queda: number) => {
    const soma = new Float32Array(lado * lado)
    let peso = 1
    malhas.forEach((malha, oitava) => {
      const nos = Array.from({ length: malha * malha }, (_, i) =>
        sorteio(`papel${String(semente)}${String(oitava)}-${String(i)}`),
      )
      const no = (x: number, y: number) => nos[(y % malha) * malha + (x % malha)] ?? 0
      for (let y = 0; y < lado; y++) {
        const v = (y / lado) * malha
        const j = Math.floor(v)
        const fy = (v - j) ** 2 * (3 - 2 * (v - j))
        for (let x = 0; x < lado; x++) {
          const u = (x / lado) * malha
          const i = Math.floor(u)
          const fx = (u - i) ** 2 * (3 - 2 * (u - i))
          const cima = no(i, j) * (1 - fx) + no(i + 1, j) * fx
          const baixo = no(i, j + 1) * (1 - fx) + no(i + 1, j + 1) * fx
          soma[y * lado + x] = (soma[y * lado + x] ?? 0) + peso * (cima * (1 - fy) + baixo * fy)
        }
      }
      peso *= queda
    })
    const [menor, maior] = soma.reduce(
      ([a, b], v) => [Math.min(a, v), Math.max(b, v)],
      [Infinity, -Infinity],
    )
    return soma.map((v) => ((v - menor) / (maior - menor)) * 255)
  }
  ;[
    canal(1, [4, 8, 16, 32, 64], 0.55),
    canal(2, [6, 12, 24, 48, 96], 0.55),
    canal(3, [64, 128], 0.8),
    canal(4, [32, 64, 128], 0.8),
  ].forEach((valores, c) => {
    valores.forEach((v, i) => {
      dados[i * 4 + c] = v
    })
  })
  const textura = new DataTexture(dados, lado, lado)
  textura.wrapS = textura.wrapT = RepeatWrapping
  textura.magFilter = LinearFilter
  textura.minFilter = LinearMipmapLinearFilter
  textura.generateMipmaps = true
  textura.needsUpdate = true
  return textura
}

const passada = (fragmentShader: string, uniforms: Record<string, IUniform>) =>
  new ShaderMaterial({
    vertexShader: VERTICE,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
  })

/** Desenha a cena à mão: aquarela em manchas, nanquim por cima e papel por baixo. */
export class Lente {
  readonly shadowMap
  foco = 22
  /** De 0, dia claro, a 1, noite fechada. */
  noite = 0

  readonly #pintor: WebGLRenderer
  readonly #cena: WebGLRenderTarget
  readonly #pequenos: [WebGLRenderTarget, WebGLRenderTarget, WebGLRenderTarget, WebGLRenderTarget]
  readonly #quadro = new Mesh(new PlaneGeometry(2, 2))
  readonly #sala = new Scene().add(this.#quadro)
  readonly #olho = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  readonly #claros = passada(CLAROS, { tCena: { value: null } })
  readonly #borrao = passada(BORRAO, { tCena: { value: null }, uPasso: { value: new Vector2() } })
  readonly #banho: WebGLRenderTarget
  readonly #papel = texturaPapel()
  readonly #achatar
  readonly #folha
  readonly #tamanho = new Vector2()
  readonly #uniformes

  constructor(pintor: WebGLRenderer, tempo: IUniform<number>) {
    this.#pintor = pintor
    this.shadowMap = pintor.shadowMap
    const alvo = (samples = 0) =>
      new WebGLRenderTarget(4, 4, {
        type: HalfFloatType,
        samples,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: samples > 0,
      })
    this.#cena = alvo(4)
    this.#cena.depthTexture = new DepthTexture(4, 4)
    this.#banho = new WebGLRenderTarget(4, 4, { depthBuffer: false })
    this.#pequenos = [alvo(), alvo(), alvo(), alvo()]
    this.#uniformes = {
      tCena: { value: this.#banho.texture },
      tFundo: { value: this.#cena.depthTexture },
      tBrilho: { value: this.#pequenos[0].texture },
      tHalo: { value: this.#pequenos[2].texture },
      uPixel: { value: new Vector2() },
      uPerto: { value: 0.5 },
      uLonge: { value: 160 },
      uFoco: { value: 22 },
      uNoite: { value: 0 },
      uMarca: { value: new Vector2() },
      uTempo: tempo,
      tPapel: { value: this.#papel },
      uProporcao: { value: new Vector2(1, 1) },
      uMundo: { value: new Matrix4() },
    }
    this.#folha = passada(FOLHA, this.#uniformes)
    this.#achatar = passada(BANHO, {
      tCena: { value: this.#cena.texture },
      uPixel: this.#uniformes.uPixel,
    })
    this.#quadro.frustumCulled = false
  }

  setPixelRatio(densidade: number) {
    this.#pintor.setPixelRatio(densidade)
    this.#medir()
  }

  setSize(largura: number, altura: number, estilo?: boolean) {
    this.#pintor.setSize(largura, altura, estilo)
    const larga = matchMedia('(min-width: 60rem)').matches
    this.#uniformes.uMarca.value.set(larga ? 235 : 168, larga ? 88 : 60).divideScalar(altura)
    this.#medir()
  }

  #medir() {
    const { x, y } = this.#pintor.getDrawingBufferSize(this.#tamanho)
    this.#cena.setSize(x, y)
    this.#banho.setSize(x, y)
    this.#pequenos.forEach((alvo, i) => {
      const fator = i < 2 ? 4 : 12
      alvo.setSize(Math.max(1, Math.round(x / fator)), Math.max(1, Math.round(y / fator)))
    })
    // O traço acompanha o tamanho da imagem, não o do pixel.
    const unidade = Math.max(0.7, y / 620)
    this.#uniformes.uProporcao.value.set(x / y, 1)
    this.#uniformes.uPixel.value.set(unidade / x, unidade / y)
  }

  #passar(material: ShaderMaterial, destino: WebGLRenderTarget | null) {
    this.#quadro.material = material
    this.#pintor.setRenderTarget(destino)
    this.#pintor.render(this.#sala, this.#olho)
  }

  #borrar(origem: Texture, meio: WebGLRenderTarget, fim: WebGLRenderTarget) {
    const passo = this.#borrao.uniforms['uPasso']?.value as Vector2
    const entrada = this.#borrao.uniforms['tCena'] as IUniform
    entrada.value = origem
    passo.set(1 / fim.width, 0)
    this.#passar(this.#borrao, meio)
    entrada.value = meio.texture
    passo.set(0, 1 / fim.height)
    this.#passar(this.#borrao, fim)
  }

  render(cena: Scene, camera: PerspectiveCamera) {
    this.#pintor.setRenderTarget(this.#cena)
    this.#pintor.render(cena, camera)

    const [a, b, c, d] = this.#pequenos
    const entrada = this.#claros.uniforms['tCena'] as IUniform
    entrada.value = this.#cena.texture
    this.#passar(this.#claros, a)
    this.#borrar(a.texture, b, a)
    this.#borrar(a.texture, d, c)

    this.#uniformes.uPerto.value = camera.near
    this.#uniformes.uLonge.value = camera.far
    this.#uniformes.uFoco.value = this.foco
    this.#uniformes.uNoite.value = this.noite
    this.#uniformes.uMundo.value.multiplyMatrices(
      camera.matrixWorld,
      camera.projectionMatrixInverse,
    )
    this.#passar(this.#achatar, this.#banho)
    this.#passar(this.#folha, null)
  }

  dispose() {
    this.#cena.dispose()
    this.#banho.dispose()
    this.#papel.dispose()
    for (const alvo of this.#pequenos) alvo.dispose()
    for (const material of [this.#claros, this.#borrao, this.#achatar, this.#folha])
      material.dispose()
    this.#quadro.geometry.dispose()
    this.#pintor.dispose()
  }
}
