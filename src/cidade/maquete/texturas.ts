import {
  CanvasTexture,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three'
import { sorteio } from '../planta'

type Cor = readonly [number, number, number, number]

function pintar(largura: number, altura: number, cor: (x: number, y: number) => Cor): DataTexture {
  const dados = new Uint8Array(largura * altura * 4)
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) dados.set(cor(x, y), (y * largura + x) * 4)
  }
  const textura = new DataTexture(dados, largura, altura)
  textura.wrapS = textura.wrapT = RepeatWrapping
  textura.magFilter = LinearFilter
  textura.minFilter = LinearMipmapLinearFilter
  textura.generateMipmaps = true
  textura.anisotropy = 8
  textura.needsUpdate = true
  return textura
}

const cinza = (v: number, alfa = 255): Cor => [v, v, v, alfa]

/** Clarão redondo que some na borda. */
export const texturaBrilho = () =>
  pintar(64, 64, (x, y) => {
    const d = Math.min(1, Math.hypot(x - 31.5, y - 31.5) / 31.5)
    return cinza(255, Math.round(255 * (1 - d) ** 2.4))
  })

/** Trama do tecido de encadernação, usada como relevo. */
export const texturaTecido = () =>
  pintar(64, 64, (x, y) => {
    const fio =
      (x >> 2) % 2 === (y >> 2) % 2
        ? Math.sin(((x % 4) / 4) * Math.PI)
        : Math.sin(((y % 4) / 4) * Math.PI)
    return cinza(Math.round(120 + 90 * fio + 30 * sorteio(`${String(x)},${String(y)}`)))
  })

/** Sala vista da rua: estantes cheias, com a luz mais forte perto da lâmpada. */
export const texturaSala = () => {
  const textura = pintar(64, 96, (x, y) => {
    const prateleira = Math.floor(y / 19)
    const v = y % 19
    const livro = Math.floor((x + prateleira * 5) / 5)
    const s = sorteio(`sala${String(prateleira)}-${String(livro)}`)
    const cheio = v > 1 && v < 9 + 8 * s
    const luz = 0.45 + 0.55 * Math.exp(-((x - 32) ** 2 + (y - 66) ** 2) / 900)
    const tom = v <= 1 ? 0.3 : cheio ? 0.38 + 0.42 * sorteio(`t${String(s)}`) : 1
    const f = 255 * luz * tom
    return [Math.min(255, f * 1.05), f * (cheio ? 0.78 : 0.94), f * (cheio ? 0.58 : 0.8), 255]
  })
  textura.colorSpace = SRGBColorSpace
  return textura
}

/** Manchas largas, para a pedra molhada e o tecido gasto. */
export const texturaManchas = () => {
  const LADO = 128
  const ruido = (x: number, y: number, f: number) => {
    const [u, v] = [(x / LADO) * f, (y / LADO) * f]
    const [i, j] = [Math.floor(u), Math.floor(v)]
    const suave = (t: number) => t * t * (3 - 2 * t)
    const [a, b] = [suave(u - i), suave(v - j)]
    const s = (dx: number, dy: number) =>
      sorteio(`m${String(f)}:${String((i + dx) % f)}:${String((j + dy) % f)}`)
    return (s(0, 0) * (1 - a) + s(1, 0) * a) * (1 - b) + (s(0, 1) * (1 - a) + s(1, 1) * a) * b
  }
  return pintar(LADO, LADO, (x, y) => {
    const n = 0.5 * ruido(x, y, 4) + 0.3 * ruido(x, y, 9) + 0.2 * ruido(x, y, 22)
    return cinza(Math.round(255 * Math.min(1, Math.max(0.12, (n - 0.32) * 2.6))))
  })
}

/** Corte do miolo: folhas empilhadas ao longo de v. */
export const texturaFolhas = () => {
  const textura = pintar(4, 64, (_, y) => {
    const v = 0.72 + 0.28 * sorteio(`folha${String(y >> 1)}`)
    return [Math.round(250 * v), Math.round(228 * v), Math.round(188 * v), 255]
  })
  textura.colorSpace = SRGBColorSpace
  return textura
}

/** Pedras em fiadas desencontradas; cada uma com seu tom. */
export function texturaPedras(colunas: number, fiadas: number, redondeza: number) {
  const LADO = 256
  return pintar(LADO, LADO, (x, y) => {
    const fiada = Math.floor((y / LADO) * fiadas)
    const v = ((y / LADO) * fiadas) % 1
    const coluna = (x / LADO) * colunas + (fiada % 2) / 2
    const u = coluna % 1
    const tom = sorteio(`pedra${String(Math.floor(coluna) % colunas)}-${String(fiada)}`)
    const borda = Math.min(u, 1 - u, ((v < 0.5 ? v : 1 - v) * colunas) / fiadas)
    const corpo = Math.min(1, borda / redondeza)
    const grao = sorteio(`${String(x)}/${String(y)}`) * 14
    return cinza(Math.round((70 + 125 * corpo ** 0.6) * (0.8 + 0.2 * tom) + grao))
  })
}

function escrever(
  largura: number,
  altura: number,
  desenhar: (ctx: CanvasRenderingContext2D) => void,
): Texture | null {
  const tela = document.createElement('canvas')
  tela.width = largura
  tela.height = altura
  const ctx = tela.getContext('2d')
  if (!ctx) return null
  desenhar(ctx)
  const textura = new CanvasTexture(tela)
  textura.colorSpace = SRGBColorSpace
  textura.anisotropy = 8
  return textura
}

export interface Letreiro {
  titulo: string
  largura: number
  altura: number
  /** Onde o título começa e termina, a partir do chão. */
  base: number
  topo: number
}

/** Reparte o título em linhas de comprimento parecido, sem quebrar palavras. */
export function repartir(titulo: string, linhas: number): string[] {
  const alvo = titulo.length / linhas
  const partes: string[] = []
  let linha = ''
  for (const palavra of titulo.split(/\s+/)) {
    const junta = linha ? `${linha} ${palavra}` : palavra
    const cheia = Math.abs(junta.length - alvo) > Math.abs(linha.length - alvo)
    if (linha && cheia && partes.length < linhas - 1) {
      partes.push(linha)
      linha = palavra
    } else linha = junta
  }
  return [...partes, linha]
}

const MENOR = 8

/** Escolhe a quebra que deixa a letra maior; corta só o que nem assim cabe. */
export function comporTitulo(
  titulo: string,
  espaco: number,
  largura: number,
  medir: (texto: string) => number,
) {
  const [melhor] = ([0.46, 0.33, 0.23] as const)
    .map((parte, i) => {
      const linhas = repartir(titulo, i + 1)
      const maior = Math.max(...linhas.map(medir))
      return { linhas, tamanho: Math.min(largura * parte, espaco / maior) }
    })
    .sort((a, b) => b.tamanho - a.tamanho)
  const tamanho = Math.max(MENOR, melhor?.tamanho ?? MENOR)
  const linhas = (melhor?.linhas ?? [titulo]).map((linha) => {
    let texto = linha
    while (texto.length > 1 && medir(texto) * tamanho > espaco * 1.02) {
      texto = `${texto.replace(/…$/, '').slice(0, -1).trimEnd()}…`
    }
    return texto
  })
  return { linhas, tamanho }
}

/** Título gravado na lombada, de baixo para cima. */
export const texturaTitulo = ({ titulo, largura, altura, base, topo }: Letreiro) =>
  escrever(Math.round(largura * 6), Math.round(altura * 6), (ctx) => {
    const fonte = (tamanho: number) => `${String(tamanho)}px Marcellus, Georgia, serif`
    ctx.font = fonte(100)
    const medir = (texto: string) => ctx.measureText(texto).width / 100
    const { linhas, tamanho } = comporTitulo(titulo, topo - base, largura, medir)
    ctx.scale(6, 6)
    ctx.translate(largura / 2, altura - (base + topo) / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.font = fonte(tamanho)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    linhas.forEach((linha, i) => {
      const y = (i - (linhas.length - 1) / 2) * tamanho * 1.1
      ctx.fillStyle = 'rgba(20, 4, 24, .7)'
      ctx.fillText(linha, 0.8, y + 0.9)
      ctx.fillStyle = '#fff3d4'
      ctx.fillText(linha, 0, y)
    })
  })

export const texturaPlaca = (nome: string) =>
  escrever(640, 160, (ctx) => {
    ctx.fillStyle = '#fbf3e2'
    ctx.fillRect(0, 0, 640, 160)
    ctx.strokeStyle = '#245a9c'
    ctx.lineWidth = 7
    ctx.strokeRect(14, 14, 612, 132)
    ctx.lineWidth = 2.5
    ctx.strokeRect(25, 25, 590, 110)
    ctx.fillStyle = '#245a9c'
    for (const x of [52, 588]) {
      for (let i = 0; i < 4; i++) {
        ctx.save()
        ctx.translate(x, 80)
        ctx.rotate((i * Math.PI) / 2)
        ctx.beginPath()
        ctx.ellipse(0, -11, 5.5, 11, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }
    ctx.font = '700 74px Ubuntu, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(nome, 320, 84)
  })
