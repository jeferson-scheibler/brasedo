import { describe, expect, it } from 'vitest'
import { ESTANTE_VAZIA, type Estante } from '../estante/estante'
import { carregar, gerarCopia, lerCopia, salvar } from './armazenamento'

const livro = { id: 'a', titulo: 'O tempo e o vento', autor: '', paginas: 300, bairro: 'querencia' }
const leitura = { id: 'l', livroId: 'a', dia: '2027-01-04', pagina: 20 }
const estante = { livros: [livro], leituras: [leitura] } as Estante
const copia = (mudanca: object) => JSON.stringify({ versao: 1, ...estante, ...mudanca })

function armazem(inicial: Record<string, string> = {}) {
  const dados = new Map(Object.entries(inicial))
  return {
    dados,
    getItem: (chave: string) => dados.get(chave) ?? null,
    setItem: (chave: string, valor: string) => void dados.set(chave, valor),
  }
}

describe('cópia', () => {
  it('volta igual depois de exportar e importar', () => {
    expect(lerCopia(gerarCopia(estante))).toEqual(estante)
  })

  it.each([
    ['texto solto', 'olá'],
    ['lista', '[]'],
    ['outra versão', copia({ versao: 2 })],
    ['sem livros', copia({ livros: null })],
    ['livro vazio', copia({ livros: [null] })],
    ['livro sem título', copia({ livros: [{ ...livro, titulo: 1 }] })],
    ['bairro desconhecido', copia({ livros: [{ ...livro, bairro: 'toString' }] })],
    ['livro repetido', copia({ livros: [livro, livro] })],
    ['leitura vazia', copia({ leituras: [3] })],
    ['data impossível', copia({ leituras: [{ ...leitura, dia: '2027-02-30' }] })],
    ['página negativa', copia({ leituras: [{ ...leitura, pagina: -1 }] })],
    ['página além do fim', copia({ leituras: [{ ...leitura, pagina: 301 }] })],
    ['leitura órfã', copia({ leituras: [{ ...leitura, livroId: 'z' }] })],
  ])('recusa %s', (_, json) => {
    expect(() => lerCopia(json)).toThrow('não é uma cópia válida')
  })
})

describe('armazenamento', () => {
  it('começa vazio e recupera o que salvou', () => {
    const local = armazem()
    expect(carregar(local)).toEqual(ESTANTE_VAZIA)
    salvar(local, estante)
    expect(carregar(local)).toEqual(estante)
  })

  it('preserva os dados ilegíveis em vez de perdê-los', () => {
    const local = armazem({ brasedo: '{quebrado' })
    expect(carregar(local)).toEqual(ESTANTE_VAZIA)
    expect(local.dados.get('brasedo-recuperacao')).toBe('{quebrado')
  })
})
