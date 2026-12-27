import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Plane,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  Vector4,
} from 'three'
import { sorteio, type Construcao } from '../planta'
import { corDoLivro } from '../Predio'
import { bojo } from './cais'
import {
  comMordidas,
  criarMateriais,
  VELA,
  type Ambiente,
  type Clima,
  type Texturas,
} from './materiais'
import { silhuetaLendo, subirHera } from './objetos'
import {
  arco,
  caixa,
  capa,
  curvaDaLombada,
  extrudar,
  laje,
  molduraArco,
  nervura,
  Pecas,
  type Ajuste,
} from './pecas'
import { erguerTelhado } from './telhados'
import { texturaTitulo } from './texturas'

/** Uma unidade da maquete vale 40 da planta. */
export const ESCALA = 1 / 40
const PASTA = 0.075
const TERREO = 38 * ESCALA
const SOTAO = 42 * ESCALA
const OURO = '#d9a955'
const PEDRA = '#d8c6a6'
const FLORES = ['#ff7a8a', '#ffd166', '#f4f1ff', '#ff9a52']

export interface LivroEmPe {
  id: string
  grupo: Group
  l: number
  a: number
  p: number
  /** Altura total, com telhado ou andaime. */
  topo: number
  progresso: number
  chamine: Vector3 | null
  bandeira: Mesh | null
  /** Aproxima a obra do progresso atual; devolve se ainda se move. */
  avancar: (passo: number) => boolean
  descartar: () => void
}

type Encaixe = Pick<Ajuste, 'curva' | 'parede'>

function janela(
  pecas: Pecas,
  x: number,
  y: number,
  l: number,
  a: number,
  sorte: number,
  encaixe: Encaixe,
  floreira?: string,
) {
  const em = (z: number, dx = 0, dy = 0) => ({ ...encaixe, x: x + dx, y: y + dy, z })
  pecas
    .por('vidro', extrudar(arco(l, a), 0.005), VELA, {
      ...em(0.008),
      sorte,
      quadro: [x - l / 2, y, l, a],
    })
    .por('tinta', extrudar(molduraArco(l, a, 0.035), 0.05), PEDRA, em(0))
    .por('tinta', caixa(0.018, a, 0.02), '#4a2338', em(0.022, 0, a / 2))
    .por('tinta', caixa(l, 0.018, 0.02), '#4a2338', em(0.022, 0, a * 0.52))
    .por('tinta', caixa(l + 0.13, 0.04, 0.11), PEDRA, em(0.045, 0, -0.02))
    .por('halo', new PlaneGeometry(l * 3.6, a * 2.3), VELA, { ...em(0.09, 0, a / 2), sorte })
  // Cortinas entreabertas e, às vezes, alguém lendo.
  const s = sorteio(`${String(sorte)}cortina`)
  if (s < 0.7) {
    for (const lado of [-1, 1]) {
      const pano = caixa(l * (0.14 + 0.14 * s), a * 0.94, 0.012)
      pecas.por('tinta', pano, ['#8c5a44', '#5f6d5c', '#a98a5c'][Math.floor(s * 4.2)], {
        ...em(0.014, lado * l * 0.41, a * 0.47),
        sombra: (px) => 0.7 + 0.3 * Math.sin(px * 130),
      })
    }
  }
  if (s > 0.55 && l > 0.3) {
    const pessoa = extrudar(silhuetaLendo(), 0.004)
    pessoa.scale(l * 2.7, l * 2.7, 1)
    pecas.por('tinta', pessoa, '#241612', em(0.013))
  }
  if (floreira === undefined) return
  pecas.por('tinta', caixa(l + 0.08, 0.085, 0.09), '#7b4030', em(0.12, 0, -0.07))
  for (let i = 0; i < 6; i++) {
    const s = sorteio(`${floreira}${String(i)}`)
    const flor = i % 2 ? (FLORES[Math.floor(s * FLORES.length)] ?? '#ff7a8a') : '#4c9a5b'
    pecas.por(
      'tinta',
      new IcosahedronGeometry(0.036 + 0.014 * s, 0),
      flor,
      em(0.12 + 0.03 * s, (i / 5 - 0.5) * l, -0.015 + 0.025 * s),
    )
  }
}

function porta(pecas: Pecas, l: number, cor: string, encaixe: Encaixe) {
  const largura = Math.min(0.46, l * 0.42)
  const altura = 0.72
  const em = (z: number, x = 0, y = 0) => ({ ...encaixe, x, y: 0.12 + y, z })
  pecas
    .por('tinta', extrudar(molduraArco(largura, altura, 0.07), 0.08), PEDRA, em(0))
    .por('tinta', extrudar(arco(largura, altura), 0.02), cor, em(0.005))
    .por('tinta', caixa(0.012, altura - 0.02, 0.012), '#2b1020', em(0.028, 0, altura / 2))
    .por('ouro', new SphereGeometry(0.022, 10, 8), OURO, em(0.05, 0.05, 0.32))
    .por('ouro', new SphereGeometry(0.022, 10, 8), OURO, em(0.05, -0.05, 0.32))
  for (const lado of [-1, 1]) {
    for (const [y, a] of [
      [0.17, 0.2],
      [0.41, 0.17],
    ] as const) {
      const painel = caixa(largura * 0.33, a, 0.014)
      pecas.por('tinta', painel, '#ffffff', {
        ...em(0.026, lado * largura * 0.24, y),
        sombra: () => 0.12,
      })
    }
  }
  pecas
    .por(
      'tinta',
      new CylinderGeometry(largura * 0.8, largura * 0.8, 0.07, 20, 1, false, -Math.PI / 2, Math.PI),
      PEDRA,
      { z: 0.16, y: 0.085 },
    )
    .por(
      'tinta',
      new CylinderGeometry(
        largura * 1.05,
        largura * 1.05,
        0.06,
        20,
        1,
        false,
        -Math.PI / 2,
        Math.PI,
      ),
      '#d8c3a5',
      { z: 0.16, y: 0.03 },
    )
  const y = altura + 0.17
  pecas
    .por('ouro', caixa(0.02, 0.02, 0.14), OURO, em(0.07, 0, y + 0.06))
    .por('vidro', new CylinderGeometry(0.035, 0.026, 0.085, 8), VELA, {
      ...em(0.13, 0, y),
      sorte: 0,
    })
    .por('ouro', new CylinderGeometry(0.012, 0.045, 0.035, 8), OURO, em(0.13, 0, y + 0.06))
    .por('halo', new PlaneGeometry(0.75, 0.75), VELA, { ...em(0.18, 0, y), sorte: 0 })
}

/** Cercadura dourada da capa. */
function cercadura(pecas: Pecas, a: number, p: number, sentido: number, encaixe: Encaixe) {
  const meio = sentido * (p / 2 + 0.12)
  const largura = p - 0.62
  const altura = a - 0.62
  for (const [sobra, fio] of [
    [0, 0.026],
    [0.075, 0.012],
  ] as const) {
    const l = largura - 2 * sobra
    const h = altura - 2 * sobra
    for (const lado of [-1, 1]) {
      pecas
        .por('ouro', caixa(fio, h, 0.014), OURO, {
          ...encaixe,
          x: meio + (lado * l) / 2,
          y: a / 2 + 0.05,
        })
        .por('ouro', caixa(l, fio, 0.014), OURO, {
          ...encaixe,
          x: meio,
          y: a / 2 + 0.05 + (lado * h) / 2,
        })
    }
  }
}

function construirCorpo(obra: Construcao, l: number, a: number, p: number) {
  const { livro } = obra
  const cor = corDoLivro(livro)
  const escuro = `#${new Color(cor).multiplyScalar(0.32).getHexString()}`
  const curva = curvaDaLombada(l)
  const corpo = new Pecas()
  const sorte = (nome: string) => 0.95 * sorteio(livro.id + nome)

  const pano = `#${new Color(cor).lerp(new Color('#5a4a3c'), livro.bairro === 'minuano' ? 0.12 : 0.3).getHexString()}`
  corpo.por('tecido', capa(l, a, p, PASTA), pano, {
    sombra: (_, y, z) =>
      (0.5 + 0.5 * Math.min(1, y / 0.9)) *
      (0.72 + 0.28 * Math.min(1, (a - y) / 0.35)) *
      (0.72 + 0.28 * Math.min(1, (z + p) / p)),
  })
  corpo.por('folhas', laje(l - 2 * PASTA - 0.02, a - 0.02, p - PASTA - 0.1), '#ffffff', {
    folhas: 'x',
    z: -PASTA - 0.17,
  })
  corpo.por('pedra', laje(l, 0.12, p, 0.05), '#d9c4b4')
  for (const [y, h, s] of [
    [TERREO + 0.12, 0.075, 0.035],
    [a - SOTAO - 0.1, 0.03, 0.018],
    [a - SOTAO, 0.075, 0.035],
    [a - 0.13, 0.04, 0.022],
  ] as const) {
    corpo.por('ouro', nervura(l, h, s), OURO, { y })
  }

  const naFrente = { curva }
  porta(corpo, l, escuro, naFrente)
  const y = a - SOTAO + 0.2
  const vasos = sorteio(`${livro.id}vaso`) < 0.6
  if (l > 1.22) {
    for (const lado of [-1, 0, 1]) {
      janela(
        corpo,
        lado * l * 0.27,
        y,
        0.2,
        lado ? 0.42 : 0.52,
        sorte(String(lado)),
        naFrente,
        vasos ? `${livro.id}${String(lado)}` : undefined,
      )
    }
  } else {
    janela(corpo, 0, y, 0.36, 0.56, sorte('sotao'), naFrente, vasos ? livro.id : undefined)
  }

  const paredes = [
    new Matrix4().makeRotationY(Math.PI / 2).setPosition(l / 2, 0, 0),
    new Matrix4().makeRotationY(-Math.PI / 2).setPosition(-l / 2, 0, 0),
  ]
  paredes.forEach((parede, i) => {
    const sentido = i ? -1 : 1
    const encaixe = { parede }
    cercadura(corpo, a, p, sentido, encaixe)
    const andares = Math.floor((a - 1.5) / 0.95)
    for (let andar = 0; andar < andares; andar++) {
      for (const [coluna, z] of [0.31, 0.6, 0.86].entries()) {
        const nome = `lado${String(i)}${String(andar)}${String(coluna)}`
        janela(corpo, sentido * z * p, 0.95 + andar * 0.95, 0.24, 0.44, sorte(nome), encaixe)
      }
    }
  })
  const heras = sorteio(`${livro.id}hera`)
  const [direita, esquerda] = paredes
  if (heras < 0.75 && direita && esquerda) {
    subirHera(corpo, direita, 1, a * (0.45 + 0.5 * heras), p * 0.6, livro.id)
    const quina = new Matrix4().setPosition(l / 2 - 0.03, 0, 0)
    subirHera(corpo, quina, -1, a * (0.3 + 0.45 * heras), l * 0.3, `${livro.id}f`)
  }
  return corpo
}

/** Andaime de canos, com tábuas que somem quando a parede as alcança. */
function construirAndaime(l: number, a: number, p: number) {
  const grupo = new Group()
  const cano = new MeshStandardMaterial({ color: '#8a6a4a', roughness: 0.8 })
  const tabua = new MeshStandardMaterial({ color: '#b08a5e', roughness: 0.9 })
  const m = l / 2 + 0.15
  const frente = 0.36
  const alto = a + 0.35
  const postes = new Pecas()
  const materiais = { tinta: cano } as unknown as Parameters<Pecas['montar']>[0]
  for (const x of [-m, m]) {
    postes.por('tinta', new CylinderGeometry(0.022, 0.022, alto, 6), '#fff', {
      x,
      y: alto / 2,
      z: frente,
    })
    postes.por('tinta', new CylinderGeometry(0.022, 0.022, alto, 6), '#fff', {
      x,
      y: alto / 2,
      z: -p,
    })
  }
  grupo.add(postes.montar(materiais))

  const niveis: { y: number; malha: Group }[] = []
  for (let y = 1.1; y < alto; y += 0.98) {
    const andar = new Pecas()
    andar.por('tinta', caixa(2 * m + 0.2, 0.035, 0.3), '#fff', { y, z: -p - 0.02 })
    andar.por('tinta', caixa(0.12, 0.03, p + frente), '#fff', { x: m, y, z: (frente - p) / 2 })
    andar.por('tinta', caixa(0.12, 0.03, p + frente), '#fff', { x: -m, y, z: (frente - p) / 2 })
    const malha = andar.montar({ tinta: tabua } as unknown as Parameters<Pecas['montar']>[0])
    niveis.push({ y, malha })
    grupo.add(malha)
  }
  return {
    grupo,
    acompanhar(erguido: number) {
      for (const { y, malha } of niveis) malha.visible = y > erguido - 0.1
    },
    descartar() {
      cano.dispose()
      tabua.dispose()
    },
  }
}

/** Pavio mostra até onde a leitura chegou. */
function construirPavio(texturas: Texturas, clima: Clima) {
  const pecas = new Pecas()
  pecas
    .por('ouro', new CylinderGeometry(0.13, 0.155, 0.06, 14), OURO, { y: 0.03 })
    .por('vidro', bojo(0.115, 0.24), VELA, { y: 0.06, sorte: 0 })
    .por('ouro', new CylinderGeometry(0.05, 0.145, 0.09, 14), OURO, { y: 0.345 })
    .por('ouro', new CylinderGeometry(0.07, 0.07, 0.05, 14), '#5b4a3c', { y: 0.41 })
    .por('ouro', new CylinderGeometry(0.03, 0.09, 0.035, 14), OURO, { y: 0.45 })
    .por('tinta', new TorusGeometry(0.17, 0.009, 6, 22, Math.PI), '#3a2a22', { y: 0.36 })
    .por('halo', new PlaneGeometry(1.7, 1.7), VELA, { y: 0.2, z: 0.16, sorte: 0 })
  for (const x of [-0.04, 0.04]) {
    pecas.por('tinta', new SphereGeometry(0.016, 8, 8), '#3a1026', { x, y: 0.2, z: 0.128 })
  }
  for (const lado of [-1, 1]) {
    const haste = new CatmullRomCurve3(
      [
        [0.1, 0.05],
        [0.18, 0.1],
        [0.185, 0.3],
        [0.12, 0.385],
        [0.05, 0.39],
      ].map(([x = 0, y = 0]) => new Vector3(x * lado, y, 0)),
    )
    pecas.por('ouro', new TubeGeometry(haste, 20, 0.014, 6), OURO)
  }
  return pecas.montar(criarMateriais({ texturas, clima }))
}

export function criarLivro(obra: Construcao, { texturas, clima }: Ambiente): LivroEmPe {
  const { livro, x } = obra
  const l = obra.largura * ESCALA
  const a = obra.altura * ESCALA
  const p = 2 + 0.35 * sorteio(`${livro.id}fundo`)
  const grupo = new Group()
  grupo.position.set(x * ESCALA + l / 2, 0, 0)

  const mordidas = [
    new Vector4(l / 2, a * 0.985, 0.05, 0.42),
    new Vector4(-l / 2, a * (0.42 + 0.2 * sorteio(`${livro.id}m`)), 0.02, 0.27),
    new Vector4(l / 2, a * 0.42, -p * 0.55, 0.36),
    new Vector4(l * 0.3, a * 0.33, 0.12, 0.13),
  ]
  const corte = new Plane(new Vector3(0, -1, 0), a)
  const sobra = new Plane(new Vector3(0, 1, 0), -a)
  const materiais = criarMateriais({ texturas, clima, mordidas, corte })
  const corpo = construirCorpo(obra, l, a, p).montar(materiais)
  grupo.add(corpo)

  const mapa = texturaTitulo({
    titulo: livro.titulo,
    largura: obra.largura,
    altura: obra.altura,
    base: 50,
    topo: obra.altura - 50,
  })
  const curva = curvaDaLombada(l)
  const pele = new PlaneGeometry(l, a, 16, 1)
  pele.translate(0, a / 2, 0)
  const pontos = pele.getAttribute('position')
  for (let i = 0; i < pontos.count; i++) pontos.setZ(i, curva(pontos.getX(i)) + 0.012)
  pele.computeVertexNormals()
  const gravacao = new MeshStandardMaterial({
    map: mapa,
    transparent: true,
    roughness: 0.45,
    emissive: '#fff0c9',
    emissiveMap: mapa,
    emissiveIntensity: 0.3,
    visible: mapa !== null,
    clippingPlanes: [corte],
  })
  comMordidas(gravacao, clima, mordidas)
  const titulo = new Mesh(pele, gravacao)
  titulo.renderOrder = 1
  // O que falta ler fica só a lápis.
  const lapis = new Mesh(
    pele,
    new MeshBasicMaterial({
      map: mapa,
      color: '#2c1c17',
      transparent: true,
      visible: mapa !== null,
      clippingPlanes: [sobra],
    }),
  )
  lapis.renderOrder = 2
  grupo.add(titulo, lapis)

  const fantasma = new MeshBasicMaterial({
    color: new Color(corDoLivro(livro)).lerp(new Color('#fff6e2'), 0.72),
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    clippingPlanes: [sobra],
  })
  const molde = new Mesh(laje(l, a, p), fantasma)
  grupo.add(molde)

  const corteDoMiolo = new Pecas()
    .por('tinta', laje(l, 0.03, p), corDoLivro(livro))
    .por('folhas', laje(l - 2 * PASTA, 0.05, p - PASTA - 0.06), '#ffffff', {
      folhas: 'x',
      z: -PASTA - 0.13,
      y: 0.005,
    })
    .montar(criarMateriais({ texturas, clima }))
  grupo.add(corteDoMiolo)

  const pecasDoTelhado = new Pecas()
    .por('tinta', laje(l, 0.09, p, 0.09), PEDRA)
    .por('tinta', laje(l, 0.05, p, 0.05), '#cdb394', { y: -0.05 })
  const base = 0.09
  const telhado = new Group()
  const alto = new Pecas()
  const { altura, chamine, mastro } = erguerTelhado(livro.bairro, alto, {
    l,
    p,
    cor: corDoLivro(livro),
    sorte: 0.9 * sorteio(`${livro.id}telhado`),
  })
  const coberta = alto.montar(criarMateriais({ texturas, clima }))
  coberta.position.y = base
  telhado.add(pecasDoTelhado.montar(criarMateriais({ texturas, clima })), coberta)
  telhado.position.y = a

  let bandeira: Mesh | null = null
  if (mastro) {
    const pano = new BoxGeometry(0.46, 0.22, 0.012, 6, 1, 1)
    pano.translate(0.24, -0.12, 0)
    bandeira = new Mesh(pano, new MeshStandardMaterial({ color: '#ff6a21', roughness: 0.7 }))
    bandeira.position.set(mastro[0], mastro[1] + base, mastro[2])
    telhado.add(bandeira)
  }
  grupo.add(telhado)

  const andaime = construirAndaime(l, a, p)
  const pavio = construirPavio(texturas, clima)
  pavio.scale.setScalar(1.3)
  grupo.add(andaime.grupo, pavio)

  let atual = obra.progresso
  let pouso = atual >= 1 ? 1 : 0
  const vestir = () => {
    const pronto = atual >= 1
    const erguido = pronto ? a : Math.max(0.16, a * atual)
    corte.constant = pronto ? a + 9 : erguido
    sobra.constant = -erguido
    telhado.visible = pronto
    telhado.position.y = a + (1 - pouso) ** 2 * 2.2
    telhado.scale.setScalar(0.6 + 0.4 * pouso)
    molde.visible = andaime.grupo.visible = pavio.visible = corteDoMiolo.visible = !pronto
    andaime.acompanhar(erguido)
    corteDoMiolo.position.y = erguido - 0.03
    // Pendurado no andaime, à altura da última página lida.
    pavio.position.set(l / 2 + 0.15, erguido - 0.3, 0.42)
  }
  vestir()

  return {
    id: livro.id,
    grupo,
    l,
    a,
    p,
    topo: a + base + altura,
    progresso: atual,
    chamine: chamine ? new Vector3(chamine[0], a + base + chamine[1], chamine[2]) : null,
    bandeira,
    avancar(passo) {
      const falta = this.progresso - atual
      const pousando = atual >= 1 && pouso < 1
      if (Math.abs(falta) < 0.0005 && !pousando) return false
      if (Math.abs(falta) < 0.004) atual = this.progresso
      else atual += falta * Math.min(1, passo * 7)
      pouso = atual >= 1 ? Math.min(1, pouso + passo * 2.4) : 0
      vestir()
      return true
    },
    descartar() {
      grupo.traverse((no) => {
        if (!(no instanceof Mesh)) return
        const malha = no as Mesh
        malha.geometry.dispose()
        for (const material of [malha.material].flat()) material.dispose()
      })
      mapa?.dispose()
      andaime.descartar()
    },
  }
}
