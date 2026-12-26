import { BAIRROS, LISTA_BAIRROS, type Bairro } from '../estante/estante'
import { META_SEMANAL } from '../ritmo/ritmoSemanal'
import { LUZ } from './marca'
import { ALTURA, alturaDoMorro, LARGURA, sorteio, type Construcao } from './planta'

const n = (valor: number) => valor.toFixed(1)

function silhueta(bairro: Bairro, l: number, a: number): string {
  const p = (x: number, y: number) => `${n(l * x)} ${n(-a * y)}`
  const pe = `L${n(l)} 14L0 14Z`
  switch (bairro) {
    case 'candeeiro':
      return `M0 14L${p(0, 0.62)}L${p(0.5, 1)}L${p(0.68, 0.86)}L${p(0.68, 1.02)}L${p(0.82, 1.02)}L${p(0.82, 0.76)}L${p(1, 0.62)}${pe}`
    case 'minuano':
      return `M0 14L${p(0, 0.5)}L${p(0.3, 0.5)}L${p(0.3, 0.84)}L${p(0.52, 1.24)}L${p(0.74, 0.84)}L${p(0.74, 0.36)}L${p(1, 0.36)}${pe}`
    case 'querencia':
      return `M0 14L${p(0, 0.56)}L${p(0.14, 0.56)}C${p(0.14, 0.92)} ${p(0.36, 0.96)} ${p(0.47, 0.97)}L${p(0.47, 1.12)}L${p(0.53, 1.12)}L${p(0.53, 0.97)}C${p(0.64, 0.96)} ${p(0.86, 0.92)} ${p(0.86, 0.56)}L${p(1, 0.56)}${pe}`
    case 'oficina':
      return `M0 14L${p(0, 0.92)}L${p(0.33, 0.66)}L${p(0.33, 0.92)}L${p(0.66, 0.66)}L${p(0.66, 0.92)}L${p(1, 0.66)}${pe}`
  }
}

const JANELAS: Record<Bairro, { colunas: number[]; teto: number }> = {
  candeeiro: { colunas: [0.24, 0.5, 0.76], teto: 0.58 },
  minuano: { colunas: [0.42, 0.62], teto: 0.8 },
  querencia: { colunas: [0.2, 0.4, 0.6, 0.8], teto: 0.5 },
  oficina: { colunas: [0.2, 0.5, 0.8], teto: 0.6 },
}

interface ObraProps {
  obra: Construcao
  acesas: number
  roida: boolean
}

function Obra({ obra, acesas, roida }: ObraProps) {
  const { livro, largura: l, altura: a, progresso } = obra
  const forma = silhueta(livro.bairro, l, a)
  const topo = a * 1.3
  const erguido = 14 + topo * progresso
  const { colunas, teto } = JANELAS[livro.bairro]
  const linhas = Math.max(1, Math.floor((a * teto - 3) / 10))
  const janelas = Array.from({ length: linhas }, (_, linha) => 5 + linha * 10).flatMap((y) =>
    colunas.map((x) => ({ x: l * x, y, chave: `${livro.id}:${String(x)}:${String(y)}` })),
  )
  const id = `obra-${livro.id}`

  return (
    <g transform={`translate(${n(obra.x)} ${n(obra.y)})`}>
      <title>{`${livro.titulo}: ${String(Math.floor(progresso * 100))}%`}</title>
      <mask id={id} maskUnits="userSpaceOnUse" x={-4} y={-topo} width={l + 8} height={topo + 14}>
        <rect x={-4} y={14 - erguido} width={l + 8} height={erguido} fill="#fff" />
        {roida && (
          <g fill="#000">
            <circle cx={l} cy={-a * 0.62} r={l * 0.17} />
            <circle cx={l * 0.8} cy={-a * 0.78} r={l * 0.15} />
            <circle cx={l * 1.02} cy={-a * 0.36} r={l * 0.13} />
          </g>
        )}
      </mask>
      {progresso < 1 && <path className="andaime" d={forma} />}
      <g mask={`url(#${id})`}>
        <path className={`casa casa-${livro.bairro}`} d={forma} />
        {janelas.map(({ x, y, chave }) => (
          <rect
            key={chave}
            className={sorteio(chave) < acesas ? 'janela acesa' : 'janela'}
            x={x - 1.7}
            y={-y - 5}
            width={3.4}
            height={5}
          />
        ))}
      </g>
    </g>
  )
}

function Morro({ bairro }: { bairro: Bairro }) {
  const pontos = Array.from({ length: 41 }, (_, i) => {
    const x = (i / 40) * LARGURA
    return `L${n(x)} ${n(alturaDoMorro(bairro, x))}`
  }).join('')
  return (
    <path
      className={`morro morro-${bairro}`}
      d={`M0 ${String(ALTURA)}${pontos}L${String(LARGURA)} ${String(ALTURA)}Z`}
    />
  )
}

interface CidadeProps {
  obras: Construcao[]
  diasLidos: number
  roida: boolean
}

export function Cidade({ obras, diasLidos, roida }: CidadeProps) {
  const fogo = Math.min(1, diasLidos / META_SEMANAL)
  // Brasa não apaga: sempre sobra alguma janela acesa.
  const acesas = 0.12 + 0.78 * fogo
  const prontas = obras.filter(({ progresso }) => progresso >= 1).length

  return (
    <svg
      className="cidade"
      viewBox={`0 0 ${String(LARGURA)} ${String(ALTURA)}`}
      role="img"
      aria-label={`Tua cidade: ${String(prontas)} construções prontas e ${String(obras.length - prontas)} em obra.`}
    >
      <g transform="translate(-22 -262) scale(2.3)">
        <path className="luz-apagada" d={LUZ} />
        <path className="luz" d={LUZ} style={{ opacity: fogo }} />
      </g>
      {LISTA_BAIRROS.map((bairro) => (
        <g key={bairro}>
          <Morro bairro={bairro} />
          {obras
            .filter(({ livro }) => livro.bairro === bairro)
            .map((obra) => (
              <Obra key={obra.livro.id} obra={obra} acesas={acesas} roida={roida} />
            ))}
          <text className="placa" x={20} y={alturaDoMorro(bairro, 20) + 22}>
            {BAIRROS[bairro].nome}
          </text>
        </g>
      ))}
    </svg>
  )
}
