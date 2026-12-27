import {
  DepthTexture,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type IUniform,
  type PerspectiveCamera,
  type Texture,
  type WebGLRenderer,
} from 'three'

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

const FILME = `
  uniform sampler2D tCena; uniform sampler2D tFundo; uniform sampler2D tBrilho; uniform sampler2D tHalo;
  uniform vec2 uPixel; uniform float uPerto; uniform float uLonge; uniform float uFoco;
  uniform float uTempo; uniform vec3 uSol; varying vec2 vUv;

  float distancia(vec2 uv) {
    float z = texture2D(tFundo, uv).r;
    return uPerto * uLonge / (uLonge - z * (uLonge - uPerto));
  }
  /* Uma faixa nítida em torno da rua; o resto sai de foco. */
  float circulo(float d) {
    float fora = d > uFoco ? (d - uFoco - 4.5) / d * 13. : (uFoco - 4.6 - d) / d * 26.;
    return clamp(fora, 0., 9.);
  }
  float grao(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  void main() {
    float d = distancia(vUv);
    float raioCentral = circulo(d);
    vec3 cor = texture2D(tCena, vUv).rgb;
    float total = 1.;
    float volta = grao(gl_FragCoord.xy) * 6.283;
    for (int i = 1; i <= 18; i++) {
      float raio = sqrt(float(i) / 18.) * 9.;
      volta += 2.39996;
      vec2 onde = vUv + vec2(cos(volta), sin(volta)) * uPixel * raio;
      float dd = distancia(onde);
      float c = circulo(dd);
      if (dd > d) c = min(c, raioCentral * 2.);
      float entra = smoothstep(raio - .6, raio + .6, c);
      cor += mix(cor / total, min(texture2D(tCena, onde).rgb, vec3(3.)), entra);
      total += 1.;
    }
    cor /= total;

    vec3 brilho = texture2D(tBrilho, vUv).rgb;
    vec3 halo = texture2D(tHalo, vUv).rgb;
    cor += brilho * .22 + halo * vec3(.34, .19, .1);

    if (uSol.z > 0.) {
      vec2 rumo = (uSol.xy - vUv) / 22.;
      vec2 p = vUv + rumo * grao(gl_FragCoord.yx);
      float raios = 0.;
      for (int i = 0; i < 22; i++) {
        raios += dot(texture2D(tBrilho, p).rgb, vec3(.33)) * (1. - float(i) / 24.);
        p += rumo;
      }
      cor += vec3(1., .72, .4) * raios * .016 * uSol.z;
    }

    float luz = dot(cor, vec3(.2126, .7152, .0722));
    cor = mix(vec3(luz), cor, 1.16);
    cor *= mix(vec3(.92, 1.01, 1.08), vec3(1.03, 1., .96), smoothstep(.02, .55, luz));
    vec2 centro = (vUv - .5) * vec2(.95, 1.05);
    cor *= 1. - dot(centro, centro) * .95;

    gl_FragColor = vec4(cor, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float ruido = grao(gl_FragCoord.xy + fract(uTempo) * 91.7) - .5;
    gl_FragColor.rgb += ruido * .024 * (1. - .6 * luz);
  }`

const passada = (fragmentShader: string, uniforms: Record<string, IUniform>) =>
  new ShaderMaterial({
    vertexShader: VERTICE,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
  })

/** Câmera de cinema: foco seletivo, halo nas luzes, cor e grão. */
export class Lente {
  readonly shadowMap
  /** Onde o sol está na cena; sem ele, não há raios. */
  readonly sol = new Vector3(0, 0, 0)
  forcaDoSol = 0
  foco = 22

  readonly #pintor: WebGLRenderer
  readonly #cena: WebGLRenderTarget
  readonly #pequenos: [WebGLRenderTarget, WebGLRenderTarget, WebGLRenderTarget, WebGLRenderTarget]
  readonly #quadro = new Mesh(new PlaneGeometry(2, 2))
  readonly #sala = new Scene().add(this.#quadro)
  readonly #olho = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  readonly #claros = passada(CLAROS, { tCena: { value: null } })
  readonly #borrao = passada(BORRAO, { tCena: { value: null }, uPasso: { value: new Vector2() } })
  readonly #filme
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
    this.#pequenos = [alvo(), alvo(), alvo(), alvo()]
    this.#uniformes = {
      tCena: { value: this.#cena.texture },
      tFundo: { value: this.#cena.depthTexture },
      tBrilho: { value: this.#pequenos[0].texture },
      tHalo: { value: this.#pequenos[2].texture },
      uPixel: { value: new Vector2() },
      uPerto: { value: 0.5 },
      uLonge: { value: 160 },
      uFoco: { value: 22 },
      uTempo: tempo,
      uSol: { value: new Vector3() },
    }
    this.#filme = passada(FILME, this.#uniformes)
    this.#quadro.frustumCulled = false
  }

  setPixelRatio(densidade: number) {
    this.#pintor.setPixelRatio(densidade)
    this.#medir()
  }

  setSize(largura: number, altura: number, estilo?: boolean) {
    this.#pintor.setSize(largura, altura, estilo)
    this.#medir()
  }

  #medir() {
    const { x, y } = this.#pintor.getDrawingBufferSize(this.#tamanho)
    this.#cena.setSize(x, y)
    this.#pequenos.forEach((alvo, i) => {
      const fator = i < 2 ? 4 : 12
      alvo.setSize(Math.max(1, Math.round(x / fator)), Math.max(1, Math.round(y / fator)))
    })
    // O desfoque acompanha o tamanho da imagem, não o do pixel.
    const unidade = Math.max(1, y / 720)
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
    const sol = this.#uniformes.uSol.value.copy(this.sol).project(camera)
    sol.set((sol.x + 1) / 2, (sol.y + 1) / 2, this.forcaDoSol)
    this.#passar(this.#filme, null)
  }

  dispose() {
    this.#cena.dispose()
    for (const alvo of this.#pequenos) alvo.dispose()
    for (const material of [this.#claros, this.#borrao, this.#filme]) material.dispose()
    this.#quadro.geometry.dispose()
    this.#pintor.dispose()
  }
}
