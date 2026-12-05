import type { SupabaseClient } from '@supabase/supabase-js'

function env() {
  return {
    url: import.meta.env.VITE_SUPABASE_URL?.trim() ?? '',
    key: import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '',
  }
}

/** O ranking só aparece quando as variáveis do Supabase estão configuradas. */
export function isLeaderboardEnabled(): boolean {
  const { url, key } = env()
  return Boolean(url && key)
}

let clientPromise: Promise<SupabaseClient> | null = null

/**
 * Cliente Supabase sob demanda: o supabase-js só é baixado ao abrir o ranking
 * ou salvar a pontuação (fora do bundle inicial).
 */
export function getSupabase(): Promise<SupabaseClient> {
  if (!isLeaderboardEnabled()) return Promise.reject(new Error('leaderboard_disabled'))
  if (!clientPromise) {
    const { url, key } = env()
    clientPromise = import('@supabase/supabase-js')
      .then(({ createClient }) =>
        createClient(url, key, {
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        }),
      )
      .catch((err: unknown) => {
        clientPromise = null // permite tentar de novo (ex.: falha de rede ao baixar o chunk)
        throw err
      })
  }
  return clientPromise
}
