export const META_SEMANAL = 4

export interface ResumoSemanal {
  diasLidos: number
  faltam: number
  completa: boolean
}

export function diaValido(dia: string): boolean {
  const data = new Date(`${dia}T00:00:00Z`)
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === dia
}

// Datas em AAAA-MM-DD; o cálculo em UTC evita desvios de fuso.
function paraData(dia: string): Date {
  if (!diaValido(dia)) throw new RangeError(`Data inválida: ${dia}`)
  return new Date(`${dia}T00:00:00Z`)
}

export function somarDias(dia: string, dias: number): string {
  const data = paraData(dia)
  data.setUTCDate(data.getUTCDate() + dias)
  return data.toISOString().slice(0, 10)
}

/** Data no fuso do aparelho. */
export function diaLocal(data = new Date()): string {
  const partes = [data.getFullYear(), data.getMonth() + 1, data.getDate()]
  return partes.map((parte) => String(parte).padStart(2, '0')).join('-')
}

/** Segunda-feira da semana em que o dia cai. */
export function inicioDaSemana(dia: string): string {
  return somarDias(dia, -((paraData(dia).getUTCDay() + 6) % 7))
}

export function diasDaSemana(dia: string): string[] {
  const segunda = inicioDaSemana(dia)
  return Array.from({ length: 7 }, (_, i) => somarDias(segunda, i))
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

export function semanasCompletas(leituras: readonly string[]): number {
  const porSemana = new Map<string, number>()
  for (const dia of new Set(leituras)) {
    const semana = inicioDaSemana(dia)
    porSemana.set(semana, (porSemana.get(semana) ?? 0) + 1)
  }
  return [...porSemana.values()].filter((dias) => dias >= META_SEMANAL).length
}

/** Morda só aparece depois de sete dias seguidos sem leitura. */
export function mordaPresente(leituras: readonly string[], hoje: string): boolean {
  const ultima = leituras.reduce((maior, dia) => (dia > maior ? dia : maior), '')
  return ultima !== '' && somarDias(ultima, 7) < hoje
}
