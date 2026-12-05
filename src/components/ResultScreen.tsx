import { useEffect, useRef, type ReactNode } from 'react'
import { formatNumber } from '../lib/format'
import { countCorrect, levelBreakdown, resultMessage } from '../lib/scoring'
import { LEVEL_LABELS, LEVELS, type AnswerRecord, type Question } from '../types/quiz'
import { ReviewList } from './ReviewList'
import { btnPrimary, btnSecondary, card } from './ui'

interface Props {
  questions: Question[]
  answers: AnswerRecord[]
  score: number
  bestScore: number
  isNewRecord: boolean
  onRestart: () => void
  onHome: () => void
  onShowLeaderboard?: () => void
  /** Bloco "Salvar no ranking" (RF-09). */
  saveScoreSlot?: ReactNode
}

export function ResultScreen({
  questions,
  answers,
  score,
  bestScore,
  isNewRecord,
  onRestart,
  onHome,
  onShowLeaderboard,
  saveScoreSlot,
}: Props) {
  const correct = countCorrect(answers)
  const breakdown = levelBreakdown(questions, answers)
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus(), [])

  return (
    <section className={card} aria-labelledby="result-title">
      <div className="text-center">
        <h1
          id="result-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-3xl font-extrabold outline-none"
        >
          Você fez <span className="tabular text-accent">{formatNumber(score)}</span> pontos
        </h1>
        <p className="tabular mt-2 text-lg text-text-muted">
          {correct} de {questions.length} acertos
        </p>
        <p className="mt-3 text-lg font-medium">“{resultMessage(correct)}”</p>
      </div>

      <dl className="mt-6 space-y-3">
        {LEVELS.map((level) => {
          const { correct: c, total } = breakdown[level]
          if (total === 0) return null
          return (
            <div key={level} className="grid grid-cols-[8.5rem_1fr_3rem] items-center gap-3">
              <dt className="text-sm text-text-muted">{LEVEL_LABELS[level]}</dt>
              <dd className="flex gap-1" aria-hidden="true">
                {Array.from({ length: total }, (_, i) => (
                  <span
                    key={i}
                    className={`h-3 flex-1 rounded-sm ${i < c ? 'bg-accent' : 'bg-surface-2'}`}
                  />
                ))}
              </dd>
              <dd className="tabular text-right font-semibold">
                {c}/{total}
              </dd>
            </div>
          )
        })}
      </dl>

      <p className="mt-6 text-center text-sm text-text-muted">
        {isNewRecord ? (
          <strong className="text-accent">🎉 Novo recorde!</strong>
        ) : (
          <>
            Recorde:{' '}
            <span className="tabular font-semibold text-text">{formatNumber(bestScore)}</span>
          </>
        )}
      </p>

      {saveScoreSlot}

      <ReviewList questions={questions} answers={answers} />

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button type="button" className={`${btnPrimary} sm:flex-1`} onClick={onRestart}>
          Jogar novamente
        </button>
        {onShowLeaderboard && (
          <button type="button" className={btnSecondary} onClick={onShowLeaderboard}>
            🏆 Ranking
          </button>
        )}
        <button type="button" className={btnSecondary} onClick={onHome}>
          Início
        </button>
      </div>
    </section>
  )
}
