import { memo } from 'react'
import { ALTURA, CHAO, sorteio } from './planta'

const n = (valor: number) => valor.toFixed(1)
const COMPRIMENTO = 2400

function telhadoDistante(tipo: number, l: number): string {
  if (tipo < 0.28) return `l${n(l / 2)} ${n(-l * 0.6)}l${n(l / 2)} ${n(l * 0.6)}`
  if (tipo < 0.5)
    return `h${n(l * 0.2)}l${n(l * 0.3)} ${n(-l * 1.5)}l${n(l * 0.3)} ${n(l * 1.5)}h${n(l * 0.2)}`
  if (tipo < 0.68) return `c0 ${n(-l * 0.7)} ${n(l)} ${n(-l * 0.7)} ${n(l)} 0`
  if (tipo < 0.84) return `h${n(l * 0.55)}v-10h6v10H`
  return `h${n(l)}`
}

interface CamadaProps {
  nome: 'longe' | 'meio'
  base: number
  variacao: number
  acesas: number
}

export const Camada = memo(function Camada({ nome, base, variacao, acesas }: CamadaProps) {
  const silhueta: string[] = []
  const luzes: string[] = []
  let x = 0
  for (let i = 0; x < COMPRIMENTO; i++) {
    const s = (nota: string) => sorteio(`${nome}${nota}${String(i)}`)
    const l = 20 + 26 * s('l')
    const topo = CHAO - base - variacao * (0.5 * s('a') + 0.5 * Math.sin(x / 170) ** 2)
    const telhado = telhadoDistante(s('t'), l)
    silhueta.push(
      `M${n(x)} ${String(CHAO + 4)}V${n(topo)}${telhado.endsWith('H') ? `${telhado}${n(x + l)}` : telhado}V${String(CHAO + 4)}Z`,
    )
    for (let y = topo + 12, k = 0; y < CHAO - 20; y += 15, k++) {
      for (const coluna of [0.3, 0.68]) {
        if (s(`j${String(k)}${String(coluna)}`) < acesas * 0.42) {
          luzes.push(`M${n(x + l * coluna)} ${n(y)}v5`)
        }
      }
    }
    x += l + (s('v') < 0.25 ? 9 : 0)
  }
  return (
    <svg
      className={`camada ${nome}`}
      viewBox={`0 0 ${String(COMPRIMENTO)} ${String(ALTURA)}`}
      aria-hidden="true"
    >
      <path className="silhueta" d={silhueta.join('')} />
      <path className="luzes" d={luzes.join('')} />
    </svg>
  )
})

export const Estrelas = memo(function Estrelas() {
  return (
    <svg
      className="estrelas"
      viewBox="0 0 800 400"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
    >
      {Array.from({ length: 90 }, (_, i) => (
        <circle
          key={i}
          cx={n(800 * sorteio(`ex${String(i)}`))}
          cy={n(300 * sorteio(`ey${String(i)}`) ** 1.4)}
          r={n(0.5 + 1.1 * sorteio(`er${String(i)}`) ** 3)}
        />
      ))}
    </svg>
  )
})

export function Coruja() {
  return (
    <svg className="coruja" viewBox="0 0 64 40" aria-hidden="true">
      <path className="asa" d="M30 17C22 3 10 2 1 7c7 1 9 4 11 8c5-1 8 1 10 5Z" />
      <path className="asa outra" d="M34 17C42 3 54 2 63 7c-7 1-9 4-11 8c-5-1-8 1-10 5Z" />
      <path d="M32 10c6 0 9 4 9 10c0 7-4 12-9 12s-9-5-9-12c0-6 3-10 9-10ZM24 13l1-6l5 4ZM40 13l-1-6l-5 4Z" />
      <circle cx="28.5" cy="16.500" r="2.600" fill="#ffd27a" />
      <circle cx="35.500" cy="16.500" r="2.600" fill="#ffd27a" />
      <path fill="#fff1d6" d="M25 32h14v8H25Z" />
      <path fill="none" stroke="#cf4632" d="m25 32l7 5l7-5" />
    </svg>
  )
}

export function Morda() {
  return (
    <svg className="morda-voando" viewBox="0 0 200 120" aria-hidden="true">
      <path d="M97 44C80 12 38 2 4 14c10 8 9 20 18 26c-3 10 8 18 20 17c-6 14 2 30 18 34c4 12 20 14 28 3c6-9 9-24 9-50ZM103 44c17-32 59-42 93-30c-10 8-9 20-18 26c3 10-8 18-20 17c6 14-2 30-18 34c-4 12-20 14-28 3c-6-9-9-24-9-50Z" />
      <path
        d="M100 34c7 0 8 9 7 20c0 18-3 44-7 52c-4-8-7-34-7-52c-1-11 0-20 7-20ZM97 36C92 22 84 16 74 15M103 36c5-14 13-20 23-21"
        className="corpo"
      />
      <g className="olhos">
        <circle cx="52" cy="34" r="8" />
        <circle cx="148" cy="34" r="8" />
        <circle cx="70" cy="74" r="5" />
        <circle cx="130" cy="74" r="5" />
      </g>
    </svg>
  )
}

export function Poste({ x }: { x: number }) {
  return (
    <g transform={`translate(${n(x)} ${String(CHAO)})`} className="poste">
      <circle cy="-61" r="34" fill="url(#clarao)" />
      <path d="M-5 0v-4h3.400v-46h3.200v46H5v4ZM-6 -50h12v-2.500H-6ZM-5 -68L0 -75L5 -68Z" />
      <path fill="url(#vela)" d="M-4.500 -53h9l1-14h-11Z" />
    </g>
  )
}

export function Gato({ x }: { x: number }) {
  return (
    <g transform={`translate(${n(x)} ${String(CHAO)})`} className="gato">
      <path className="rabo" d="M8 -2c9 0 10-9 6-14" />
      <path d="M-8 0c-1-9 1-14 5-17l-1-9l4 3h4l4-3v9c4 4 5 10 3 17Z" />
      <circle cx="0" cy="-19" r="1" fill="#ffd27a" />
      <circle cx="5" cy="-19" r="1" fill="#ffd27a" />
    </g>
  )
}
