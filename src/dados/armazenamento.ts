import { BAIRROS, ESTANTE_VAZIA, MAXIMO_PAGINAS, type Estante } from '../estante/estante'
import { diaValido } from '../ritmo/ritmoSemanal'

const CHAVE = 'brasedo'
const CHAVE_RECUPERACAO = 'brasedo-recuperacao'
const VERSAO = 1

type Armazem = Pick<Storage, 'getItem' | 'setItem'>
type Registro = Record<string, unknown>

const objeto = (valor: unknown): valor is Registro =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor)
const texto = (valor: unknown): valor is string => typeof valor === 'string'
const pagina = (valor: unknown): valor is number =>
  Number.isInteger(valor) && Number(valor) >= 1 && Number(valor) <= MAXIMO_PAGINAS
const unicos = (lista: { id: string }[]) => new Set(lista.map(({ id }) => id)).size === lista.length

/** Aceita só dados íntegros, porque a cópia pode vir de um arquivo editado. */
export function lerCopia(json: string): Estante {
  const erro = new TypeError('Este arquivo não é uma cópia válida do Brasedo.')
  let dados: unknown
  try {
    dados = JSON.parse(json)
  } catch {
    throw erro
  }
  if (!objeto(dados) || dados['versao'] !== VERSAO) throw erro
  const { livros, leituras } = dados
  if (!Array.isArray(livros) || !Array.isArray(leituras)) throw erro

  const estante: Estante = {
    livros: livros.map((livro: unknown) => {
      if (!objeto(livro)) throw erro
      const { id, titulo, autor, paginas, bairro } = livro
      if (!texto(id) || !texto(titulo) || !texto(autor) || !pagina(paginas)) throw erro
      if (!texto(bairro) || !Object.hasOwn(BAIRROS, bairro)) throw erro
      return { id, titulo, autor, paginas, bairro: bairro as keyof typeof BAIRROS }
    }),
    leituras: leituras.map((leitura: unknown) => {
      if (!objeto(leitura)) throw erro
      const { id, livroId, dia, pagina: numero } = leitura
      if (!texto(id) || !texto(livroId) || !texto(dia) || !diaValido(dia)) throw erro
      if (!pagina(numero)) throw erro
      return { id, livroId, dia, pagina: numero }
    }),
  }

  const paginas = new Map(estante.livros.map((livro) => [livro.id, livro.paginas]))
  const coerente = estante.leituras.every((l) => l.pagina <= (paginas.get(l.livroId) ?? 0))
  if (!coerente || !unicos(estante.livros) || !unicos(estante.leituras)) throw erro
  return estante
}

export function gerarCopia({ livros, leituras }: Estante): string {
  return JSON.stringify({ versao: VERSAO, livros, leituras }, null, 2)
}

export function carregar(armazem: Armazem): Estante {
  const salvo = armazem.getItem(CHAVE)
  if (salvo === null) return ESTANTE_VAZIA
  try {
    return lerCopia(salvo)
  } catch {
    // Guarda o original antes que o próximo salvamento o substitua.
    armazem.setItem(CHAVE_RECUPERACAO, salvo)
    return ESTANTE_VAZIA
  }
}

export function salvar(armazem: Armazem, estante: Estante): void {
  armazem.setItem(CHAVE, gerarCopia(estante))
}
