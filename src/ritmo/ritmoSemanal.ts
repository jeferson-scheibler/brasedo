export const META_SEMANAL = 4

export interface ResumoSemanal {
  diasLidos: number
  faltam: number
  completa: boolean
}

// Datas em AAAA-MM-DD; o cálculo em UTC evita desvios de fuso.
function paraData(dia: string): Date {
  const data = new Date(`${dia}T00:00:00Z`)
  if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== dia) {
    throw new RangeError(`Data inválida: ${dia}`)
  }
  return data
}

/** Segunda-feira da semana em que o dia cai. */
export function inicioDaSemana(dia: string): string {
  const data = paraData(dia)
  data.setUTCDate(data.getUTCDate() - ((data.getUTCDay() + 6) % 7))
  return data.toISOString().slice(0, 10)
}

export function resumoSemanal(leituras: readonly string[], hoje: string): ResumoSemanal {
  const semana = inicioDaSemana(hoje)
  const dias = new Set(leituras.filter((dia) => dia <= hoje && inicioDaSemana(dia) === semana))
  return {
    diasLidos: dias.size,
    faltam: Math.max(0, META_SEMANAL - dias.size),
    completa: dias.size >= META_SEMANAL,
  }
}
