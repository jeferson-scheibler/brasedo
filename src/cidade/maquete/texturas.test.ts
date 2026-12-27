import { describe, expect, it } from 'vitest'
import { comporTitulo, repartir } from './texturas'

const medir = (texto: string) => texto.length * 0.5

describe('repartir', () => {
  it('equilibra as linhas sem quebrar palavras', () => {
    expect(repartir('A mão esquerda da escuridão', 2)).toEqual(['A mão esquerda', 'da escuridão'])
    expect(repartir('Duna', 3)).toEqual(['Duna'])
  })
})

describe('comporTitulo', () => {
  it('deixa título curto em uma linha grande', () => {
    expect(comporTitulo('Duna', 100, 50, medir)).toEqual({ linhas: ['Duna'], tamanho: 23 })
  })

  it('quebra o título longo e não perde nenhuma palavra', () => {
    const { linhas, tamanho } = comporTitulo('A mão esquerda da escuridão', 90, 46, medir)
    expect(linhas.join(' ')).toBe('A mão esquerda da escuridão')
    expect(tamanho).toBeGreaterThan(10)
  })

  it('corta só o que não cabe na menor letra', () => {
    const { linhas, tamanho } = comporTitulo('Inconstitucionalissimamente', 60, 40, medir)
    expect(tamanho).toBe(8)
    expect(linhas[0]).toMatch(/^Inconst.*…$/)
  })
})
