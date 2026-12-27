import { useState, type CSSProperties, type SyntheticEvent } from 'react'
import type { Previa } from '../cidade/Cidade'
import { emLeitura, paginaAtual, type Estante } from '../estante/estante'
import { somarDias } from '../ritmo/ritmoSemanal'

/** A régua cobre uma sessão longa; passos menores deixam o gesto preciso. */
const ALCANCE = 80

interface Props {
  estante: Estante
  hoje: string
  aoMudar: (previa: Previa | null) => void
  aoRegistrar: (livroId: string, pagina: number, dia: string) => void
  aoPedirLivro: () => void
}

export function Registro({ estante, hoje, aoMudar, aoRegistrar, aoPedirLivro }: Props) {
  const abertos = emLeitura(estante)
  const [escolhido, setEscolhido] = useState('')
  const [digitada, setDigitada] = useState('')
  const [ontem, setOntem] = useState(false)
  const livro = abertos.find(({ id }) => id === escolhido) ?? abertos[0]

  if (!livro) {
    const primeira = estante.livros.length === 0
    return (
      <section className="registro vazio">
        <h2>{primeira ? 'Teu primeiro livro abre a primeira obra' : 'Todos os prédios prontos'}</h2>
        <p>
          {primeira
            ? 'Cada livro é um prédio. Ele sobe a cada página que tu lês.'
            : 'Adiciona o próximo livro para abrir uma nova obra.'}
        </p>
        <button type="button" className="principal" onClick={aoPedirLivro}>
          Adicionar livro
        </button>
      </section>
    )
  }

  const atual = paginaAtual(estante, livro.id)
  const pagina = digitada === '' ? atual : Number(digitada)
  const lidas = pagina - atual
  const limite = Math.min(livro.paginas, atual + ALCANCE)
  const valida = Number.isInteger(pagina) && lidas > 0 && pagina <= livro.paginas

  const mudar = (valor: string) => {
    setDigitada(valor)
    aoMudar(valor === '' ? null : { livroId: livro.id, pagina: Number(valor) })
  }
  const passo = (paginas: number) => {
    mudar(String(Math.min(livro.paginas, Math.max(atual, pagina + paginas))))
  }
  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault()
    aoRegistrar(livro.id, pagina, ontem ? somarDias(hoje, -1) : hoje)
    setDigitada('')
    setOntem(false)
  }

  const preenchido = limite > atual ? Math.min(1, lidas / (limite - atual)) : 1
  const acao = lidas === 1 ? 'Registrar 1 página' : `Registrar ${String(lidas)} páginas`

  return (
    <form className="registro" onSubmit={enviar} noValidate>
      <div className="livro-atual">
        {abertos.length > 1 ? (
          <label className="escolha">
            <span className="oculto">Livro</span>
            <select
              value={livro.id}
              onChange={(e) => {
                setEscolhido(e.target.value)
                setDigitada('')
                aoMudar({ livroId: e.target.value, pagina: 0 })
              }}
            >
              {abertos.map(({ id, titulo }) => (
                <option key={id} value={id}>
                  {titulo}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <h2>{livro.titulo}</h2>
        )}
        <label className="ontem">
          <input
            className="oculto"
            type="checkbox"
            checked={ontem}
            onChange={(e) => {
              setOntem(e.target.checked)
            }}
          />
          Li ontem
        </label>
      </div>

      <div className="contador">
        <button
          type="button"
          aria-label="Uma página a menos"
          disabled={lidas <= 0}
          onClick={() => {
            passo(-1)
          }}
        >
          −
        </button>
        <label>
          <span>Parei na página</span>
          <input
            type="number"
            inputMode="numeric"
            min={atual}
            max={livro.paginas}
            value={digitada === '' ? String(atual) : digitada}
            onFocus={(e) => {
              e.target.select()
            }}
            onChange={(e) => {
              mudar(e.target.value)
            }}
          />
          <span>de {livro.paginas}</span>
        </label>
        <button
          type="button"
          aria-label="Uma página a mais"
          disabled={pagina >= livro.paginas}
          onClick={() => {
            passo(1)
          }}
        >
          +
        </button>
      </div>

      <input
        className="regua"
        type="range"
        aria-label="Arrasta até a página"
        min={atual}
        max={limite}
        value={Math.min(limite, pagina)}
        style={{ '--preenchido': preenchido } as CSSProperties}
        onChange={(e) => {
          mudar(e.target.value)
        }}
      />

      <button type="submit" className="principal" disabled={!valida}>
        {valida ? acao : 'Arrasta até onde paraste'}
      </button>
    </form>
  )
}
