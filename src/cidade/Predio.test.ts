import { describe, expect, it } from 'vitest'
import { ajustarTitulo } from './Predio'

describe('ajustarTitulo', () => {
  it('usa a maior letra possível em títulos curtos', () => {
    expect(ajustarTitulo('Duna', 110, 50)).toEqual({ linhas: ['Duna'], tamanho: 21 })
  })

  it('quebra perto do meio quando a letra fica maior em duas linhas', () => {
    const { linhas, tamanho } = ajustarTitulo('A mão esquerda da escuridão', 95, 46)
    expect(linhas).toEqual(['A mão esquerda', 'da escuridão'])
    expect(tamanho).toBeGreaterThan(11)
  })

  it('corta só o que não cabe na menor letra', () => {
    const { linhas, tamanho } = ajustarTitulo('Inconstitucionalissimamente', 80, 40)
    expect(tamanho).toBe(9.5)
    expect(linhas).toEqual(['Inconstitucion…'])
  })
})
