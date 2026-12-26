import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const POLITICA = [
  "default-src 'self'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'politica-de-conteudo',
      apply: 'build',
      transformIndexHtml: () => [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: POLITICA },
          injectTo: 'head-prepend',
        },
      ],
    },
  ],
  build: { assetsInlineLimit: 0 },
})
