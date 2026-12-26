export const BAIRROS = {
  candeeiro: { nome: 'Candeeiro', generos: 'Romances e contos' },
  minuano: { nome: 'Minuano', generos: 'Fantasia e ficção científica' },
  querencia: { nome: 'Querência', generos: 'História e biografias' },
  oficina: { nome: 'Oficina', generos: 'Ciência, ideias e estudo' },
} as const

export type Bairro = keyof typeof BAIRROS
export const LISTA_BAIRROS = Object.keys(BAIRROS) as Bairro[]
export const MAXIMO_PAGINAS = 10_000

export interface Livro {
  id: string
  titulo: string
  autor: string
  paginas: number
  bairro: Bairro
}

export interface Leitura {
  id: string
  livroId: string
  dia: string
  pagina: number
}

export interface Estante {
  livros: Livro[]
  leituras: Leitura[]
}

export const ESTANTE_VAZIA: Estante = { livros: [], leituras: [] }

export function paginaAtual({ leituras }: Estante, livroId: string): number {
  return leituras.reduce(
    (maior, l) => (l.livroId === livroId ? Math.max(maior, l.pagina) : maior),
    0,
  )
}

export function terminado(estante: Estante, livro: Livro): boolean {
  return paginaAtual(estante, livro.id) >= livro.paginas
}

export function adicionarLivro(estante: Estante, livro: Livro): Estante {
  const titulo = livro.titulo.trim()
  if (!titulo) throw new RangeError('Informe o título do livro.')
  if (!Number.isInteger(livro.paginas) || livro.paginas < 1 || livro.paginas > MAXIMO_PAGINAS) {
    throw new RangeError(`O número de páginas deve ficar entre 1 e ${String(MAXIMO_PAGINAS)}.`)
  }
  const novo = { ...livro, titulo, autor: livro.autor.trim() }
  return { ...estante, livros: [...estante.livros, novo] }
}

export function registrarLeitura(estante: Estante, leitura: Leitura): Estante {
  const livro = estante.livros.find(({ id }) => id === leitura.livroId)
  if (!livro) throw new RangeError('Livro não encontrado.')
  const atual = paginaAtual(estante, livro.id)
  if (!Number.isInteger(leitura.pagina) || leitura.pagina <= atual) {
    throw new RangeError(`Informe uma página depois da ${String(atual)}.`)
  }
  if (leitura.pagina > livro.paginas) {
    throw new RangeError(`Este livro termina na página ${String(livro.paginas)}.`)
  }
  return { ...estante, leituras: [...estante.leituras, leitura] }
}

export function desfazerLeitura(estante: Estante, id: string): Estante {
  return { ...estante, leituras: estante.leituras.filter((leitura) => leitura.id !== id) }
}

export function removerLivro(estante: Estante, id: string): Estante {
  return {
    livros: estante.livros.filter((livro) => livro.id !== id),
    leituras: estante.leituras.filter((leitura) => leitura.livroId !== id),
  }
}

/** Livros em aberto, com o último lido na frente. */
export function emLeitura(estante: Estante): Livro[] {
  const ultima = (id: string) => estante.leituras.findLastIndex((l) => l.livroId === id)
  return estante.livros
    .filter((livro) => !terminado(estante, livro))
    .sort((a, b) => ultima(b.id) - ultima(a.id))
}
