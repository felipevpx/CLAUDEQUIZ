import { calcPoints } from '../lib/scoring'
import type { AnswerRecord, Question } from '../types/quiz'

export type Screen = 'idle' | 'question' | 'feedback' | 'result' | 'leaderboard'

export interface QuizState {
  screen: Screen
  /** As 10 perguntas da partida. */
  questions: Question[]
  currentIndex: number
  answers: AnswerRecord[]
  score: number
  /** Tela para onde o BACK do leaderboard volta. */
  previousScreen: 'idle' | 'result' | null
  /** Evita salvar a mesma partida duas vezes no ranking. */
  submittedEntryId: string | null
}

export type QuizAction =
  | { type: 'START'; questions: Question[] }
  | { type: 'ANSWER'; answer: boolean; timeRemaining: number }
  | { type: 'TIMEOUT' }
  | { type: 'NEXT' }
  | { type: 'RESTART'; questions: Question[] }
  | { type: 'HOME' }
  | { type: 'SHOW_LEADERBOARD' }
  | { type: 'BACK' }
  | { type: 'SCORE_SUBMITTED'; entryId: string }

export const initialState: QuizState = {
  screen: 'idle',
  questions: [],
  currentIndex: 0,
  answers: [],
  score: 0,
  previousScreen: null,
  submittedEntryId: null,
}

function record(state: QuizState, userAnswer: boolean | null, timeRemaining: number): QuizState {
  const question = state.questions[state.currentIndex]
  if (!question) return state
  const correct = userAnswer !== null && userAnswer === question.answer
  const points = calcPoints(correct, timeRemaining)
  const answer: AnswerRecord = {
    questionId: question.id,
    userAnswer,
    correct,
    timeRemaining,
    points,
  }
  return {
    ...state,
    screen: 'feedback',
    answers: [...state.answers, answer],
    score: state.score + points,
  }
}

export function quizReducer(state: QuizState, action: QuizAction): QuizState {
  switch (action.type) {
    case 'START':
    case 'RESTART':
      if (action.questions.length === 0) return state
      return { ...initialState, screen: 'question', questions: action.questions }

    case 'ANSWER':
      if (state.screen !== 'question') return state
      return record(state, action.answer, action.timeRemaining)

    case 'TIMEOUT':
      if (state.screen !== 'question') return state
      return record(state, null, 0)

    case 'NEXT': {
      if (state.screen !== 'feedback') return state
      const next = state.currentIndex + 1
      if (next >= state.questions.length) return { ...state, screen: 'result' }
      return { ...state, screen: 'question', currentIndex: next }
    }

    case 'HOME':
      return initialState

    case 'SHOW_LEADERBOARD':
      if (state.screen !== 'idle' && state.screen !== 'result') return state
      return { ...state, screen: 'leaderboard', previousScreen: state.screen }

    case 'BACK':
      if (state.screen !== 'leaderboard') return state
      return { ...state, screen: state.previousScreen ?? 'idle', previousScreen: null }

    case 'SCORE_SUBMITTED': {
      // Aceito no resultado ou no ranking aberto a partir dele (o envio pode terminar
      // depois que o jogador abriu o ranking). A partida é a mesma nos dois casos.
      const sameMatch =
        state.screen === 'result' ||
        (state.screen === 'leaderboard' && state.previousScreen === 'result')
      if (!sameMatch || state.submittedEntryId) return state
      return { ...state, submittedEntryId: action.entryId }
    }

    default:
      return state
  }
}

export function currentQuestion(state: QuizState): Question | undefined {
  return state.questions[state.currentIndex]
}

export function lastAnswer(state: QuizState): AnswerRecord | undefined {
  return state.answers[state.answers.length - 1]
}
