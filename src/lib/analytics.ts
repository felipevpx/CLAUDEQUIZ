import { track } from '@vercel/analytics'
import type { Level } from '../types/quiz'
import type { LeaderboardTab } from './leaderboard'

/** Eventos do PRD RF-08. Nunca enviar o nickname nem outro dado pessoal. */
export interface AnalyticsEvents {
  quiz_start: undefined
  question_answered: { questionId: string; level: Level; correct: boolean; timedOut: boolean }
  quiz_complete: { score: number; correctCount: number }
  learn_more_click: { questionId: string }
  play_again: undefined
  score_submitted: { score: number; rank: number }
  leaderboard_view: { tab: LeaderboardTab }
}

export function trackEvent<K extends keyof AnalyticsEvents>(
  name: K,
  ...[props]: AnalyticsEvents[K] extends undefined ? [] : [AnalyticsEvents[K]]
): void {
  try {
    track(name, props)
  } catch {
    // Analytics nunca pode quebrar o jogo.
  }
}
