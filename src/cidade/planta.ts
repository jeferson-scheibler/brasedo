import {
  LISTA_BAIRROS,
  paginaAtual,
  type Bairro,
  type Estante,
  type Livro,
} from '../estante/estante'

export const LARGURA = 400
export const ALTURA = 440
/** Faixa à esquerda reservada aos nomes dos bairros. */
const MARGEM = 84

// Espalha as primeiras casas pelo morro em vez de enfileirar.
const ORDEM: Record<Bairro, number[]> = {
  candeeiro: [1, 4, 0, 3, 5, 2],
  minuano: [3, 0, 5, 2, 4, 1],
  querencia: [2, 5, 1, 4, 0, 3],
  oficina: [4, 1, 3, 0, 2, 5],
}

export interface Construcao {
  livro: Livro
  progresso: number
  x: number
  y: number
  largura: number
  altura: number
}

const MORROS: Record<Bairro, { base: number; onda: number; fase: number }> = {
  candeeiro: { base: 196, onda: 13, fase: 0.4 },
  minuano: { base: 266, onda: 15, fase: 2.5 },
  querencia: { base: 336, onda: 13, fase: 4.4 },
  oficina: { base: 402, onda: 11, fase: 0.9 },
}

export function alturaDoMorro(bairro: Bairro, x: number): number {
  const { base, onda, fase } = MORROS[bairro]
  return base - onda * Math.sin((x / LARGURA) * Math.PI * 1.7 + fase)
}

/** Número estável entre 0 e 1: a mesma casa nunca muda de cara. */
export function sorteio(semente: string): number {
  let hash = 2166136261
  for (const letra of semente) hash = Math.imul(hash ^ (letra.codePointAt(0) ?? 0), 16777619)
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507)
  return ((hash ^ (hash >>> 13)) >>> 0) / 2 ** 32
}

export function construcoes(estante: Estante): Construcao[] {
  return LISTA_BAIRROS.flatMap((bairro) => {
    const livros = estante.livros.filter(
      (livro) => livro.bairro === bairro && paginaAtual(estante, livro.id) > 0,
    )
    const ordem = ORDEM[bairro]
    const vaga = (LARGURA - MARGEM - 8) / Math.max(ordem.length, livros.length)
    return livros.map((livro, i) => {
      const largura = Math.min(36, vaga * 0.82)
      const folga = (vaga - largura) * sorteio(livro.id)
      const posicao = livros.length > ordem.length ? i : (ordem[i] ?? i)
      const x = MARGEM + posicao * vaga + folga
      return {
        livro,
        progresso: paginaAtual(estante, livro.id) / livro.paginas,
        x,
        y: alturaDoMorro(bairro, x + largura / 2),
        largura,
        altura: 30 + 22 * Math.min(1, livro.paginas / 700),
      }
    })
  })
}
