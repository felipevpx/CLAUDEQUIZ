import { getSupabase } from './supabase'

export type LeaderboardTab = 'all' | 'week'

export interface LeaderboardEntry {
  id: string
  nickname: string
  score: number
  correctCount: number
  createdAt: Date
  position: number
}

export type LeaderboardErrorCode = 'rate_limited' | 'invalid' | 'timeout' | 'network'

export class LeaderboardError extends Error {
  readonly code: LeaderboardErrorCode
  constructor(code: LeaderboardErrorCode, message?: string) {
    super(message ?? code)
    this.name = 'LeaderboardError'
    this.code = code
  }
}

export const REQUEST_TIMEOUT_MS = 8000
export const LEADERBOARD_LIMIT = 50

const VIEWS: Record<LeaderboardTab, string> = {
  all: 'leaderboard_all',
  week: 'leaderboard_week',
}

interface PostgrestLikeError {
  code?: string
  message?: string
}

interface Row {
  id: string
  nickname: string
  score: number
  correct_count: number
  created_at: string
  position: number | string
}

function withTimeout<T>(promise: PromiseLike<T>, ms = REQUEST_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new LeaderboardError('timeout')), ms)
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (err: unknown) => {
        clearTimeout(timer)
        reject(err)
      },
    )
  })
}

export function toLeaderboardError(err: unknown): LeaderboardError {
  if (err instanceof LeaderboardError) return err
  const e = (err ?? {}) as PostgrestLikeError
  if (e.message?.includes('rate_limited')) return new LeaderboardError('rate_limited', e.message)
  // 23514 = check_violation, 23502 = not_null_violation, 22001 = string longa demais
  if (e.code === '23514' || e.code === '23502' || e.code === '22001')
    return new LeaderboardError('invalid', e.message)
  return new LeaderboardError('network', e.message)
}

/** Mensagens amigáveis em PT-BR para cada tipo de falha. */
export function friendlyMessage(err: unknown, action: 'save' | 'load'): string {
  const { code } = toLeaderboardError(err)
  switch (code) {
    case 'rate_limited':
      return 'Muitos envios seguidos com esse nickname. Aguarde um minuto e tente de novo.'
    case 'invalid':
      return 'O ranking recusou esse envio. Confira o nickname e tente de novo.'
    case 'timeout':
      return action === 'save'
        ? 'O ranking demorou para responder. Tente de novo.'
        : 'O ranking demorou para responder.'
    default:
      return action === 'save'
        ? 'Não foi possível salvar agora. Tente de novo.'
        : 'Não foi possível carregar o ranking.'
  }
}

function toEntry(row: Row): LeaderboardEntry {
  return {
    id: row.id,
    nickname: row.nickname,
    score: row.score,
    correctCount: row.correct_count,
    createdAt: new Date(row.created_at),
    position: Number(row.position),
  }
}

async function run<T>(fn: () => PromiseLike<T>): Promise<T> {
  try {
    return await withTimeout(fn())
  } catch (err) {
    throw toLeaderboardError(err)
  }
}

export async function submitScore(
  nickname: string,
  score: number,
  correctCount: number,
): Promise<{ id: string; rank: number }> {
  const { data, error } = await run(async () => {
    const sb = await getSupabase()
    return sb.rpc('submit_score', {
      p_nickname: nickname,
      p_score: score,
      p_correct_count: correctCount,
    })
  })
  if (error) throw toLeaderboardError(error)
  const row = (Array.isArray(data) ? data[0] : data) as
    { entry_id: string; entry_rank: number | string } | undefined
  if (!row?.entry_id) throw new LeaderboardError('network', 'Resposta vazia do submit_score')
  return { id: row.entry_id, rank: Number(row.entry_rank) }
}

export async function fetchLeaderboard(
  tab: LeaderboardTab,
  limit = LEADERBOARD_LIMIT,
): Promise<LeaderboardEntry[]> {
  const { data, error } = await run(async () => {
    const sb = await getSupabase()
    return sb.from(VIEWS[tab]).select('*').order('position', { ascending: true }).limit(limit)
  })
  if (error) throw toLeaderboardError(error)
  return ((data ?? []) as Row[]).map(toEntry)
}

/** Entrada específica (para fixar a linha do usuário fora do Top 50). null se não estiver na aba. */
export async function getEntry(id: string, tab: LeaderboardTab): Promise<LeaderboardEntry | null> {
  const { data, error } = await run(async () => {
    const sb = await getSupabase()
    return sb.from(VIEWS[tab]).select('*').eq('id', id).maybeSingle()
  })
  if (error) throw toLeaderboardError(error)
  return data ? toEntry(data as Row) : null
}

/** Total de entradas no ranking (para "Você ficou em #37 de 1.204"). */
export async function countEntries(tab: LeaderboardTab = 'all'): Promise<number> {
  const { count, error } = await run(async () => {
    const sb = await getSupabase()
    return sb.from(VIEWS[tab]).select('id', { count: 'exact', head: true })
  })
  if (error) throw toLeaderboardError(error)
  return count ?? 0
}
