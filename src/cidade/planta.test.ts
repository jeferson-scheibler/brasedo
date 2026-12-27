import { describe, expect, it } from 'vitest'
import type { Estante, Livro } from '../estante/estante'
import { planejar, sorteio } from './planta'

const livro = (id: string, paginas = 200): Livro => ({
  id,
  titulo: id,
  autor: '',
  paginas,
  bairro: 'minuano',
})
const estante = (quantos: number): Estante => {
  const livros = Array.from({ length: quantos }, (_, i) => livro(`livro-${String(i)}`))
  return {
    livros,
    leituras: livros.map(({ id }) => ({ id, livroId: id, dia: '2027-01-04', pagina: 50 })),
  }
}
const obras = (dados: Estante, tela = 375) =>
  planejar(dados, tela).quadras.flatMap((quadra) => quadra.obras)

describe('planejar', () => {
  it('abre a obra ao adicionar o livro e ergue na proporção do que foi lido', () => {
    const { livros, leituras } = estante(2)
    const erguidas = obras({ livros, leituras: leituras.slice(0, 1) })
    expect(erguidas.map((obra) => [obra.livro.id, obra.progresso])).toEqual([
      ['livro-0', 0.25],
      ['livro-1', 0],
    ])
  })

  it('reserva lugar para os quatro bairros, mesmo sem livros', () => {
    const { quadras, largura } = planejar({ livros: [], leituras: [] }, 1200)
    expect(quadras).toHaveLength(4)
    expect(largura).toBe(1200)
    const fim = (quadras[3]?.x ?? 0) + (quadras[3]?.largura ?? 0)
    expect(quadras[0]?.x).toBeCloseTo(1200 - fim)
  })

  it.each([1, 6, 40])('aumenta a rua para caber %i livros sem sobreposição', (quantos) => {
    const { largura } = planejar(estante(quantos), 375)
    const erguidas = obras(estante(quantos))
    expect(erguidas).toHaveLength(quantos)
    erguidas.forEach((obra, i) => {
      expect(obra.x + obra.largura).toBeLessThan(erguidas[i + 1]?.x ?? largura)
    })
  })

  it('dá lombada mais grossa ao livro maior', () => {
    const livros = [livro('fino', 90), livro('grosso', 900)]
    const leituras = livros.map(({ id }) => ({ id, livroId: id, dia: '2027-01-04', pagina: 1 }))
    const [fino, grosso] = obras({ livros, leituras })
    expect(grosso?.largura).toBeGreaterThan(fino?.largura ?? Infinity)
  })
})

describe('sorteio', () => {
  it('repete o resultado e varia entre sementes', () => {
    expect(sorteio('a')).toBe(sorteio('a'))
    expect(new Set(['a', 'b', 'c', 'd'].map(sorteio)).size).toBe(4)
  })
})
