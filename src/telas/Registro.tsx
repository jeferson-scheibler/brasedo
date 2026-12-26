import { useState, type SyntheticEvent } from 'react'
import { emLeitura, paginaAtual, type Estante } from '../estante/estante'
import { somarDias } from '../ritmo/ritmoSemanal'

interface Props {
  estante: Estante
  hoje: string
  aoRegistrar: (livroId: string, pagina: number, dia: string) => void
  aoPedirLivro: () => void
}

export function Registro({ estante, hoje, aoRegistrar, aoPedirLivro }: Props) {
  const abertos = emLeitura(estante)
  const [escolhido, setEscolhido] = useState('')
  const [digitada, setDigitada] = useState('')
  const [ontem, setOntem] = useState(false)
  const livro = abertos.find(({ id }) => id === escolhido) ?? abertos[0]

  if (!livro) {
    return (
      <section className="registro">
        <h2>{estante.livros.length === 0 ? 'A rua ainda está vazia' : 'Tudo lido por aqui'}</h2>
        <p>Cada livro vira um prédio. Ele sobe conforme avanças nas páginas.</p>
        <button type="button" className="principal" onClick={aoPedirLivro}>
          Adicionar livro
        </button>
      </section>
    )
  }

  const atual = paginaAtual(estante, livro.id)
  const somar = (paginas: number) => {
    const partida = Number(digitada) || atual
    setDigitada(String(Math.min(livro.paginas, partida + paginas)))
  }
  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault()
    aoRegistrar(livro.id, Number(digitada), ontem ? somarDias(hoje, -1) : hoje)
    setDigitada('')
    setOntem(false)
  }

  return (
    <form className="registro" onSubmit={enviar}>
      {abertos.length > 1 ? (
        <label className="escolha">
          <span className="oculto">Livro</span>
          <select
            value={livro.id}
            onChange={(e) => {
              setEscolhido(e.target.value)
              setDigitada('')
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
      <label className="pagina">
        <span>Parei na página</span>
        <input
          type="number"
          inputMode="numeric"
          required
          min={atual + 1}
          max={livro.paginas}
          placeholder={String(atual)}
          value={digitada}
          onChange={(e) => {
            setDigitada(e.target.value)
          }}
        />
        <span>de {livro.paginas}</span>
      </label>
      <div className="atalhos" role="group" aria-label="Somar páginas">
        {[5, 10, 20].map((paginas) => (
          <button
            key={paginas}
            type="button"
            onClick={() => {
              somar(paginas)
            }}
          >
            +{paginas}
          </button>
        ))}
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
      <button type="submit" className="principal">
        Registrar leitura
      </button>
    </form>
  )
}
