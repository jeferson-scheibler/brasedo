import { describe, expect, it } from 'vitest'
import type { Estante, Livro } from '../estante/estante'
import { construcoes, LARGURA, sorteio } from './planta'

const livro = (id: string): Livro => ({
  id,
  titulo: id,
  autor: '',
  paginas: 200,
  bairro: 'minuano',
})
const estante = (quantos: number): Estante => {
  const livros = Array.from({ length: quantos }, (_, i) => livro(`livro-${String(i)}`))
  return {
    livros,
    leituras: livros.map(({ id }) => ({ id, livroId: id, dia: '2027-01-04', pagina: 50 })),
  }
}

describe('construcoes', () => {
  it('ergue a obra na primeira leitura, na proporção do que foi lido', () => {
    const { livros, leituras } = estante(2)
    const obras = construcoes({ livros, leituras: leituras.slice(0, 1) })
    expect(obras.map(({ livro: { id }, progresso }) => [id, progresso])).toEqual([
      ['livro-0', 0.25],
    ])
  })

  it.each([1, 6, 40])('mantém %i construções no morro, sem sobreposição', (quantos) => {
    const obras = construcoes(estante(quantos)).sort((a, b) => a.x - b.x)
    expect(obras).toHaveLength(quantos)
    obras.forEach((obra, i) => {
      const fim = obra.x + obra.largura
      expect(fim).toBeLessThanOrEqual(obras[i + 1]?.x ?? LARGURA)
    })
  })
})

describe('sorteio', () => {
  it('repete o resultado e varia entre sementes', () => {
    expect(sorteio('a')).toBe(sorteio('a'))
    expect(new Set(['a', 'b', 'c', 'd'].map(sorteio)).size).toBe(4)
  })
})
