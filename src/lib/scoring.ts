import { LEVELS, type AnswerRecord, type Level, type Question } from '../types/quiz'

export const TIME_LIMIT_SECONDS = 20
export const BASE_POINTS = 100
export const MAX_SPEED_BONUS = 50

/**
 * Acerto = 100 + bônus de velocidade (0 a 50). Erro ou tempo esgotado = 0.
 * ATENÇÃO: o check `score between correct_count*100 and correct_count*150`
 * em supabase/migrations espelha esta fórmula. Mude os dois juntos.
 */
export function calcPoints(correct: boolean, timeRemaining: number): number {
  if (!correct) return 0
  const t = Math.min(Math.max(timeRemaining, 0), TIME_LIMIT_SECONDS)
  return BASE_POINTS + Math.round((MAX_SPEED_BONUS * t) / TIME_LIMIT_SECONDS)
}

export function resultMessage(correctCount: number): string {
  if (correctCount >= 10) return 'Perfeito! Gabaritou.'
  if (correctCount >= 8) return 'Excelente! Você conhece o Claude Code a fundo.'
  if (correctCount >= 5) return 'Mandou bem! Você já domina o essencial.'
  return 'Bom começo! A documentação é sua amiga.'
}

export type LevelBreakdown = Record<Level, { correct: number; total: number }>

export function levelBreakdown(questions: Question[], answers: AnswerRecord[]): LevelBreakdown {
  const result = Object.fromEntries(
    LEVELS.map((l) => [l, { correct: 0, total: 0 }]),
  ) as LevelBreakdown
  const byId = new Map(answers.map((a) => [a.questionId, a]))
  for (const q of questions) {
    result[q.level].total += 1
    if (byId.get(q.id)?.correct) result[q.level].correct += 1
  }
  return result
}

export function countCorrect(answers: AnswerRecord[]): number {
  return answers.filter((a) => a.correct).length
}
