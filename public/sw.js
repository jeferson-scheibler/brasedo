const CACHE = 'brasedo-v2'

const enderecos = (texto, padrao) => Array.from(texto.matchAll(padrao), ([, endereco]) => endereco)

async function guardarApp() {
  const cache = await caches.open(CACHE)
  const pagina = await fetch('./', { cache: 'reload' })
  const html = await pagina.clone().text()
  await cache.put('./', pagina)
  const recursos = enderecos(html, /(?:src|href)="(\.\/[^"]+)"/g)
  await cache.addAll(recursos)
  // A maquete e as imagens são carregadas depois; os endereços só aparecem no script.
  for (const script of recursos.filter((recurso) => recurso.endsWith('.js'))) {
    const codigo = await (await cache.match(script)).text()
    const base = new URL(script, self.registration.scope)
    const partes = enderecos(codigo, /["'`](?:\.\/)?([\w-]+-[\w-]{8}\.(?:js|webp))["'`]/g)
    await cache.addAll(partes.map((parte) => new URL(parte, base).href))
  }
  for (const css of recursos.filter((recurso) => recurso.endsWith('.css'))) {
    const base = new URL(css, self.registration.scope)
    const estilo = await (await cache.match(css)).text()
    const fontes = enderecos(estilo, /url\(["']?([^"')]+-latin-[^"')]+\.woff2)["']?\)/g)
    await cache.addAll(fontes.map((fonte) => new URL(fonte, base).href))
  }
}

self.addEventListener('install', (evento) => {
  evento.waitUntil(guardarApp().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (evento) => {
  const limpar = async () => {
    const antigos = (await caches.keys()).filter(
      (nome) => nome.startsWith('brasedo-') && nome !== CACHE,
    )
    await Promise.all(antigos.map((nome) => caches.delete(nome)))
    await self.clients.claim()
  }
  evento.waitUntil(limpar())
})

async function responder(pedido) {
  const cache = await caches.open(CACHE)
  const navegacao = pedido.mode === 'navigate'
  // Scripts enviam Origin; sem ignoreVary, a cópia guardada não é encontrada.
  const guardado = await cache.match(navegacao ? './' : pedido, { ignoreVary: true })
  if (guardado && !navegacao) return guardado
  try {
    const resposta = await fetch(pedido)
    if (resposta.ok) await cache.put(navegacao ? './' : pedido, resposta.clone())
    return resposta
  } catch (erro) {
    if (guardado) return guardado
    throw erro
  }
}

self.addEventListener('fetch', (evento) => {
  const { request } = evento
  if (request.method === 'GET' && new URL(request.url).origin === self.location.origin) {
    evento.respondWith(responder(request))
  }
})
