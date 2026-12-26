import { describe, expect, it } from 'vitest'
import { inicioDaSemana, resumoSemanal } from './ritmoSemanal'

describe('inicioDaSemana', () => {
  it.each([
    ['2027-01-04', '2027-01-04'],
    ['2027-01-10', '2027-01-04'],
    ['2027-01-01', '2026-12-28'],
  ])('%s pertence à semana de %s', (dia, segunda) => {
    expect(inicioDaSemana(dia)).toBe(segunda)
  })

  it.each(['2027-02-30', '04/01/2027', ''])('recusa a data "%s"', (dia) => {
    expect(() => inicioDaSemana(dia)).toThrow(RangeError)
  })
})

describe('resumoSemanal', () => {
  it('completa a semana com quatro dias, mesmo com falhas no meio', () => {
    const leituras = ['2027-01-04', '2027-01-06', '2027-01-07', '2027-01-10']
    expect(resumoSemanal(leituras, '2027-01-10')).toEqual({
      diasLidos: 4,
      faltam: 0,
      completa: true,
    })
  })

  it('conta uma vez o dia com várias leituras', () => {
    expect(resumoSemanal(['2027-01-04', '2027-01-04'], '2027-01-05').diasLidos).toBe(1)
  })

  it('ignora outras semanas e dias futuros', () => {
    const leituras = ['2027-01-03', '2027-01-05', '2027-01-08']
    expect(resumoSemanal(leituras, '2027-01-06')).toEqual({
      diasLidos: 1,
      faltam: 3,
      completa: false,
    })
  })
})
