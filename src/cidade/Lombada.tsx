import type { Bairro } from '../estante/estante'
import { alturaDoChao, sorteio, type Construcao } from './planta'

const n = (valor: number) => valor.toFixed(1)

const CORES: Record<Bairro, readonly [string, string, string]> = {
  candeeiro: ['#96291f', '#7a1f26', '#ad4526'],
  minuano: ['#1d5560', '#27426b', '#2f6b66'],
  querencia: ['#9a621f', '#7d4a1c', '#a8752f'],
  oficina: ['#4d5f36', '#38503f', '#6a6a35'],
}

export const ALTURA_TELHADO = 34
const PORTA = 32
const FRISO = 30

export function fachada(bairro: Bairro, l: number, a: number): string {
  const corpo = `M0 14V${n(-a)}`
  const fim = `V14Z`
  switch (bairro) {
    case 'candeeiro':
      return `${corpo}L${n(l / 2)} ${n(-a - l * 0.42)}L${n(l)} ${n(-a)}${fim}`
    case 'minuano':
      return `${corpo}H${n(l * 0.2)}L${n(l / 2)} ${n(-a - ALTURA_TELHADO)}L${n(l * 0.8)} ${n(-a)}H${n(l)}${fim}`
    case 'querencia':
      return `${corpo}A${n(l / 2)} ${n(l * 0.46)} 0 0 1 ${n(l)} ${n(-a)}${fim}`
    case 'oficina':
      return `${corpo}V${n(-a - 9)}H${n(l * 0.26)}V${n(-a)}H${n(l * 0.37)}V${n(-a - 9)}H${n(l * 0.63)}V${n(-a)}H${n(l * 0.74)}V${n(-a - 9)}H${n(l)}${fim}`
  }
}

/** Reduz a letra até o título caber; se ainda assim passar, corta. */
export function ajustarTitulo(titulo: string, espaco: number, maximo: number) {
  const LETRA = 0.5
  const tamanho = Math.max(9.5, Math.min(maximo, espaco / (titulo.length * LETRA)))
  const cabem = Math.round(espaco / (tamanho * LETRA))
  const texto = titulo.length > cabem ? `${titulo.slice(0, cabem - 1).trimEnd()}…` : titulo
  return { texto, tamanho }
}

interface Props {
  obra: Construcao
  acesas: number
  roida: boolean
}

export function Lombada({ obra, acesas, roida }: Props) {
  const { livro, largura: l, altura: a, progresso } = obra
  const forma = fachada(livro.bairro, l, a)
  const topo = a + ALTURA_TELHADO
  const pintado = progresso >= 1 ? topo : a * progresso
  const cor = CORES[livro.bairro][Math.floor(sorteio(`${livro.id}cor`) * 3)]
  const { texto, tamanho } = ajustarTitulo(livro.titulo, a - PORTA - FRISO - 14, l * 0.42)
  const id = `obra-${livro.id}`
  const luz = (nome: string) => (sorteio(livro.id + nome) < acesas ? 'vidro aceso' : 'vidro')

  return (
    <g transform={`translate(${n(obra.x)} ${n(alturaDoChao(obra.x + l / 2))})`}>
      <title>{`${livro.titulo}: ${String(Math.floor(progresso * 100))}%`}</title>
      <clipPath id={`${id}-pintura`}>
        <rect x={-2} y={-pintado} width={l + 4} height={pintado + 14} />
      </clipPath>
      <mask id={id} maskUnits="userSpaceOnUse" x={-2} y={-topo} width={l + 4} height={topo + 14}>
        <rect x={-2} y={-topo} width={l + 4} height={topo + 14} fill="#fff" />
        {roida && (
          <g fill="#000">
            <circle cx={l} cy={-a * 0.9} r={9} />
            <circle cx={l - 4} cy={-a * 0.9 + 13} r={7} />
            <circle cx={l + 2} cy={-a * 0.9 + 24} r={6} />
            <circle cx={0} cy={-a * 0.44} r={6} />
            <circle cx={-1} cy={-a * 0.44 + 9} r={5} />
          </g>
        )}
      </mask>
      <g mask={`url(#${id})`}>
        <path d={forma} className="tijolo" stroke={cor} />
        <path d={forma} fill={cor} clipPath={`url(#${id}-pintura)`} />
        <path className="friso" d={`M0 ${n(-a + 22)}H${n(l)}M0 ${n(-a + 26)}H${n(l)}`} />
        <path className="friso" d={`M0 ${n(-PORTA + 4)}H${n(l)}`} />
        {[0.25, 0.5, 0.75].map((lado) => (
          <rect
            key={lado}
            className={luz(String(lado))}
            x={l * lado - 2}
            y={-a + 5}
            width={4}
            height={9}
            rx={2}
          />
        ))}
        <path className={luz('porta')} d={`M${n(l / 2 - 5.5)} 14V-12a5.5 5.5 0 0 1 11 0V14Z`} />
        <text
          className="titulo-lombada"
          transform={`translate(${n(l / 2 + tamanho * 0.34)} ${n(-PORTA - 3)}) rotate(-90)`}
          fontSize={tamanho}
        >
          {texto}
        </text>
      </g>
    </g>
  )
}
