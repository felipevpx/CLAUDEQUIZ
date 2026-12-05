const KEYS = {
  bestScore: 'ccquiz:bestScore',
  recentIds: 'ccquiz:recentIds',
  nickname: 'ccquiz:nickname',
} as const

export const MAX_RECENT_IDS = 20

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // localStorage indisponível (modo privado, cota): seguir sem persistência.
  }
}

export function getBestScore(): number {
  const n = Number(read(KEYS.bestScore))
  return Number.isFinite(n) && n > 0 ? n : 0
}

/** Grava o recorde se `score` for maior. Retorna true quando é um novo recorde. */
export function updateBestScore(score: number): boolean {
  if (score <= getBestScore()) return false
  write(KEYS.bestScore, String(score))
  return true
}

export function getRecentIds(): string[] {
  try {
    const parsed: unknown = JSON.parse(read(KEYS.recentIds) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** Adiciona os IDs da partida no início da lista, mantendo no máximo 20 (≈ 2 partidas). */
export function pushRecentIds(ids: readonly string[]): void {
  const merged = [...ids, ...getRecentIds().filter((id) => !ids.includes(id))]
  write(KEYS.recentIds, JSON.stringify(merged.slice(0, MAX_RECENT_IDS)))
}

export function getNickname(): string {
  return read(KEYS.nickname) ?? ''
}

export function setNickname(nickname: string): void {
  write(KEYS.nickname, nickname)
}
