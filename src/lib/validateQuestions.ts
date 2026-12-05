import { CATEGORIES, LEVELS, type Level } from '../types/quiz'

export const MAX_STATEMENT = 200
export const MAX_EXPLANATION = 300
export const MIN_PER_LEVEL = 10
export const MIN_TRUE_RATIO = 0.4
export const MAX_TRUE_RATIO = 0.6

const STRING_FIELDS = ['id', 'statement', 'explanation', 'sourceUrl'] as const

/** Valida o banco de perguntas (PRD §6.5). Retorna a lista de erros; vazia = válido. */
export function validateQuestions(data: unknown): string[] {
  const errors: string[] = []
  if (!Array.isArray(data)) return ['O banco de perguntas deve ser um array.']

  const ids = new Set<string>()
  const perLevel: Record<Level, { total: number; trues: number }> = {
    iniciante: { total: 0, trues: 0 },
    intermediario: { total: 0, trues: 0 },
    avancado: { total: 0, trues: 0 },
  }

  data.forEach((raw: unknown, i) => {
    const q = (raw ?? {}) as Record<string, unknown>
    const label = typeof q.id === 'string' && q.id ? q.id : `#${i}`

    for (const f of STRING_FIELDS) {
      if (typeof q[f] !== 'string' || !(q[f] as string).trim())
        errors.push(`${label}: campo "${f}" ausente ou vazio.`)
    }
    if (typeof q.answer !== 'boolean') errors.push(`${label}: "answer" deve ser boolean.`)
    if (!LEVELS.includes(q.level as Level))
      errors.push(`${label}: level inválido "${String(q.level)}".`)
    if (!CATEGORIES.includes(q.category as (typeof CATEGORIES)[number]))
      errors.push(`${label}: category inválida "${String(q.category)}".`)

    if (typeof q.id === 'string') {
      if (ids.has(q.id)) errors.push(`${label}: id duplicado.`)
      ids.add(q.id)
    }
    if (typeof q.statement === 'string' && q.statement.length > MAX_STATEMENT)
      errors.push(
        `${label}: statement com ${q.statement.length} caracteres (máx. ${MAX_STATEMENT}).`,
      )
    if (typeof q.explanation === 'string' && q.explanation.length > MAX_EXPLANATION)
      errors.push(
        `${label}: explanation com ${q.explanation.length} caracteres (máx. ${MAX_EXPLANATION}).`,
      )
    if (typeof q.sourceUrl === 'string' && !isHttpsUrl(q.sourceUrl))
      errors.push(`${label}: sourceUrl não é uma URL https válida.`)

    if (LEVELS.includes(q.level as Level)) {
      perLevel[q.level as Level].total += 1
      if (q.answer === true) perLevel[q.level as Level].trues += 1
    }
  })

  for (const level of LEVELS) {
    const { total, trues } = perLevel[level]
    if (total < MIN_PER_LEVEL)
      errors.push(`Nível ${level}: ${total} perguntas (mín. ${MIN_PER_LEVEL}).`)
    if (total > 0) {
      const ratio = trues / total
      if (ratio < MIN_TRUE_RATIO || ratio > MAX_TRUE_RATIO)
        errors.push(
          `Nível ${level}: ${Math.round(ratio * 100)}% de Verdadeiras (esperado 40% a 60%).`,
        )
    }
  }
  return errors
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}
