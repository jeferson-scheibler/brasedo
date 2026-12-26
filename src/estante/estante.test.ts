import { describe, expect, it } from 'vitest'
import {
  adicionarLivro,
  desfazerLeitura,
  emLeitura,
  ESTANTE_VAZIA,
  paginaAtual,
  registrarLeitura,
  removerLivro,
  terminado,
  type Livro,
} from './estante'

const livro = (id: string, paginas = 100): Livro => ({
  id,
  titulo: `Livro ${id}`,
  autor: '',
  paginas,
  bairro: 'candeeiro',
})
const ler = (livroId: string, pagina: number, id = `${livroId}${String(pagina)}`) => ({
  id,
  livroId,
  pagina,
  dia: '2027-01-04',
})
const estante = adicionarLivro(adicionarLivro(ESTANTE_VAZIA, livro('a')), livro('b'))

describe('estante', () => {
  it('avança a página e termina o livro na última', () => {
    const meio = registrarLeitura(estante, ler('a', 40))
    expect(paginaAtual(meio, 'a')).toBe(40)
    expect(terminado(meio, livro('a'))).toBe(false)
    expect(terminado(registrarLeitura(meio, ler('a', 100)), livro('a'))).toBe(true)
  })

  it.each([0, 40, 12.5, 101, Number.NaN])('recusa a página %s', (pagina) => {
    const meio = registrarLeitura(estante, ler('a', 40))
    expect(() => registrarLeitura(meio, ler('a', pagina))).toThrow(RangeError)
  })

  it('recusa leitura de livro desconhecido', () => {
    expect(() => registrarLeitura(estante, ler('x', 10))).toThrow('Livro não encontrado.')
  })

  it.each([{ ...livro('c'), titulo: '  ' }, livro('c', 0), livro('c', 10_001)])(
    'recusa livro inválido',
    (invalido) => {
      expect(() => adicionarLivro(estante, invalido)).toThrow(RangeError)
    },
  )

  it('desfaz a leitura e volta à página anterior', () => {
    const duas = registrarLeitura(registrarLeitura(estante, ler('a', 40)), ler('a', 60, 'erro'))
    expect(paginaAtual(desfazerLeitura(duas, 'erro'), 'a')).toBe(40)
  })

  it('remove o livro com as leituras dele', () => {
    const lida = registrarLeitura(registrarLeitura(estante, ler('a', 40)), ler('b', 10))
    expect(removerLivro(lida, 'a')).toEqual({ livros: [livro('b')], leituras: [ler('b', 10)] })
  })

  it('traz primeiro o último livro lido e omite os terminados', () => {
    const lida = registrarLeitura(estante, ler('b', 10))
    expect(emLeitura(lida).map(({ id }) => id)).toEqual(['b', 'a'])
    expect(emLeitura(registrarLeitura(lida, ler('b', 100))).map(({ id }) => id)).toEqual(['a'])
  })
})
