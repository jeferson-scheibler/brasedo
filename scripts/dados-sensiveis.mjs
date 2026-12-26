import { execFileSync } from 'node:child_process'
import { argv, cwd, exit } from 'node:process'
import { pathToFileURL } from 'node:url'

const ARQUIVOS_PROIBIDOS = [
  /(^|\/)\.env(\.(?!example$)[^/]+)?$/,
  /\.(pem|key|p12|pfx|jks|keystore|mobileprovision)$/i,
  /\.(sqlite3?|db|dump|bak)$/i,
  /(^|\/)(id_rsa|id_ed25519|service-account.*\.json|credentials\.json)$/i,
]

const EMAILS_LIVRES = /@(example\.(com|org|net)|users\.noreply\.github\.com)$/i

/** @param {string} texto */
const digitos = (texto) => Array.from(texto.replace(/\D/g, ''), Number)

/** @param {string} texto */
export function cpfValido(texto) {
  const n = digitos(texto)
  if (n.length !== 11 || new Set(n).size === 1) return false
  return [9, 10].every((tamanho) => {
    const soma = n.slice(0, tamanho).reduce((total, d, i) => total + d * (tamanho + 1 - i), 0)
    return ((soma * 10) % 11) % 10 === n[tamanho]
  })
}

/** @param {string} texto */
export function cartaoValido(texto) {
  const n = digitos(texto).reverse()
  if (n.length < 13 || n.length > 19 || new Set(n).size === 1) return false
  const soma = n.reduce((total, d, i) => {
    const dobro = d * 2
    return total + (i % 2 === 0 ? d : dobro > 9 ? dobro - 9 : dobro)
  }, 0)
  return soma % 10 === 0
}

/** @type {{ tipo: string, padrao: RegExp, confirma?: (texto: string) => boolean, pessoal?: boolean }[]} */
const REGRAS = [
  { tipo: 'chave privada', padrao: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  { tipo: 'token do GitHub', padrao: /\b(gh[pousr]_\w{36,}|github_pat_\w{50,})/g },
  { tipo: 'chave da AWS', padrao: /\b(AKIA|ASIA)[A-Z0-9]{16}\b/g },
  { tipo: 'chave do Google', padrao: /\bAIza[\w-]{35}/g },
  { tipo: 'chave secreta do Supabase', padrao: /\bsb_secret_[\w-]{20,}/g },
  { tipo: 'chave de pagamento', padrao: /\b[sr]k_live_\w{16,}/g },
  { tipo: 'token JWT', padrao: /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/g },
  { tipo: 'senha em URL', padrao: /\b[a-z][a-z+]*:\/\/[^\s:/@]+:[^\s:/@${}]+@/gi },
  {
    tipo: 'CPF',
    padrao: /(?<![\w.-])\d{3}\.?\d{3}\.?\d{3}-?\d{2}(?![\w.-]?\d)/g,
    confirma: cpfValido,
    pessoal: true,
  },
  {
    tipo: 'cartão',
    padrao: /(?<![\w.-])\d(?:[ -]?\d){12,18}(?![\w.-]?\d)/g,
    confirma: cartaoValido,
    pessoal: true,
  },
  {
    tipo: 'telefone',
    padrao: /(?<!\w)(?:\+55 ?)?\(?[1-9]\d\)? ?9\d{4}-\d{4}\b/g,
    pessoal: true,
  },
  {
    tipo: 'e-mail',
    padrao: /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/gi,
    confirma: (texto) => !EMAILS_LIVRES.test(texto),
    pessoal: true,
  },
]

/** @param {string} caminho */
export const arquivoProibido = (caminho) => ARQUIVOS_PROIBIDOS.some((regra) => regra.test(caminho))

/**
 * Devolve só tipo e linha: o valor nunca vai para o log.
 * @param {string} conteudo
 * @param {{ pessoais?: boolean }} [opcoes]
 */
export function analisar(conteudo, { pessoais = true } = {}) {
  return conteudo
    .split('\n')
    .flatMap((texto, i) =>
      REGRAS.filter(
        ({ padrao, confirma, pessoal }) =>
          (pessoais || !pessoal) &&
          Array.from(texto.matchAll(padrao)).some(([valor]) => confirma?.(valor) ?? true),
      ).map(({ tipo }) => ({ tipo, linha: i + 1 })),
    )
}

/** @param {{ preparados?: boolean, pasta?: string }} [opcoes] */
export function verificarRepositorio({ preparados = false, pasta = cwd() } = {}) {
  /** @param {string[]} args */
  const git = (...args) => execFileSync('git', args, { cwd: pasta, maxBuffer: 64 * 1024 * 1024 })

  const lista = preparados
    ? git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z')
    : git('ls-files', '-z')

  return lista
    .toString()
    .split('\0')
    .filter(Boolean)
    .flatMap((caminho) => {
      if (arquivoProibido(caminho)) return [`${caminho}: arquivo não permitido no repositório`]
      const conteudo = git('show', `:${caminho}`)
      if (conteudo.includes(0)) return []
      // Hashes e metadados de pacotes imitam dados pessoais.
      const pessoais = !caminho.endsWith('package-lock.json')
      return analisar(conteudo.toString(), { pessoais }).map(
        ({ tipo, linha }) => `${caminho}:${linha}: possível ${tipo}`,
      )
    })
}

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const achados = verificarRepositorio({ preparados: argv.includes('--preparados') })
  if (achados.length > 0) {
    console.error(`Dados sensíveis encontrados:\n${achados.join('\n')}`)
    exit(1)
  }
  console.log('Nenhum dado sensível encontrado.')
}
