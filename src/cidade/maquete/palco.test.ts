// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Estante } from '../../estante/estante'
import { planejar } from '../planta'
import { Palco, type EstadoDaCidade } from './palco'

// Montar a cena inteira demora em máquinas lentas.
vi.setConfig({ testTimeout: 20_000 })

const estante: Estante = {
  livros: [
    { id: 'a', titulo: 'Dom Casmurro', autor: '', paginas: 200, bairro: 'candeeiro' },
    { id: 'b', titulo: 'Duna', autor: '', paginas: 680, bairro: 'minuano' },
    { id: 'c', titulo: 'Escravidão', autor: '', paginas: 500, bairro: 'querencia' },
    { id: 'd', titulo: 'Cosmos', autor: '', paginas: 480, bairro: 'oficina' },
  ],
  leituras: [
    { id: '1', livroId: 'a', dia: '2027-01-04', pagina: 200 },
    { id: '2', livroId: 'b', dia: '2027-01-05', pagina: 340 },
  ],
}

const estado = (mudancas: Partial<EstadoDaCidade> = {}): EstadoDaCidade => ({
  planta: planejar(estante, 0),
  fogo: 2,
  acesas: 0.6,
  roida: false,
  previa: null,
  foco: 'b',
  ...mudancas,
})

const abertos: Palco[] = []

function abrir(mudancas?: Partial<EstadoDaCidade>, parado = false) {
  const pintor = {
    render: vi.fn(),
    setSize: vi.fn(),
    setPixelRatio: vi.fn(),
    dispose: vi.fn(),
    shadowMap: { autoUpdate: true, needsUpdate: false },
  }
  const palco = new Palco({ pintor, parado })
  abertos.push(palco)
  palco.redimensionar(400, 360, 2)
  palco.atualizar(estado(mudancas))
  palco.quadro(0.016)
  return { palco, pintor }
}

const passar = (palco: Palco, segundos: number) => {
  for (let t = 0; t < segundos; t += 0.05) palco.quadro(0.05)
}
const livro = (palco: Palco, id: string) => {
  const achado = palco.livros.find((candidato) => candidato.id === id)
  if (!achado) throw new Error(`Faltou o livro ${id}`)
  return achado
}

afterEach(() => {
  for (const palco of abertos.splice(0)) palco.descartar()
})

describe('Palco', () => {
  it('põe um prédio por livro e abre no que está em leitura', () => {
    const { palco } = abrir()
    expect(palco.livros.map(({ id }) => id)).toEqual(['a', 'b', 'c', 'd'])
    expect(palco.x).toBeCloseTo(livro(palco, 'b').grupo.position.x, 0)
  })

  it('sobe a obra com a prévia e volta quando ela some', () => {
    const { palco } = abrir()
    palco.atualizar(estado({ previa: { livroId: 'b', pagina: 680 } }))
    expect(livro(palco, 'b').progresso).toBe(1)
    passar(palco, 2)
    expect(livro(palco, 'b').avancar(0.05)).toBe(false)
    palco.atualizar(estado())
    expect(livro(palco, 'b').progresso).toBe(0.5)
  })

  it('não deixa a câmera sair da rua', () => {
    const { palco } = abrir()
    palco.arrastar(-9000, 400)
    passar(palco, 3)
    const fim = palco.x
    palco.arrastar(9000, 400)
    passar(palco, 3)
    expect(palco.x).toBeGreaterThan(0)
    expect(palco.x).toBeLessThan(fim)
    expect(fim).toBeLessThan(livro(palco, 'd').grupo.position.x + 3)
  })

  it('escolhe o livro tocado e solta no segundo toque', () => {
    const { palco } = abrir()
    const lugar = palco.lugarNaTela('b')
    const x = (lugar?.x ?? 0) * 2 - 1
    expect(palco.tocar(x, 0)).toBe('b')
    passar(palco, 2)
    const perto = palco.lugarNaTela('b')
    expect(palco.tocar((perto?.x ?? 0) * 2 - 1, 0)).toBeNull()
    expect(palco.lugarNaTela('sumiu')).toBeNull()
  })

  it('acende a semana e solta fagulhas sem quebrar o quadro', () => {
    const { palco, pintor } = abrir()
    palco.atualizar(estado({ fogo: 4, acesas: 1, roida: true }))
    palco.celebrar('a')
    palco.inclinar(1, -1)
    passar(palco, 3)
    expect(palco.clima.acesas.value).toBeCloseTo(1, 1)
    expect(palco.clima.roida.value).toBeCloseTo(1, 1)
    expect(pintor.render).toHaveBeenCalled()
  })

  it('reduz a nitidez quando os quadros demoram', () => {
    const { palco, pintor } = abrir()
    passar(palco, 3)
    expect(pintor.setPixelRatio).toHaveBeenLastCalledWith(expect.closeTo(1.2))
  })

  it('mantém a nitidez num navegador limitado a 30 quadros', () => {
    const { palco, pintor } = abrir()
    for (let i = 0; i < 120; i++) palco.quadro(1 / 30)
    expect(pintor.setPixelRatio).toHaveBeenLastCalledWith(1.5)
  })

  it('reveza a sombra entre os quadros', () => {
    const { palco, pintor } = abrir()
    passar(palco, 0.2)
    const vezes = [1, 2, 3, 4].map(() => {
      palco.quadro(0.016)
      return pintor.shadowMap.needsUpdate
    })
    expect(vezes.filter(Boolean)).toHaveLength(2)
  })

  it('abre junto ao leitor e recua até a rua inteira', () => {
    const { pintor } = abrir()
    const palco = new Palco({ pintor, abertura: true })
    abertos.push(palco)
    palco.redimensionar(400, 360, 1)
    palco.atualizar(estado())
    palco.quadro(0.016)
    const perto = palco.camera.position.z
    passar(palco, 5)
    expect(palco.camera.position.z).toBeGreaterThan(perto * 2)
  })

  it('para de desenhar quando a pessoa prefere menos movimento', () => {
    const { palco, pintor } = abrir({}, true)
    passar(palco, 1)
    pintor.render.mockClear()
    expect(palco.quadro(0.05)).toBe(false)
    expect(pintor.render).not.toHaveBeenCalled()
  })

  it('refaz a rua quando a estante muda', () => {
    const { palco } = abrir()
    const vazia = planejar({ livros: [], leituras: [] }, 0)
    palco.atualizar(estado({ planta: vazia, foco: undefined }))
    passar(palco, 0.2)
    expect(palco.livros).toHaveLength(0)
  })
})
