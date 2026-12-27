import { useState, type SyntheticEvent } from 'react'
import { corDoLivro, Predio, Tintas } from '../cidade/Predio'
import {
  BAIRROS,
  LISTA_BAIRROS,
  MAXIMO_PAGINAS,
  paginaAtual,
  type Bairro,
  type Estante,
  type Livro,
} from '../estante/estante'

interface Props {
  estante: Estante
  aoAdicionar: (dados: Omit<Livro, 'id'>) => void
  aoRemover: (id: string) => void
}

function Maquete({ bairro }: { bairro: Bairro }) {
  const livro = { id: `maquete-${bairro}`, titulo: '', autor: '', paginas: 1, bairro }
  return (
    <svg viewBox="-12 -162 84 164" aria-hidden="true">
      <Tintas />
      <Predio livro={livro} largura={44} altura={108} progresso={1} acesas={1} />
    </svg>
  )
}

export function Livros({ estante, aoAdicionar, aoRemover }: Props) {
  const [titulo, setTitulo] = useState('')
  const [autor, setAutor] = useState('')
  const [paginas, setPaginas] = useState('')
  const [bairro, setBairro] = useState<Bairro>('candeeiro')
  const [removendo, setRemovendo] = useState('')

  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault()
    aoAdicionar({ titulo, autor, paginas: Number(paginas), bairro })
    setTitulo('')
    setAutor('')
    setPaginas('')
  }

  return (
    <>
      <form className="novo-livro" onSubmit={enviar}>
        <h2>Novo livro</h2>
        <label>
          Título
          <input
            required
            maxLength={200}
            value={titulo}
            onChange={(e) => {
              setTitulo(e.target.value)
            }}
          />
        </label>
        <div className="lado-a-lado">
          <label>
            Autor (opcional)
            <input
              maxLength={200}
              value={autor}
              onChange={(e) => {
                setAutor(e.target.value)
              }}
            />
          </label>
          <label>
            Páginas
            <input
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={MAXIMO_PAGINAS}
              value={paginas}
              onChange={(e) => {
                setPaginas(e.target.value)
              }}
            />
          </label>
        </div>
        <fieldset>
          <legend>Bairro</legend>
          {LISTA_BAIRROS.map((opcao) => (
            <label key={opcao}>
              <input
                type="radio"
                name="bairro"
                checked={bairro === opcao}
                onChange={() => {
                  setBairro(opcao)
                }}
              />
              <span>
                <Maquete bairro={opcao} />
                <strong>{BAIRROS[opcao].nome}</strong>
                {BAIRROS[opcao].generos}
              </span>
            </label>
          ))}
        </fieldset>
        <button type="submit" className="principal">
          Adicionar livro
        </button>
      </form>

      {estante.livros.length > 0 && (
        <section>
          <h2>Tua estante</h2>
          <ul className="lista">
            {estante.livros.toReversed().map((livro) => {
              const atual = paginaAtual(estante, livro.id)
              return (
                <li key={livro.id}>
                  <span className="lombada" style={{ background: corDoLivro(livro) }} />
                  <div className="ficha">
                    <strong>{livro.titulo}</strong>
                    <span>
                      {livro.autor && `${livro.autor}, `}
                      {BAIRROS[livro.bairro].nome}
                    </span>
                    <progress max={livro.paginas} value={atual} aria-label="Progresso" />
                    <span>
                      {atual >= livro.paginas
                        ? 'Terminado'
                        : `Página ${String(atual)} de ${String(livro.paginas)}`}
                    </span>
                  </div>
                  {removendo === livro.id ? (
                    <div className="confirmacao">
                      <span>Apaga também as leituras.</span>
                      <button
                        type="button"
                        onClick={() => {
                          aoRemover(livro.id)
                          setRemovendo('')
                        }}
                      >
                        Apagar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRemovendo('')
                        }}
                      >
                        Manter
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Remover ${livro.titulo}`}
                      onClick={() => {
                        setRemovendo(livro.id)
                      }}
                    >
                      Remover
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </>
  )
}
