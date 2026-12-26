import { useEffect, useMemo, useState } from 'react'
import { Cidade } from './cidade/Cidade'
import { LETRAS, LUZ } from './cidade/marca'
import { construcoes } from './cidade/planta'
import { carregar, gerarCopia, lerCopia, salvar } from './dados/armazenamento'
import {
  adicionarLivro,
  BAIRROS,
  desfazerLeitura,
  registrarLeitura,
  removerLivro,
  terminado,
  type Estante,
} from './estante/estante'
import { diaLocal, mordaPresente, resumoSemanal } from './ritmo/ritmoSemanal'
import { Diario } from './telas/Diario'
import { Livros } from './telas/Livros'
import { Registro } from './telas/Registro'
import { Ritmo } from './telas/Ritmo'

const ABAS = { hoje: 'Hoje', livros: 'Livros', diario: 'Diário' } as const
type Aba = keyof typeof ABAS

interface Aviso {
  texto: string
  anterior?: Estante
}

// randomUUID não existe em http na rede local, usada para testar no celular.
const novoId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
const mensagem = (erro: unknown) => (erro instanceof Error ? erro.message : 'Algo deu errado.')

function useHoje(): string {
  const [hoje, setHoje] = useState(() => diaLocal())
  useEffect(() => {
    const atualizar = () => {
      setHoje(diaLocal())
    }
    document.addEventListener('visibilitychange', atualizar)
    const relogio = setInterval(atualizar, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', atualizar)
      clearInterval(relogio)
    }
  }, [])
  return hoje
}

export function App() {
  const [estante, setEstante] = useState(() => carregar(localStorage))
  const [aba, setAba] = useState<Aba>('hoje')
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const hoje = useHoje()

  const dias = useMemo(() => estante.leituras.map(({ dia }) => dia), [estante])
  const obras = useMemo(() => construcoes(estante), [estante])
  const roida = mordaPresente(dias, hoje)

  useEffect(() => {
    if (!aviso) return
    const prazo = setTimeout(() => {
      setAviso(null)
    }, 7000)
    return () => {
      clearTimeout(prazo)
    }
  }, [aviso])

  const aplicar = (mudar: () => Estante, texto: (nova: Estante) => string) => {
    try {
      const nova = mudar()
      salvar(localStorage, nova)
      setEstante(nova)
      setAviso({ texto: texto(nova), anterior: estante })
    } catch (erro) {
      setAviso({ texto: mensagem(erro) })
    }
  }

  const registrar = (livroId: string, pagina: number, dia: string) => {
    aplicar(
      () => registrarLeitura(estante, { id: novoId(), livroId, pagina, dia }),
      (nova) => {
        const livro = nova.livros.find(({ id }) => id === livroId)
        if (livro && terminado(nova, livro)) {
          return `Livro terminado. A construção ficou pronta em ${BAIRROS[livro.bairro].nome}.`
        }
        return roida ? 'Leitura registrada. Morda foi embora.' : 'Leitura registrada.'
      },
    )
    if ('storage' in navigator) void navigator.storage.persist()
  }

  const exportar = () => {
    const url = URL.createObjectURL(new Blob([gerarCopia(estante)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `brasedo-${hoje}.json`
    link.click()
    setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 1000)
  }

  const importar = async (arquivo: File) => {
    const json = await arquivo.text()
    aplicar(
      () => lerCopia(json),
      () => 'Cópia restaurada.',
    )
  }

  return (
    <div className={`app aba-${aba}`}>
      <header>
        <svg viewBox="14 14 980 198" role="img" aria-label="Brasedo">
          <path className="letras" fillRule="evenodd" d={LETRAS} />
          <path className="luz" d={LUZ} />
        </svg>
      </header>

      <div className="paisagem">
        <Cidade obras={obras} diasLidos={resumoSemanal(dias, hoje).diasLidos} roida={roida} />
      </div>

      <main>
        {aba === 'hoje' && (
          <>
            {roida && (
              <p className="morda">Morda andou roendo a cidade. Uma leitura já conserta tudo.</p>
            )}
            <Registro
              estante={estante}
              hoje={hoje}
              aoRegistrar={registrar}
              aoPedirLivro={() => {
                setAba('livros')
              }}
            />
            <Ritmo dias={dias} hoje={hoje} />
          </>
        )}
        {aba === 'livros' && (
          <Livros
            estante={estante}
            aoAdicionar={(dados) => {
              aplicar(
                () => adicionarLivro(estante, { id: novoId(), ...dados }),
                () => 'Livro adicionado.',
              )
              setAba('hoje')
            }}
            aoRemover={(id) => {
              aplicar(
                () => removerLivro(estante, id),
                () => 'Livro apagado.',
              )
            }}
          />
        )}
        {aba === 'diario' && (
          <Diario
            estante={estante}
            aoDesfazer={(id) => {
              aplicar(
                () => desfazerLeitura(estante, id),
                () => 'Leitura apagada.',
              )
            }}
            aoExportar={exportar}
            aoImportar={(arquivo) => void importar(arquivo)}
          />
        )}
      </main>

      <div className="aviso" role="status">
        {aviso && (
          <p>
            {aviso.texto}
            {aviso.anterior && (
              <button
                type="button"
                onClick={() => {
                  const { anterior } = aviso
                  if (anterior) {
                    salvar(localStorage, anterior)
                    setEstante(anterior)
                  }
                  setAviso(null)
                }}
              >
                Desfazer
              </button>
            )}
          </p>
        )}
      </div>

      <nav aria-label="Seções">
        {(Object.keys(ABAS) as Aba[]).map((opcao) => (
          <button
            key={opcao}
            type="button"
            aria-current={aba === opcao ? 'page' : undefined}
            onClick={() => {
              setAba(opcao)
              window.scrollTo(0, 0)
            }}
          >
            {ABAS[opcao]}
          </button>
        ))}
      </nav>
    </div>
  )
}
