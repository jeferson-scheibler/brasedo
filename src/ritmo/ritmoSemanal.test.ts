import { describe, expect, it } from 'vitest'
import {
  diaLocal,
  diasDaSemana,
  inicioDaSemana,
  mordaPresente,
  resumoSemanal,
  semanasCompletas,
} from './ritmoSemanal'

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

describe('calendário', () => {
  it('lista de segunda a domingo, mesmo na virada do ano', () => {
    const dias = diasDaSemana('2027-01-01')
    expect(dias).toHaveLength(7)
    expect([dias[0], dias[6]]).toEqual(['2026-12-28', '2027-01-03'])
  })

  it('usa o dia do aparelho, e não o de Greenwich', () => {
    expect(diaLocal(new Date(2027, 0, 4, 23, 30))).toBe('2027-01-04')
  })
})

describe('semanasCompletas', () => {
  it('conta só semanas com quatro dias diferentes', () => {
    const cheia = ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07']
    const repetida = ['2027-01-11', '2027-01-11', '2027-01-12', '2027-01-13']
    expect(semanasCompletas([...cheia, ...repetida])).toBe(1)
  })
})

describe('mordaPresente', () => {
  it.each([
    ['2027-01-05', false],
    ['2027-01-11', false],
    ['2027-01-12', true],
  ])('última leitura em 4 de janeiro, hoje %s: %s', (hoje, esperado) => {
    expect(mordaPresente(['2027-01-04'], hoje)).toBe(esperado)
  })

  it('não visita quem ainda não começou, e vai embora com uma leitura', () => {
    expect(mordaPresente([], '2027-01-12')).toBe(false)
    expect(mordaPresente(['2027-01-04', '2027-01-20'], '2027-01-20')).toBe(false)
  })
})
