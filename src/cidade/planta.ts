import {
  LISTA_BAIRROS,
  paginaAtual,
  type Bairro,
  type Estante,
  type Livro,
} from '../estante/estante'

export const ALTURA = 348
const CHAO = 302
const BORDA = 24
const ENTRE_LIVROS = 5
const ENTRE_BAIRROS = 18
const LARGURA_BAIRRO = 66

export interface Construcao {
  livro: Livro
  progresso: number
  x: number
  largura: number
  altura: number
}

export interface Quadra {
  bairro: Bairro
  x: number
  largura: number
  obras: Construcao[]
}

export interface Planta {
  largura: number
  quadras: Quadra[]
}

export const alturaDoChao = (x: number): number => CHAO - 11 * Math.sin(x / 120 + 0.5)

/** Número estável entre 0 e 1: a mesma casa nunca muda de cara. */
export function sorteio(semente: string): number {
  let hash = 2166136261
  for (const letra of semente) hash = Math.imul(hash ^ (letra.codePointAt(0) ?? 0), 16777619)
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507)
  return ((hash ^ (hash >>> 13)) >>> 0) / 2 ** 32
}

/** Como na estante: mais páginas, lombada mais grossa e mais alta. */
function medidas({ id, paginas }: Livro) {
  const volume = Math.min(1, paginas / 800)
  return { largura: 32 + 24 * volume, altura: 122 + 62 * volume + 26 * sorteio(id) }
}

export function planejar(estante: Estante, larguraTela: number): Planta {
  let x = BORDA
  const quadras = LISTA_BAIRROS.map((bairro) => {
    const livros = estante.livros.filter(
      (livro) => livro.bairro === bairro && paginaAtual(estante, livro.id) > 0,
    )
    const inicio = x
    const obras = livros.map((livro) => {
      const obra = {
        livro,
        progresso: paginaAtual(estante, livro.id) / livro.paginas,
        x,
        ...medidas(livro),
      }
      x += obra.largura + ENTRE_LIVROS
      return obra
    })
    const largura = Math.max(LARGURA_BAIRRO, x - ENTRE_LIVROS - inicio)
    x = inicio + largura + ENTRE_BAIRROS
    return { bairro, x: inicio, largura, obras }
  })

  const ocupada = x - ENTRE_BAIRROS + BORDA
  const recuo = Math.max(0, (larguraTela - ocupada) / 2)
  return {
    largura: Math.max(larguraTela, ocupada),
    quadras: quadras.map((quadra) => ({
      ...quadra,
      x: quadra.x + recuo,
      obras: quadra.obras.map((obra) => ({ ...obra, x: obra.x + recuo })),
    })),
  }
}
