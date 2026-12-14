/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * URL pública do site, usada nas metatags Open Graph (que exigem URL absoluta).
 * Ordem: VITE_SITE_URL (domínio próprio) → domínio de produção da Vercel → vazio.
 * Vazio mantém caminhos relativos (ex.: em desenvolvimento).
 */
export function resolveSiteUrl(env: Record<string, string | undefined>): string {
  const explicit = env.VITE_SITE_URL?.trim()
  if (explicit) return explicit.replace(/\/+$/, '')
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  return vercel ? `https://${vercel}` : ''
}

function siteUrlPlugin(siteUrl: string): Plugin {
  return {
    name: 'site-url',
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', siteUrl),
  }
}

export default defineConfig(({ mode }) => ({
  // Variáveis do ambiente (Vercel) + arquivos .env/.env.local (o config não os lê sozinho).
  plugins: [
    react(),
    tailwindcss(),
    siteUrlPlugin(resolveSiteUrl({ ...process.env, ...loadEnv(mode, process.cwd(), '') })),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
}))
