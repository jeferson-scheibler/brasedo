import { useEffect, useMemo, useRef, useState } from 'react'
import { emLeitura, paginaAtual, type Estante } from '../estante/estante'
import { META_SEMANAL } from '../ritmo/ritmoSemanal'
import { Desenho, type Previa } from './Desenho'
import type { Palco } from './maquete/palco'
import { planejar, sorteio } from './planta'

export type { Previa } from './Desenho'

export interface CidadeProps {
  estante: Estante
  diasLidos: number
  roida: boolean
  previa: Previa | null
  festa: string | null
}

const temWebGL = () => {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null
  } catch {
    return false
  }
}

const TOQUE = 6

const borda = (nota: string, folga: number) =>
  Array.from({ length: 141 }, (_, i) => {
    const fibra = sorteio(`${nota}${String(i)}`) * 2.4 + 2 * Math.sin(i * 0.31) * Math.sin(i * 0.11)
    return `L${(i * 10).toFixed(0)} ${(folga + fibra).toFixed(1)}`
  }).join('')
const FIBRA = `M0 16${borda('fibra', 5)}V16Z`
const CAPA = `M0 16${borda('capa', 9)}V16Z`

/** Beira rasgada da folha, sobre a capa do caderno. */
const Rasgo = ({ lado }: { lado: string }) => (
  <svg className={`rasgo ${lado}`} viewBox="0 0 1400 16" preserveAspectRatio="none" aria-hidden>
    <path className="fibra" d={FIBRA} />
    <path className="couro" d={CAPA} />
  </svg>
)

/** Maquete em 3D; onde ela não roda, o desenho assume. */
export function Cidade(props: CidadeProps) {
  const { estante, diasLidos, roida, previa, festa } = props
  const [modo, setModo] = useState<'abrindo' | 'maquete' | 'desenho'>(() =>
    temWebGL() ? 'abrindo' : 'desenho',
  )
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const tela = useRef<HTMLCanvasElement>(null)
  const etiqueta = useRef<HTMLParagraphElement>(null)
  const palco = useRef<Palco | null>(null)
  const gesto = useRef({ x: 0, andou: 0, ativo: false })

  const planta = useMemo(() => planejar(estante, 0), [estante])
  const fogo = Math.min(META_SEMANAL, diasLidos)
  const estado = useMemo(
    () => ({
      planta,
      fogo,
      // Brasa não apaga: sempre sobra alguma janela acesa.
      acesas: 0.25 + (0.75 * fogo) / META_SEMANAL,
      roida,
      previa,
      // Quem acabou de ler fica em cena até a festa terminar.
      foco: previa?.livroId ?? festa ?? emLeitura(estante)[0]?.id,
    }),
    [planta, fogo, roida, previa, festa, estante],
  )
  const recente = useRef(estado)

  useEffect(() => {
    recente.current = estado
    palco.current?.atualizar(estado)
  }, [estado])

  useEffect(() => {
    if (festa) palco.current?.celebrar(festa)
  }, [festa])

  useEffect(() => {
    const canvas = tela.current
    if (!canvas) return
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches
    let vivo = true
    let laco = 0
    let antes = 0

    const medir = () => {
      const { clientWidth, clientHeight } = canvas
      palco.current?.redimensionar(clientWidth, clientHeight, devicePixelRatio)
    }
    const desistir = () => {
      setModo('desenho')
    }
    const desenhar = (agora: number) => {
      laco = requestAnimationFrame(desenhar)
      const atual = palco.current
      if (!atual || canvas.clientWidth === 0) return
      atual.quadro(Math.min(0.05, (agora - antes) / 1000))
      antes = agora
      const lugar = atual.escolhido ? atual.lugarNaTela(atual.escolhido) : null
      const nota = etiqueta.current
      if (nota) nota.hidden = !lugar
      if (nota && lugar) {
        const meia = nota.offsetWidth / 2 + 8
        const x = Math.min(canvas.clientWidth - meia, Math.max(meia, lugar.x * canvas.clientWidth))
        const y = Math.max(76 + nota.offsetHeight, lugar.y * canvas.clientHeight)
        nota.style.transform = `translate(${String(x)}px, ${String(y)}px) translate(-50%, -100%)`
      }
    }

    const tamanho = new ResizeObserver(medir)
    canvas.addEventListener('webglcontextlost', desistir)
    import('./maquete')
      .then(({ abrirPalco }) => abrirPalco(canvas, parado))
      .then((aberto) => {
        if (!vivo) {
          aberto.descartar()
          return
        }
        palco.current = aberto
        medir()
        aberto.atualizar(recente.current)
        tamanho.observe(canvas)
        laco = requestAnimationFrame(desenhar)
        setModo('maquete')
      })
      .catch(desistir)

    return () => {
      vivo = false
      cancelAnimationFrame(laco)
      tamanho.disconnect()
      canvas.removeEventListener('webglcontextlost', desistir)
      palco.current?.descartar()
      palco.current = null
    }
  }, [])

  if (modo === 'desenho') return <Desenho {...props} />

  const livro = estante.livros.find(({ id }) => id === escolhido)
  const obras = planta.quadras.flatMap((quadra) => quadra.obras)
  const prontas = obras.filter(({ progresso }) => progresso >= 1).length

  return (
    <div className={`cena ceu-${String(fogo)} ${modo}`}>
      <canvas
        ref={tela}
        className="maquete-tela"
        role="img"
        tabIndex={0}
        aria-label={`Tua cidade: ${String(prontas)} construções prontas e ${String(obras.length - prontas)} em obra. Usa as setas para andar pela rua.`}
        onKeyDown={({ key }) => {
          if (key === 'ArrowLeft') palco.current?.arrastar(1, 6)
          if (key === 'ArrowRight') palco.current?.arrastar(-1, 6)
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          gesto.current = { x: e.clientX, andou: 0, ativo: true }
        }}
        onPointerMove={(e) => {
          const { left, top, width, height } = e.currentTarget.getBoundingClientRect()
          const atual = gesto.current
          if (atual.ativo) {
            const passo = e.clientX - atual.x
            atual.x = e.clientX
            atual.andou += Math.abs(passo)
            if (atual.andou > TOQUE) palco.current?.arrastar(passo, width)
          } else if (e.pointerType === 'mouse') {
            palco.current?.inclinar(
              ((e.clientX - left) / width) * 2 - 1,
              ((e.clientY - top) / height) * 2 - 1,
            )
          }
        }}
        onPointerLeave={() => {
          palco.current?.inclinar(0, 0)
        }}
        onPointerCancel={() => {
          gesto.current.ativo = false
        }}
        onPointerUp={(e) => {
          const { left, top, width, height } = e.currentTarget.getBoundingClientRect()
          gesto.current.ativo = false
          if (gesto.current.andou > TOQUE) return
          const x = ((e.clientX - left) / width) * 2 - 1
          const y = 1 - ((e.clientY - top) / height) * 2
          setEscolhido(palco.current?.tocar(x, y) ?? null)
        }}
      />
      <Rasgo lado="baixo" />
      <Rasgo lado="direita" />
      {livro && (
        <p className="etiqueta" ref={etiqueta}>
          <strong>{livro.titulo}</strong>
          <span>
            {paginaAtual(estante, livro.id)} de {livro.paginas} páginas
          </span>
        </p>
      )}
    </div>
  )
}
