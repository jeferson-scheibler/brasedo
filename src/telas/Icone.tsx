const TRACOS = {
  hoje: 'M4 21V10l4-4 4 4v11M12 21v-7l4-3 4 3v7M2.500 21h19M8 13v2M16 16v1.500',
  livros: 'M5 4h4v16H5ZM9 6h4v14H9ZM14 6.500l3.800-1 3.700 14-3.900 1ZM5 8h4M9 16h4',
  diario: 'M6 3.500h12v17H6ZM6 7.500H4M6 12H4M6 16.500H4M10 8.500h5M10 12.500h3',
}

export function Icone({ nome }: { nome: keyof typeof TRACOS }) {
  return (
    <svg className="icone" viewBox="0 0 24 24" aria-hidden="true">
      <path d={TRACOS[nome]} />
    </svg>
  )
}
