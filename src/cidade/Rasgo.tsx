import { sorteio } from './planta'

const borda = (nota: string, folga: number) =>
  Array.from({ length: 141 }, (_, i) => {
    const fibra = sorteio(`${nota}${String(i)}`) * 2.4 + 2 * Math.sin(i * 0.31) * Math.sin(i * 0.11)
    return `L${(i * 10).toFixed(0)} ${(folga + fibra).toFixed(1)}`
  }).join('')
const FIBRA = `M0 16${borda('fibra', 5)}V16Z`
const CAPA = `M0 16${borda('capa', 9)}V16Z`

/** Beira rasgada da folha, sobre a capa do caderno. */
export const Rasgo = () =>
  ['baixo', 'direita'].map((lado) => (
    <svg
      key={lado}
      className={`rasgo ${lado}`}
      viewBox="0 0 1400 16"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="fibra" d={FIBRA} />
      <path className="couro" d={CAPA} />
    </svg>
  ))
