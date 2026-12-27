import { LUZ } from '../cidade/marca'
import { diasDaSemana, resumoSemanal, semanasCompletas } from '../ritmo/ritmoSemanal'

const NOMES = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']

const plural = (total: number, um: string, varios: string) =>
  `${String(total)} ${total === 1 ? um : varios}`

function recado(dias: string[], hoje: string): string {
  if (dias.length === 0) return 'A primeira leitura acende o fogo.'
  const { faltam, completa } = resumoSemanal(dias, hoje)
  if (completa) return 'Semana completa. O fogo está alto.'
  const restantes = diasDaSemana(hoje).filter((dia) => dia >= hoje && !dias.includes(dia)).length
  if (faltam > restantes)
    return 'Esta semana não fecha mais 4 dias, mas cada leitura ainda alimenta o fogo.'
  return `${faltam === 1 ? 'Falta' : 'Faltam'} ${plural(faltam, 'dia', 'dias')} para completar a semana.`
}

export function Ritmo({ dias, hoje }: { dias: string[]; hoje: string }) {
  const completas = semanasCompletas(dias)
  return (
    <section className="ritmo" aria-labelledby="titulo-ritmo">
      <h2 id="titulo-ritmo">Esta semana</h2>
      <ol>
        {diasDaSemana(hoje).map((dia, i) => {
          const lido = dias.includes(dia)
          const nome = NOMES[i] ?? ''
          return (
            <li key={dia} className={dia === hoje ? 'hoje' : ''}>
              <svg viewBox="0 0 40 54" aria-hidden="true" className={lido ? 'lido' : ''}>
                <path className="fundo" d="M2 52V20a18 18 0 0 1 36 0V52Z" />
                <path className="chama" transform="translate(-7.6 -3.300) scale(.23)" d={LUZ} />
                <path className="grade" d="M20 2V52M2 30H38" />
                <path className="soleira" d="M0 52.500H40" />
              </svg>
              <span aria-hidden="true">{nome.slice(0, 1).toUpperCase()}</span>
              <span className="oculto">{`${nome}: ${lido ? 'leitura feita' : 'sem leitura'}`}</span>
            </li>
          )
        })}
      </ol>
      <p>
        {recado(dias, hoje)}
        {completas > 0 &&
          ` Até aqui: ${plural(completas, 'semana completa', 'semanas completas')}.`}
      </p>
    </section>
  )
}
