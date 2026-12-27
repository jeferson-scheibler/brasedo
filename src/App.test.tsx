// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'

const clicar = (nome: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name: nome }))
const preencher = (rotulo: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value } })

function adicionar(titulo: string, paginas: string) {
  clicar('Livros')
  preencher('Título', titulo)
  preencher('Páginas', paginas)
  fireEvent.click(screen.getByLabelText(/Minuano/))
  clicar('Adicionar livro')
}

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ now: new Date(2027, 0, 6, 21) })
  vi.stubGlobal('scrollTo', vi.fn())
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('App', () => {
  it('registra a leitura, ergue a construção e guarda no aparelho', () => {
    render(<App />)
    adicionar('A mão esquerda da escuridão', '300')
    preencher(/Parei na página/, '30')
    clicar(/^Registrar/)

    expect(screen.getByRole('status').textContent).toContain('Leitura registrada.')
    expect(screen.getByLabelText(/0 construções prontas e 1 em obra/)).toBeTruthy()
    expect(screen.getByText('quarta: leitura feita')).toBeTruthy()
    expect(screen.getByText(/Faltam 3 dias/)).toBeTruthy()

    cleanup()
    render(<App />)
    expect(screen.getByLabelText(/1 em obra/)).toBeTruthy()
  })

  it('mostra o avanço antes de registrar e aceita leitura de ontem', () => {
    render(<App />)
    adicionar('Duna', '25')
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /Arrasta/ }).disabled).toBe(true)
    preencher('Arrasta até a página', '24')
    expect(screen.getByText('Duna: 0%')).toBeTruthy()
    clicar('Uma página a mais')
    expect(screen.getByRole('button', { name: 'Registrar 25 páginas' })).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Li ontem'))
    clicar(/^Registrar/)

    expect(screen.getByRole('status').textContent).toContain('pronta em Minuano')
    expect(screen.getByText('terça: leitura feita')).toBeTruthy()
  })

  it('desfaz o último registro', () => {
    render(<App />)
    adicionar('Duna', '600')
    preencher(/Parei na página/, '5')
    clicar(/^Registrar/)
    clicar('Desfazer')
    expect(screen.getByText('quarta: sem leitura')).toBeTruthy()
  })

  it('mostra Morda depois de uma semana e a expulsa com uma leitura', () => {
    render(<App />)
    adicionar('Duna', '600')
    preencher(/Parei na página/, '5')
    clicar(/^Registrar/)
    cleanup()

    vi.setSystemTime(new Date(2027, 0, 14, 9))
    render(<App />)
    expect(screen.getByText(/Morda andou roendo/)).toBeTruthy()
    preencher(/Parei na página/, '9')
    clicar(/^Registrar/)
    expect(screen.queryByText(/Morda andou roendo/)).toBeNull()
  })

  it('pede confirmação antes de apagar um livro', () => {
    render(<App />)
    adicionar('Duna', '600')
    clicar('Livros')
    clicar('Remover Duna')
    clicar('Manter')
    expect(screen.getByText('Duna')).toBeTruthy()
    clicar('Remover Duna')
    clicar('Apagar')
    expect(screen.queryByText('Duna')).toBeNull()
  })

  it('avisa e mantém os dados quando a cópia é inválida', async () => {
    render(<App />)
    adicionar('Duna', '600')
    clicar('Diário')
    fireEvent.change(screen.getByLabelText('Restaurar cópia'), {
      target: { files: [new File(['{}'], 'copia.json')] },
    })
    await act(() => vi.advanceTimersByTimeAsync(10))
    expect(screen.getByRole('status').textContent).toContain('não é uma cópia válida')
    expect(localStorage.getItem('brasedo')).toContain('Duna')
  })
})
