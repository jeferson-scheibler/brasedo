import { useEffect, useMemo, useRef, useState } from 'react'
import { BAIRROS, emLeitura, type Estante } from '../estante/estante'
import { META_SEMANAL } from '../ritmo/ritmoSemanal'
import { fachada, Lombada } from './Lombada'
import { LUZ } from './marca'
import { ALTURA, alturaDoChao, planejar, sorteio } from './planta'

const n = (valor: number) => valor.toFixed(1)

function contornoDoChao(largura: number): string {
  const passos = Math.ceil(largura / 12)
  const pontos = Array.from({ length: passos + 1 }, (_, i) => {
    const x = Math.min(largura, i * 12)
    return `L${n(x)} ${n(alturaDoChao(x))}`
  })
  return `M0 ${String(ALTURA)}${pontos.join('')}L${n(largura)} ${String(ALTURA)}Z`
}

function Horizonte({ largura }: { largura: number }) {
  const base = ALTURA - 24
  const predios = Array.from({ length: Math.ceil(largura / 30) }, (_, i) => {
    const altura = 128 + 96 * sorteio(`longe${String(i)}`)
    return `M${String(i * 30)} ${String(base)}V${n(ALTURA - altura)}h${n(18 + 12 * sorteio(`fim${String(i)}`))}V${String(base)}Z`
  })
  return <path className="horizonte" d={predios.join('')} />
}

interface CidadeProps {
  estante: Estante
  diasLidos: number
  roida: boolean
}

export function Cidade({ estante, diasLidos, roida }: CidadeProps) {
  const rua = useRef<HTMLDivElement>(null)
  const [tela, setTela] = useState(() => window.innerWidth)
  const planta = useMemo(() => planejar(estante, tela), [estante, tela])
  const obras = planta.quadras.flatMap((quadra) => quadra.obras)
  const prontas = obras.filter(({ progresso }) => progresso >= 1).length

  const fogo = Math.min(1, diasLidos / META_SEMANAL)
  // Brasa não apaga: sempre sobra alguma janela acesa.
  const acesas = 0.15 + 0.85 * fogo

  const emObra = emLeitura(estante)[0]?.id
  const alvo = obras.find(({ livro }) => livro.id === emObra) ?? obras.at(-1)
  const centro = alvo ? alvo.x + alvo.largura / 2 : 0

  useEffect(() => {
    const medir = () => {
      setTela(document.documentElement.clientWidth || window.innerWidth)
    }
    medir()
    window.addEventListener('resize', medir)
    return () => {
      window.removeEventListener('resize', medir)
    }
  }, [])

  useEffect(() => {
    if (rua.current) rua.current.scrollLeft = centro - tela / 2
  }, [centro, tela])

  return (
    <div className="cidade">
      <svg className="lua" viewBox="56 120 126 74" aria-hidden="true">
        <path className="lua-apagada" d={LUZ} />
        <path className="lua-acesa" d={LUZ} style={{ opacity: fogo }} />
      </svg>
      <div className="rua" ref={rua}>
        <svg
          width={planta.largura}
          height={ALTURA}
          role="img"
          aria-label={`Tua cidade: ${String(prontas)} construções prontas e ${String(obras.length - prontas)} em obra.`}
        >
          <Horizonte largura={planta.largura} />
          {planta.quadras.map(({ bairro, x, largura, obras: lombadas }) => (
            <g key={bairro}>
              {lombadas.length === 0 && (
                <path
                  className="terreno"
                  transform={`translate(${n(x + largura / 2 - 21)} ${n(alturaDoChao(x + largura / 2))})`}
                  d={fachada(bairro, 42, 118)}
                />
              )}
              {lombadas.map((obra) => (
                <Lombada key={obra.livro.id} obra={obra} acesas={acesas} roida={roida} />
              ))}
            </g>
          ))}
          <path className="chao" d={contornoDoChao(planta.largura)} />
          {planta.quadras.map(({ bairro, x, largura }) => (
            <text
              key={bairro}
              className="placa"
              x={x + largura / 2}
              y={alturaDoChao(x + largura / 2) + 25}
              textAnchor="middle"
            >
              {BAIRROS[bairro].nome}
            </text>
          ))}
        </svg>
      </div>
    </div>
  )
}
