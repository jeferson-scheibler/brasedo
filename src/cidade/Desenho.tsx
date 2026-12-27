import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { BAIRROS, emLeitura, type Estante } from '../estante/estante'
import { META_SEMANAL } from '../ritmo/ritmoSemanal'
import { Camada, Coruja, Estrelas, Gato, Morda, Poste } from './Cenario'
import { ALTURA, CHAO, planejar } from './planta'
import { Predio, Tintas } from './Predio'
import { Rasgo } from './Rasgo'

const n = (valor: number) => valor.toFixed(1)
const CAIS = 28
const AGUA = CHAO + CAIS

export interface Previa {
  livroId: string
  pagina: number
}

interface DesenhoProps {
  estante: Estante
  diasLidos: number
  roida: boolean
  previa: Previa | null
  festa: string | null
}

export function Desenho({ estante, diasLidos, roida, previa, festa }: DesenhoProps) {
  const cena = useRef<HTMLDivElement>(null)
  const rua = useRef<HTMLDivElement>(null)
  const [tela, setTela] = useState({ largura: 375, altura: ALTURA })
  const escala = Math.min(1.75, tela.altura / ALTURA)
  const planta = useMemo(
    () => planejar(estante, tela.largura / escala),
    [estante, tela.largura, escala],
  )
  const obras = planta.quadras.flatMap((quadra) => quadra.obras)
  const prontas = obras.filter(({ progresso }) => progresso >= 1).length

  const fogo = Math.min(1, diasLidos / META_SEMANAL)
  // Brasa não apaga: sempre sobra alguma janela acesa.
  const acesas = 0.25 + 0.75 * fogo

  const foco = previa?.livroId ?? emLeitura(estante)[0]?.id
  const alvo = obras.find(({ livro }) => livro.id === foco) ?? obras.at(-1)
  const centro = alvo ? (alvo.x + alvo.largura / 2) * escala : 0

  useEffect(() => {
    const medir = () => {
      const { clientWidth, clientHeight } = cena.current ?? {}
      if (clientWidth && clientHeight) setTela({ largura: clientWidth, altura: clientHeight })
    }
    medir()
    window.addEventListener('resize', medir)
    return () => {
      window.removeEventListener('resize', medir)
    }
  }, [])

  useEffect(() => {
    if (rua.current) rua.current.scrollLeft = centro - tela.largura / 2
  }, [centro, tela.largura])

  return (
    <div className="cena esboco" ref={cena} style={{ '--escala': escala } as CSSProperties}>
      {[0, 1, 2, 3, 4].map((nivel) => (
        <div
          key={nivel}
          className={`ceu ceu-${String(nivel)}`}
          style={{ opacity: nivel <= Math.min(META_SEMANAL, diasLidos) ? 1 : 0 }}
        />
      ))}
      <Estrelas />
      <div className="lua" />
      <Camada nome="longe" base={96} variacao={110} acesas={acesas} />
      <div className="nevoa" />
      <Camada nome="meio" base={48} variacao={86} acesas={acesas} />
      {roida ? <Morda /> : <Coruja />}

      <div
        className="rua"
        ref={rua}
        onScroll={(e) => {
          cena.current?.style.setProperty('--rolagem', String(e.currentTarget.scrollLeft))
        }}
      >
        <svg
          width={planta.largura * escala}
          height={ALTURA * escala}
          viewBox={`0 0 ${n(planta.largura)} ${String(ALTURA)}`}
          role="img"
          aria-label={`Tua cidade: ${String(prontas)} construções prontas e ${String(obras.length - prontas)} em obra.`}
        >
          <Tintas />
          <defs>
            <linearGradient id="rio" x2="0" y2="1">
              <stop offset="0" className="rio-topo" />
              <stop offset="1" className="rio-fundo" />
            </linearGradient>
            <linearGradient id="sumir" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity=".62" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <mask
              id="reflexo"
              maskUnits="userSpaceOnUse"
              x="0"
              y={AGUA}
              width={planta.largura}
              height={ALTURA - AGUA}
            >
              <rect y={AGUA} width={planta.largura} height={ALTURA - AGUA} fill="url(#sumir)" />
            </mask>
          </defs>

          <g id="frente">
            {planta.quadras.map(({ bairro, x, largura, obras: predios }, i) => (
              <g key={bairro}>
                <Poste x={x - 24} />
                {i === 3 && <Poste x={x + largura + 20} />}
                {predios.length === 0 && (
                  <g
                    className="terreno"
                    transform={`translate(${n(x + largura / 2)} ${String(CHAO)})`}
                  >
                    <path d="M-30 0v-7h13V0ZM-15 0v-7h13V0ZM0 0v-7h13V0ZM15 0v-7h13V0ZM-23 -8v-7h13v7ZM-8 -8v-7h13v7Z" />
                    <path className="placa-obra" d="M10 -8v-32h2.500v32ZM-7 -54h37v17H-7Z" />
                    <path d="M-1 -48.500h25M-1 -43h16" className="riscos" />
                  </g>
                )}
                {predios.map(({ livro, x: posicao, largura: l, altura, progresso }) => (
                  <g key={livro.id} transform={`translate(${n(posicao)} ${String(CHAO)})`}>
                    <title>{`${livro.titulo}: ${String(Math.floor(progresso * 100))}%`}</title>
                    <Predio
                      livro={livro}
                      largura={l}
                      altura={altura}
                      progresso={
                        previa?.livroId === livro.id
                          ? Math.min(1, Math.max(progresso, previa.pagina / livro.paginas))
                          : progresso
                      }
                      acesas={acesas}
                      roida={roida}
                      festa={festa === livro.id}
                    />
                  </g>
                ))}
              </g>
            ))}
            <Gato x={(planta.quadras[1]?.x ?? 0) - 40} />
          </g>

          <rect y={AGUA} width={planta.largura} height={ALTURA - AGUA + 2} fill="url(#rio)" />
          <g mask="url(#reflexo)">
            <use href="#frente" transform={`translate(0 ${String(2 * AGUA - CAIS)}) scale(1 -1)`} />
          </g>
          <path
            className="ondas"
            d={Array.from(
              { length: Math.ceil(planta.largura / 46) * 5 },
              (_, i) =>
                `M${String((i * 97) % Math.ceil(planta.largura))} ${String(AGUA + 7 + (i % 5) * 11)}h${String(14 + ((i * 13) % 30))}`,
            ).join('')}
          />
          <rect className="cais" y={CHAO} width={planta.largura} height={CAIS} />
          <rect className="cais-borda" y={CHAO} width={planta.largura} height="5" />
          <path
            className="pedras"
            d={`M0 ${String(CHAO + 16)}H${n(planta.largura)}${Array.from({ length: Math.ceil(planta.largura / 26) }, (_, i) => `M${String(i * 26)} ${String(CHAO + 5)}v11m13 0v12`).join('')}`}
          />
          {planta.quadras.map(({ bairro, x, largura }) => (
            <g key={bairro} transform={`translate(${n(x + largura / 2)} ${String(CHAO + 16)})`}>
              <rect className="azulejo" x="-39" y="-8.500" width="78" height="18" rx="3" />
              <text className="placa" y="4.500" textAnchor="middle">
                {BAIRROS[bairro].nome}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <Rasgo />
    </div>
  )
}
