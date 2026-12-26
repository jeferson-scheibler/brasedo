import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  analisar,
  arquivoProibido,
  cartaoValido,
  cpfValido,
  verificarRepositorio,
} from './dados-sensiveis.mjs'

// Montados em partes para o próprio verificador não acusar este arquivo.
const CPF = ['529.982', '247-25'].join('.')
const CARTAO = ['4111 1111', '1111 1111'].join(' ')
const TOKEN = ['ghp', 'a1B2'.repeat(9)].join('_')

describe('analisar', () => {
  it.each([
    ['CPF', CPF],
    ['CPF', CPF.replace(/\D/g, '')],
    ['cartão', CARTAO],
    ['telefone', ['(51) 99999', '0000'].join('-')],
    ['e-mail', ['leitora', 'provedor.com.br'].join('@')],
    ['token do GitHub', TOKEN],
    ['chave da AWS', ['AKIA', 'ABCDEFGHIJKLMNOP'].join('')],
    ['chave secreta do Supabase', ['sb_secret', 'x'.repeat(24)].join('_')],
    ['chave privada', ['-----BEGIN RSA', 'PRIVATE KEY-----'].join(' ')],
    ['senha em URL', ['postgres://app', 'segredo@banco/brasedo'].join(':')],
  ])('acusa %s', (tipo, valor) => {
    expect(analisar(`ok\nvalor = "${valor}"`)).toContainEqual({ tipo, linha: 2 })
  })

  it.each([
    'contato@example.com',
    '123.456.789-00',
    'M21.45 30.89C26.42 32.84 32.29 34.39 37.07 37.47',
    'https://github.com/jeferson-scheibler/brasedo',
    '2027-01-04',
  ])('aceita "%s"', (texto) => {
    expect(analisar(texto)).toEqual([])
  })

  it('mantém a busca por credenciais quando ignora dados pessoais', () => {
    expect(analisar(`${CPF} ${TOKEN}`, { pessoais: false })).toEqual([
      { tipo: 'token do GitHub', linha: 1 },
    ])
  })
})

describe('validadores', () => {
  it('confere os dígitos e recusa sequências repetidas', () => {
    expect(cpfValido(CPF)).toBe(true)
    expect(cpfValido('11111111111')).toBe(false)
    expect(cartaoValido(CARTAO)).toBe(true)
    expect(cartaoValido('0000000000000000')).toBe(false)
  })
})

describe('arquivoProibido', () => {
  it.each(['.env', 'app/.env.local', 'chaves/loja.keystore', 'dados/leituras.sqlite'])(
    'barra %s',
    (caminho) => {
      expect(arquivoProibido(caminho)).toBe(true)
    },
  )

  it.each(['.env.example', 'src/ambiente.ts'])('aceita %s', (caminho) => {
    expect(arquivoProibido(caminho)).toBe(false)
  })
})

describe('verificarRepositorio', () => {
  let pasta: string
  const script = resolve('scripts/dados-sensiveis.mjs')
  const rodar = () => spawnSync('node', [script, '--preparados'], { cwd: pasta, encoding: 'utf8' })
  const preparar = (nome: string, conteudo: string) => {
    writeFileSync(join(pasta, nome), conteudo)
    execFileSync('git', ['add', nome], { cwd: pasta })
  }

  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), 'brasedo-'))
    execFileSync('git', ['init', '-q'], { cwd: pasta })
  })
  afterEach(() => {
    rmSync(pasta, { recursive: true, force: true })
  })

  it('bloqueia sem mostrar o valor', () => {
    preparar('perfil.txt', `token: ${TOKEN}`)
    const { status, stderr } = rodar()
    expect(status).toBe(1)
    expect(stderr).toContain('perfil.txt:1')
    expect(stderr).not.toContain(TOKEN)
  })

  it('verifica o que foi preparado e ignora binários', () => {
    preparar('.env', 'A=1')
    preparar('capa.bin', `\0${TOKEN}`)
    preparar('package-lock.json', `${CPF}\n${TOKEN}`)
    const esperado = [
      '.env: arquivo não permitido no repositório',
      'package-lock.json:2: possível token do GitHub',
    ]
    expect(verificarRepositorio({ pasta })).toEqual(esperado)
    expect(verificarRepositorio({ pasta, preparados: true })).toEqual(esperado)
  })

  it('libera arquivos limpos', () => {
    preparar('nota.txt', 'livro terminado')
    expect(rodar().status).toBe(0)
  })
})
