import { LEVELS, type Level, type Question } from '../types/quiz'

export const LEVEL_QUOTAS: Record<Level, number> = { iniciante: 3, intermediario: 4, avancado: 3 }
export const QUESTIONS_PER_MATCH = 10
export const MIN_TRUE = 4
export const MAX_TRUE = 6
export const MAX_ATTEMPTS = 20

export type Rng = () => number

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function pickFromLevel(pool: Question[], n: number, recent: Set<string>, rng: Rng): Question[] {
  const fresh = shuffle(
    pool.filter((q) => !recent.has(q.id)),
    rng,
  )
  const seen = shuffle(
    pool.filter((q) => recent.has(q.id)),
    rng,
  )
  return [...fresh, ...seen].slice(0, n)
}

export interface SelectOptions {
  recentIds?: readonly string[]
  rng?: Rng
}

/**
 * Sorteia a partida: 3 iniciante / 4 intermediário / 3 avançado, prioriza perguntas
 * fora de `recentIds`, tenta manter 4 a 6 respostas "Verdadeiro" (até 20 tentativas)
 * e devolve a lista embaralhada (níveis misturados).
 */
export function selectQuestions(
  bank: readonly Question[],
  options: SelectOptions = {},
): Question[] {
  const rng = options.rng ?? Math.random
  const recent = new Set(options.recentIds ?? [])
  const byLevel = Object.fromEntries(
    LEVELS.map((l) => [l, bank.filter((q) => q.level === l)]),
  ) as Record<Level, Question[]>

  let picked: Question[] = []
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    picked = LEVELS.flatMap((l) => pickFromLevel(byLevel[l], LEVEL_QUOTAS[l], recent, rng))
    const trueCount = picked.filter((q) => q.answer).length
    if (trueCount >= MIN_TRUE && trueCount <= MAX_TRUE) break
  }
  return shuffle(picked, rng)
}
