import { describe, expect, it } from 'vitest'
import { ajustarTitulo } from './Lombada'

describe('ajustarTitulo', () => {
  it('usa a maior letra possível em títulos curtos', () => {
    expect(ajustarTitulo('Duna', 110, 22)).toEqual({ texto: 'Duna', tamanho: 22 })
  })

  it('reduz a letra antes de cortar', () => {
    const { texto, tamanho } = ajustarTitulo('O tempo e o vento', 110, 22)
    expect(texto).toBe('O tempo e o vento')
    expect(tamanho).toBeLessThan(22)
  })

  it('corta só o que não cabe na menor letra', () => {
    const { texto, tamanho } = ajustarTitulo('A mão esquerda da escuridão', 80, 14)
    expect(tamanho).toBe(9.5)
    expect(texto).toBe('A mão esquerda d…')
  })
})
