import { useEffect, useRef } from 'react'
import { answerLabel } from '../lib/format'
import type { AnswerRecord, Question } from '../types/quiz'
import { btnPrimary, link } from './ui'

interface Props {
  question: Question
  answer: AnswerRecord
  isLast: boolean
  onNext: () => void
  onLearnMore?: (questionId: string) => void
}

function DocLink({
  question,
  onLearnMore,
  compact,
}: Pick<Props, 'question' | 'onLearnMore'> & { compact?: boolean }) {
  return (
    <a
      href={question.sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={link}
      onClick={() => onLearnMore?.(question.id)}
    >
      📖 {compact ? 'Documentação' : 'Saiba mais na documentação'} <span aria-hidden="true">↗</span>
      <span className="sr-only"> (abre em nova aba)</span>
    </a>
  )
}

export function FeedbackPanel({ question, answer, isLast, onNext, onLearnMore }: Props) {
  const nextRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    nextRef.current?.focus()
  }, [question.id])

  const timedOut = answer.userAnswer === null
  const variant = answer.correct ? 'correct' : timedOut ? 'timeout' : 'wrong'

  const nextButton = (
    <div className="mt-5 flex justify-end">
      <button ref={nextRef} type="button" className={btnPrimary} onClick={onNext}>
        {isLast ? 'Ver resultado' : 'Próxima'} <span aria-hidden="true">→</span>
      </button>
    </div>
  )

  if (variant === 'correct') {
    return (
      <div
        className="mt-6 rounded-2xl border border-success/40 bg-success/10 p-5"
        role="status"
        aria-live="polite"
        data-testid="feedback"
        data-variant="correct"
      >
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold text-success">✓ Você acertou!</h2>
          <span className="tabular font-bold text-success">+{answer.points} pts</span>
        </div>
        <p className="mt-2 text-sm text-text-muted">
          {question.explanation} <DocLink question={question} onLearnMore={onLearnMore} compact />
        </p>
        {nextButton}
      </div>
    )
  }

  const tone = variant === 'timeout' ? 'warning' : 'error'
  return (
    <div
      className={`mt-6 rounded-2xl border p-5 ${tone === 'warning' ? 'border-warning/40 bg-warning/10' : 'border-error/40 bg-error/10'}`}
      role="status"
      aria-live="polite"
      data-testid="feedback"
      data-variant={variant}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={`text-lg font-bold ${tone === 'warning' ? 'text-warning' : 'text-error'}`}>
          {variant === 'timeout' ? '⏱ Tempo esgotado' : '✗ Não foi dessa vez'}
        </h2>
        <span className="tabular font-bold text-text-muted">+0 pts</span>
      </div>

      {variant === 'wrong' && answer.userAnswer !== null && (
        <p className="mt-3 text-sm text-text-muted">
          Você respondeu:{' '}
          <strong className="uppercase text-text">{answerLabel(answer.userAnswer)}</strong>
        </p>
      )}

      <p className="mt-3 rounded-xl border-2 border-accent bg-surface px-4 py-3 text-lg font-bold">
        ✓ Resposta correta:{' '}
        <span className="uppercase text-accent">{answerLabel(question.answer)}</span>
      </p>

      <h3 className="mt-4 font-semibold">Por quê?</h3>
      <p className="mt-1 text-text">{question.explanation}</p>
      <p className="mt-3">
        <DocLink question={question} onLearnMore={onLearnMore} />
      </p>
      {nextButton}
    </div>
  )
}
