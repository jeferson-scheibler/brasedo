import {
  LISTA_BAIRROS,
  paginaAtual,
  type Bairro,
  type Estante,
  type Livro,
} from '../estante/estante'

export const ALTURA = 420
export const CHAO = 326
export const MIOLO = 13
const BORDA = 34
const ENTRE_LIVROS = MIOLO + 6
const ENTRE_BAIRROS = 56
const LARGURA_BAIRRO = 84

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
  return { largura: 38 + 24 * volume, altura: 128 + 50 * volume + 30 * sorteio(id) }
}

export function planejar(estante: Estante, larguraTela: number): Planta {
  let x = BORDA
  const quadras = LISTA_BAIRROS.map((bairro) => {
    const livros = estante.livros.filter((livro) => livro.bairro === bairro)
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
    const largura = Math.max(LARGURA_BAIRRO, x - ENTRE_LIVROS + MIOLO - inicio)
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
