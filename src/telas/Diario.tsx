import type { Estante } from '../estante/estante'

interface Props {
  estante: Estante
  aoDesfazer: (id: string) => void
  aoExportar: () => void
  aoImportar: (arquivo: File) => void
}

const formato = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

export function Diario({ estante, aoDesfazer, aoExportar, aoImportar }: Props) {
  const titulos = new Map(estante.livros.map(({ id, titulo }) => [id, titulo]))
  const dias = Map.groupBy(
    estante.leituras.toSorted((a, b) => b.dia.localeCompare(a.dia) || b.pagina - a.pagina),
    ({ dia }) => dia,
  )

  return (
    <>
      <section>
        <h2>Diário</h2>
        {dias.size === 0 && <p>As tuas leituras aparecem aqui, dia por dia.</p>}
        {[...dias].map(([dia, leituras]) => (
          <div key={dia} className="dia">
            <h3>{formato.format(new Date(`${dia}T00:00:00Z`))}</h3>
            <ul className="lista">
              {leituras.map(({ id, livroId, pagina }) => (
                <li key={id}>
                  <div className="ficha">
                    <strong>{titulos.get(livroId)}</strong>
                    <span>até a página {pagina}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      aoDesfazer(id)
                    }}
                  >
                    Apagar
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <section className="copia">
        <h2>Cópia de segurança</h2>
        <p>
          Os dados ficam só neste aparelho. Baixa uma cópia de vez em quando para não perder a
          cidade.
        </p>
        <button type="button" onClick={aoExportar}>
          Baixar cópia
        </button>
        <label className="arquivo">
          Restaurar cópia
          <input
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              const arquivo = e.target.files?.[0]
              if (arquivo) aoImportar(arquivo)
              e.target.value = ''
            }}
          />
        </label>
        <p className="nota">Restaurar substitui o que está neste aparelho.</p>
      </section>
    </>
  )
}
