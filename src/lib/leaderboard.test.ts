import { getSupabase } from './supabase'
import {
  countEntries,
  fetchLeaderboard,
  friendlyMessage,
  getEntry,
  LeaderboardError,
  submitScore,
} from './leaderboard'

vi.mock('./supabase', () => ({
  getSupabase: vi.fn(),
  isLeaderboardEnabled: () => true,
}))

type Result = { data?: unknown; error?: unknown; count?: number | null }

/** Query builder falso: encadeia qualquer método e resolve com `result`. */
function builder(result: Result) {
  const calls: Array<[string, unknown[]]> = []
  const proxy: Record<string, unknown> = {}
  for (const m of ['select', 'order', 'limit', 'eq']) {
    proxy[m] = (...args: unknown[]) => {
      calls.push([m, args])
      return proxy
    }
  }
  proxy.maybeSingle = () => {
    calls.push(['maybeSingle', []])
    return Promise.resolve(result)
  }
  proxy.then = (res: (v: Result) => unknown, rej: (e: unknown) => unknown) =>
    Promise.resolve(result).then(res, rej)
  return { proxy, calls }
}

function mockClient(client: Record<string, unknown>) {
  vi.mocked(getSupabase).mockResolvedValue(client as never)
}

const row = {
  id: 'e1',
  nickname: 'ana.dev',
  score: 1200,
  correct_count: 9,
  created_at: '2026-12-01T10:00:00Z',
  position: '3',
}

describe('leaderboard', () => {
  afterEach(() => vi.useRealTimers())

  it('submitScore chama a RPC e devolve id e posição', async () => {
    const rpc = vi
      .fn()
      .mockResolvedValue({ data: [{ entry_id: 'e1', entry_rank: '37' }], error: null })
    mockClient({ rpc })
    await expect(submitScore('ana.dev', 1120, 7)).resolves.toEqual({ id: 'e1', rank: 37 })
    expect(rpc).toHaveBeenCalledWith('submit_score', {
      p_nickname: 'ana.dev',
      p_score: 1120,
      p_correct_count: 7,
    })
  })

  it('mapeia rate_limited', async () => {
    mockClient({
      rpc: vi
        .fn()
        .mockResolvedValue({ data: null, error: { code: 'P0001', message: 'rate_limited' } }),
    })
    const err = await submitScore('ana', 100, 1).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(LeaderboardError)
    expect((err as LeaderboardError).code).toBe('rate_limited')
    expect(friendlyMessage(err, 'save')).toMatch(/Aguarde um minuto/)
  })

  it('mapeia violação de check como inválido', async () => {
    mockClient({
      rpc: vi.fn().mockResolvedValue({ data: null, error: { code: '23514', message: 'check' } }),
    })
    const err = await submitScore('ana', 100, 1).catch((e: unknown) => e)
    expect((err as LeaderboardError).code).toBe('invalid')
  })

  it('mapeia erro de rede', async () => {
    mockClient({
      rpc: vi
        .fn()
        .mockResolvedValue({ data: null, error: { message: 'TypeError: Failed to fetch' } }),
    })
    const err = await submitScore('ana', 100, 1).catch((e: unknown) => e)
    expect((err as LeaderboardError).code).toBe('network')
    expect(friendlyMessage(err, 'save')).toBe('Não foi possível salvar agora. Tente de novo.')
  })

  it('mapeia falha ao carregar o supabase-js como rede', async () => {
    vi.mocked(getSupabase).mockRejectedValue(
      new TypeError('Failed to fetch dynamically imported module'),
    )
    const err = await fetchLeaderboard('all').catch((e: unknown) => e)
    expect((err as LeaderboardError).code).toBe('network')
  })

  it('aplica timeout de 8 s', async () => {
    vi.useFakeTimers()
    mockClient({ rpc: vi.fn().mockReturnValue(new Promise(() => {})) })
    const promise = submitScore('ana', 100, 1).catch((e: unknown) => e)
    await vi.advanceTimersByTimeAsync(8_001)
    const err = await promise
    expect((err as LeaderboardError).code).toBe('timeout')
  })

  it('fetchLeaderboard consulta a view da aba, ordena por posição e limita a 50', async () => {
    const { proxy, calls } = builder({ data: [row], error: null })
    const from = vi.fn().mockReturnValue(proxy)
    mockClient({ from })
    const entries = await fetchLeaderboard('week')
    expect(from).toHaveBeenCalledWith('leaderboard_week')
    expect(calls).toContainEqual(['order', ['position', { ascending: true }]])
    expect(calls).toContainEqual(['limit', [50]])
    expect(entries[0]).toEqual({
      id: 'e1',
      nickname: 'ana.dev',
      score: 1200,
      correctCount: 9,
      createdAt: new Date('2026-12-01T10:00:00Z'),
      position: 3,
    })
  })

  it('getEntry devolve null quando a entrada não está na aba', async () => {
    const { proxy } = builder({ data: null, error: null })
    mockClient({ from: vi.fn().mockReturnValue(proxy) })
    await expect(getEntry('x', 'week')).resolves.toBeNull()
  })

  it('countEntries usa count exato', async () => {
    const { proxy, calls } = builder({ data: null, error: null, count: 1204 })
    mockClient({ from: vi.fn().mockReturnValue(proxy) })
    await expect(countEntries()).resolves.toBe(1204)
    expect(calls).toContainEqual(['select', ['id', { count: 'exact', head: true }]])
  })
})
