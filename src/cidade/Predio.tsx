import type { CSSProperties } from 'react'
import type { Bairro, Livro } from '../estante/estante'
import { MIOLO, sorteio } from './planta'

const n = (valor: number) => valor.toFixed(1)

const CORES: Record<Bairro, readonly [string, string, string]> = {
  candeeiro: ['#cf4632', '#a92f45', '#dd6a3c'],
  minuano: ['#2f74b5', '#4a55b3', '#23909a'],
  querencia: ['#dd9c2c', '#bd7030', '#c9875f'],
  oficina: ['#3d9466', '#76943a', '#2a7d72'],
}

const PORTA = 38
const SOTAO = 42

export const corDoLivro = ({ id, bairro }: Pick<Livro, 'id' | 'bairro'>): string =>
  CORES[bairro][Math.floor(sorteio(`${id}cor`) * 3)] ?? CORES[bairro][0]

const LETRA = 0.56
const MENOR = 9.5

function dividir(titulo: string): string[] {
  const meio = titulo.length / 2
  const espacos = [...titulo.matchAll(/ /g)].map(({ index }) => index)
  const corte = espacos.sort((a, b) => Math.abs(a - meio) - Math.abs(b - meio))[0]
  return corte === undefined ? [titulo] : [titulo.slice(0, corte), titulo.slice(corte + 1)]
}

/** Reduz a letra até caber, quebra em duas linhas se render mais e só então corta. */
export function ajustarTitulo(titulo: string, espaco: number, largura: number) {
  const caber = (linhas: string[], maximo: number) =>
    Math.min(maximo, espaco / (Math.max(...linhas.map(({ length }) => length)) * LETRA))
  const duas = dividir(titulo)
  const emUma = caber([titulo], largura * 0.42)
  const emDuas = duas.length > 1 ? caber(duas, largura * 0.3) : 0
  const linhas = emDuas > emUma ? duas : [titulo]
  const tamanho = Math.max(MENOR, emUma, emDuas)
  const cabem = Math.floor(espaco / (tamanho * LETRA) + 0.01)
  return {
    tamanho,
    linhas: linhas.map((linha) =>
      linha.length > cabem ? `${linha.slice(0, cabem - 1).trimEnd()}…` : linha,
    ),
  }
}

/** Gradientes usados pelos prédios. Cada SVG que desenha um precisa deles. */
export function Tintas() {
  return (
    <defs>
      <linearGradient id="relevo">
        <stop offset="0" stopColor="#000" stopOpacity=".32" />
        <stop offset=".09" stopColor="#fff" stopOpacity=".26" />
        <stop offset=".3" stopColor="#fff" stopOpacity=".05" />
        <stop offset=".75" stopColor="#12052e" stopOpacity=".1" />
        <stop offset="1" stopColor="#12052e" stopOpacity=".42" />
      </linearGradient>
      <linearGradient id="folhas">
        <stop offset="0" stopColor="#8d6f78" />
        <stop offset=".35" stopColor="#ecd7b4" />
        <stop offset="1" stopColor="#b8977f" />
      </linearGradient>
      <linearGradient id="vela" x2="0" y2="1">
        <stop offset="0" stopColor="#fff6cf" />
        <stop offset="1" stopColor="#ffa72e" />
      </linearGradient>
      <radialGradient id="clarao">
        <stop offset="0" stopColor="#ffb84a" stopOpacity=".6" />
        <stop offset="1" stopColor="#ff8a1f" stopOpacity="0" />
      </radialGradient>
    </defs>
  )
}

function Janela({ x, y, l, a, acesa }: Record<'x' | 'y' | 'l' | 'a', number> & { acesa: boolean }) {
  const arco = `M${n(-l / 2)} 0V${n(-a + l / 2)}a${n(l / 2)} ${n(l / 2)} 0 0 1 ${n(l)} 0V0Z`
  return (
    <g transform={`translate(${n(x)} ${n(y)})`} className={acesa ? 'janela acesa' : 'janela'}>
      <circle className="halo" cy={-a / 2} r={a * 1.15} fill="url(#clarao)" />
      <path className="moldura" d={arco} />
      <path className="vidro" d={arco} fill="url(#vela)" />
      <path className="caixilho" d={`M0 0V${n(-a)}M${n(-l / 2)} ${n(-a * 0.48)}H${n(l / 2)}`} />
      <path className="peitoril" d={`M${n(-l / 2 - 2)} 1H${n(l / 2 + 2)}`} />
    </g>
  )
}

function Telhado({ bairro, l, cor }: { bairro: Bairro; l: number; cor: string }) {
  const t = l + MIOLO
  switch (bairro) {
    case 'candeeiro': {
      const h = l * 0.52
      return (
        <>
          <path
            fill="#5a2a3f"
            d={`M${n(l * 0.68)} ${n(-h - 5)}h9V-6h-9ZM${n(l * 0.68 - 1.5)} ${n(-h - 8)}h12v3.5h-12Z`}
          />
          <g className="fumaca" transform={`translate(${n(l * 0.68 + 4)} ${n(-h - 12)})`}>
            <circle r="3" />
            <circle r="4" cx="3" cy="-8" />
            <circle r="5" cx="1" cy="-18" />
          </g>
          <path
            fill="#6b2b3f"
            d={`M${n(l / 2)} ${n(-h)}L${n(l / 2 + MIOLO)} ${n(-h + 2)}L${n(t + 4)} 1H${n(l)}Z`}
          />
          <path fill="#8d3444" d={`M-4 1L${n(l / 2)} ${n(-h)}L${n(l + 4)} 1Z`} />
          <path
            className="telhas"
            d={`M${n(l * 0.35)} ${n(-h * 0.66)}H${n(l * 0.65)}M${n(l * 0.17)} ${n(-h * 0.34)}H${n(l * 0.83)}`}
          />
          <circle cx={l / 2} cy={-h * 0.36} r="3.6" fill="url(#vela)" />
        </>
      )
    }
    case 'minuano': {
      const h = l * 0.95
      return (
        <>
          <path fill="#2b2a66" d={`M${n(l / 2)} ${n(-h)}L${n(t + 3)} 1H${n(l * 0.6)}Z`} />
          <path
            fill="#3d4391"
            d={`M-3 1Q${n(l * 0.36)} ${n(-h * 0.42)} ${n(l / 2)} ${n(-h)}Q${n(l * 0.64)} ${n(-h * 0.42)} ${n(l + 3)} 1Z`}
          />
          <path
            className="telhas"
            d={`M${n(l * 0.27)} ${n(-h * 0.3)}H${n(l * 0.73)}M${n(l * 0.38)} ${n(-h * 0.56)}H${n(l * 0.62)}`}
          />
          <path stroke="#f2cf83" strokeWidth="1.2" d={`M${n(l / 2)} ${n(-h)}v-14`} />
          <path className="flamula" fill="#ff6a21" d={`M${n(l / 2)} ${n(-h - 14)}l14 3.5l-14 4Z`} />
        </>
      )
    }
    case 'querencia': {
      const h = l * 0.5
      return (
        <>
          <path fill="#6d3f34" d={`M2 1C2 ${n(-h * 1.25)} ${n(t)} ${n(-h * 1.25)} ${n(t)} 1Z`} />
          <path fill="#94604a" d={`M0 1C0 ${n(-h * 1.3)} ${n(l)} ${n(-h * 1.3)} ${n(l)} 1Z`} />
          <path
            className="telhas"
            d={`M${n(l / 2)} 0V${n(-h)}M${n(l * 0.26)} 0Q${n(l * 0.28)} ${n(-h * 0.7)} ${n(l / 2)} ${n(-h)}Q${n(l * 0.72)} ${n(-h * 0.7)} ${n(l * 0.74)} 0`}
          />
          <path
            fill="#94604a"
            d={`M${n(l / 2 - 5)} ${n(-h + 2)}v-10h10v10ZM${n(l / 2 - 7)} ${n(-h - 8)}L${n(l / 2)} ${n(-h - 16)}l7 8Z`}
          />
          <rect x={l / 2 - 2} y={-h - 6} width="4" height="6" fill="url(#vela)" />
          <path fill="#e7bd7a" d={`M-3 2v-5H${n(t + 2)}v5Z`} />
        </>
      )
    }
    case 'oficina': {
      const v = l / 2
      const serra = (x: number) => `M${n(x)} 1V-17L${n(x + v)} 1Z`
      return (
        <>
          <path fill="#1f4f4a" d={`M${n(l)} 1L${n(v)} -17H${n(v + MIOLO)}L${n(t)} 1Z`} />
          {[0, v].map((x) => (
            <g key={x}>
              <path d={serra(x)} fill="url(#vela)" />
              <path
                className="telhas escura"
                d={`M${n(x + v * 0.33)} 1V-11M${n(x + v * 0.66)} 1V-5`}
              />
              <path
                d={serra(x)}
                fill="none"
                stroke="#245c50"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            </g>
          ))}
          <path fill={cor} d={`M-2 3v-4H${n(t + 1)}v4Z`} />
        </>
      )
    }
  }
}

function Andaime({ l, a, erguido }: { l: number; a: number; erguido: number }) {
  const t = l + MIOLO
  const nivel = 24
  const pisos = Array.from({ length: Math.ceil((a - erguido) / nivel) }, (_, i) =>
    Math.min(a, erguido + (i + 1) * nivel),
  )
  return (
    <g className="andaime">
      <path
        d={`M-4 0V${n(-a - 6)}M${n(t + 3)} 0V${n(-a - 6)}M${n(t / 2)} ${n(-erguido)}V${n(-a - 6)}`}
      />
      {pisos.map((piso, i) => {
        const base = erguido + i * nivel
        return (
          <g key={i}>
            <path
              className="tirante"
              d={`M-4 ${n(-base)}L${n(t / 2)} ${n(-piso)}L${n(t + 3)} ${n(-base)}`}
            />
            <path className="tabua" d={`M-8 ${n(-piso)}H${n(t + 7)}`} />
          </g>
        )
      })}
    </g>
  )
}

export interface PredioProps {
  livro: Livro
  largura: number
  altura: number
  progresso: number
  acesas: number
  roida?: boolean
  festa?: boolean
}

export function Predio(props: PredioProps) {
  const { livro, largura: l, altura: a, progresso, acesas, roida = false, festa = false } = props
  const { id, bairro, titulo } = livro
  const cor = corDoLivro(livro)
  const pronto = progresso >= 1
  const erguido = pronto ? a : Math.max(6, a * progresso)
  const { linhas, tamanho } = ajustarTitulo(titulo, a - PORTA - SOTAO - 22, l)
  const acesa = (nome: string) => sorteio(id + nome) < acesas
  const lugar = l + 4
  const chave = `predio-${id}`
  const letreiro = (
    <text className="titulo-lombada" fontSize={tamanho}>
      {linhas.map((linha, i) => {
        const x = l / 2 + tamanho * (0.34 + (i - (linhas.length - 1) / 2) * 1.12)
        return (
          <tspan key={i} x={PORTA + 13} y={n(x)}>
            {linha}
          </tspan>
        )
      })}
    </text>
  )
  const parede = `M0 0V${n(-a)}H${n(l)}V0Z`

  return (
    <g>
      <clipPath id={`${chave}-obra`}>
        <rect
          className="nivel"
          x={-20}
          y={0}
          width={l + 60}
          height={a + 80}
          style={{ transform: `translateY(${n(-erguido)}px)` }}
        />
      </clipPath>
      <mask
        id={chave}
        maskUnits="userSpaceOnUse"
        x={-20}
        y={-a - 90}
        width={l + 60}
        height={a + 90}
      >
        <path fill="#fff" d={`M-20 0V${n(-a - 90)}H${n(l + 40)}V0Z`} />
        {roida && (
          <path
            d={`M${n(l + MIOLO + 4)} ${n(-a * 0.97)}c-16 0-22 5-15 11c-11 1-12 11-3 13c-7 7 1 15 9 11c1 7 7 8 10 5ZM-4 ${n(-a * 0.5)}c10-2 14 6 7 10c7 4 3 13-7 11Z`}
          />
        )}
      </mask>

      {!pronto && (
        <>
          <Andaime l={l} a={a} erguido={erguido} />
          <g className="rascunho">{letreiro}</g>
        </>
      )}
      <g mask={`url(#${chave})`}>
        <g clipPath={`url(#${chave}-obra)`}>
          <path fill={cor} d={`M${n(l + MIOLO - 3)} 0V${n(-a)}h3V0Z`} />
          <path fill="#12052e" opacity=".45" d={`M${n(l + MIOLO - 3)} 0V${n(-a)}h3V0Z`} />
          <path fill="url(#folhas)" d={`M${n(l)} 0V${n(-a + 5)}h${n(MIOLO - 3)}V0Z`} />
          <path className="folhas" d={`M${n(l + 2.5)} 0V${n(-a + 5)}m2.5 0V0m2.5 0V${n(-a + 5)}`} />
          <path fill={cor} d={parede} />
          <path fill="url(#relevo)" d={parede} />

          {[-a + SOTAO + 1, -a + SOTAO + 7, -PORTA - 5].map((y) => (
            <g key={y}>
              <path fill="#12052e" opacity=".3" d={`M0 ${n(y + 3)}h${n(l)}v2H0Z`} />
              <path fill="#f6cf80" d={`M0 ${n(y)}h${n(l)}v${y < -PORTA - 5 ? '1.6' : '3'}H0Z`} />
            </g>
          ))}
          {letreiro}

          {l > 50 ? (
            [0.22, 0.5, 0.78].map((lado) => (
              <Janela
                key={lado}
                x={l * lado}
                y={-a + SOTAO - 10}
                l={9}
                a={lado === 0.5 ? 23 : 18}
                acesa={acesa(String(lado))}
              />
            ))
          ) : (
            <Janela x={l / 2} y={-a + SOTAO - 9} l={15} a={25} acesa={acesa('sotao')} />
          )}

          <path fill="#2a1238" d={`M${n(l / 2 - 9.5)} 0V-19a9.5 9.5 0 0 1 19 0V0Z`} />
          <path fill="#7b4030" d={`M${n(l / 2 - 7)} 0V-19a7 7 0 0 1 14 0V0Z`} />
          <path className="caixilho" d={`M${n(l / 2)} 0V-25`} />
          <circle cx={l / 2 + 2.6} cy={-11} r="1.1" fill="#f6cf80" />
          <path fill="#cbb6c4" d={`M${n(l / 2 - 13)} 0v-3h26V0Z`} />
          <g className={acesa('porta') ? 'janela acesa' : 'janela'}>
            <circle className="halo" cx={l / 2} cy={-31} r="17" fill="url(#clarao)" />
            <circle className="vidro" cx={l / 2} cy={-31} r="2.4" fill="url(#vela)" />
          </g>
        </g>
        {pronto && (
          <g transform={`translate(0 ${n(-a)})`}>
            <Telhado bairro={bairro} l={l} cor={cor} />
          </g>
        )}
      </g>

      {!pronto && (
        <g className="pavio nivel" style={{ transform: `translateY(${n(-erguido)}px)` }}>
          <circle cx={lugar} cy={-9} r="24" fill="url(#clarao)" />
          <path
            fill="none"
            stroke="#f6cf80"
            strokeWidth="1.4"
            d={`M${n(lugar - 4)} -13a4 5 0 0 1 8 0`}
          />
          <rect x={lugar - 4.5} y={-13} width="9" height="11" rx="2.5" fill="url(#vela)" />
          <path fill="#f6cf80" d={`M${n(lugar - 6)} 0v-2.5h12V0ZM${n(lugar - 5.5)} -12v-2h11v2Z`} />
        </g>
      )}
      {festa && (
        <g className="festa" transform={`translate(${n(l / 2)} ${n(-erguido)})`}>
          {Array.from({ length: 14 }, (_, i) => (
            <circle
              key={i}
              r={1.4 + 1.8 * sorteio(`r${String(i)}`)}
              style={
                {
                  '--x': `${n((sorteio(`x${String(i)}`) - 0.5) * 110)}px`,
                  '--y': `${n(-40 - 90 * sorteio(`y${String(i)}`))}px`,
                  animationDelay: `${String(i * 25)}ms`,
                } as CSSProperties
              }
            />
          ))}
        </g>
      )}
    </g>
  )
}
