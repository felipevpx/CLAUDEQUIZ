import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts'
import { useTimer } from '../hooks/useTimer'
import { formatNumber } from '../lib/format'
import { TIME_LIMIT_SECONDS } from '../lib/scoring'
import type { AnswerRecord, Question } from '../types/quiz'
import { FeedbackPanel } from './FeedbackPanel'
import { CategoryBadge, LevelBadge } from './LevelBadge'
import { TimerBar } from './TimerBar'
import { card } from './ui'

interface Props {
  question: Question
  index: number
  total: number
  score: number
  /** Presente quando a pergunta já foi respondida (tela de feedback). */
  answer?: AnswerRecord
  onAnswer: (answer: boolean, timeRemaining: number) => void
  onTimeout: () => void
  onNext: () => void
  onLearnMore?: (questionId: string) => void
}

export function QuestionScreen({
  question,
  index,
  total,
  score,
  answer,
  onAnswer,
  onTimeout,
  onNext,
  onLearnMore,
}: Props) {
  const answered = answer !== undefined
  const { timeRemaining, start, stop, reset } = useTimer({
    duration: TIME_LIMIT_SECONDS,
    onExpire: onTimeout,
  })

  const headingRef = useRef<HTMLHeadingElement>(null)

  // Nova pergunta: reinicia o timer e leva o foco ao enunciado.
  useEffect(() => {
    if (answered) return
    reset()
    start()
    headingRef.current?.focus()
  }, [question.id, answered, reset, start])

  const handleAnswer = useCallback(
    (value: boolean) => {
      if (answered) return
      onAnswer(value, stop())
    },
    [answered, onAnswer, stop],
  )

  const shortcuts = useMemo(
    () =>
      answered ? { enter: onNext } : { v: () => handleAnswer(true), f: () => handleAnswer(false) },
    [answered, handleAnswer, onNext],
  )
  useKeyboardShortcuts(shortcuts)

  const progress = ((index + (answered ? 1 : 0)) / total) * 100

  return (
    <section className={card} aria-labelledby="question-statement">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-text-muted">
          Pergunta <span className="tabular text-text">{index + 1}</span> de{' '}
          <span className="tabular">{total}</span>
        </span>
        <span className="tabular font-bold text-accent" aria-label={`Pontuação: ${score} pontos`}>
          ★ {formatNumber(score)} pts
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div
          className="h-full bg-accent transition-[width] duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <LevelBadge level={question.level} />
        <CategoryBadge category={question.category} />
      </div>

      <h1
        id="question-statement"
        ref={headingRef}
        tabIndex={-1}
        className="mt-4 text-xl font-semibold leading-snug outline-none sm:text-2xl"
      >
        {question.statement}
      </h1>

      <div className="mt-6">
        <TimerBar timeRemaining={timeRemaining} total={TIME_LIMIT_SECONDS} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <AnswerButton value={true} answer={answer} question={question} onClick={handleAnswer} />
        <AnswerButton value={false} answer={answer} question={question} onClick={handleAnswer} />
      </div>
      {!answered && (
        <p className="mt-3 text-center text-xs text-text-muted" aria-hidden="true">
          atalhos: V / F
        </p>
      )}

      {answer && (
        <FeedbackPanel
          question={question}
          answer={answer}
          isLast={index + 1 >= total}
          onNext={onNext}
          onLearnMore={onLearnMore}
        />
      )}
    </section>
  )
}

interface AnswerButtonProps {
  value: boolean
  question: Question
  answer?: AnswerRecord
  onClick: (value: boolean) => void
}

function AnswerButton({ value, question, answer, onClick }: AnswerButtonProps) {
  const label = value ? 'Verdadeiro' : 'Falso'
  const icon = value ? '✓' : '✗'
  let state = 'border-border bg-surface-2 hover:border-accent hover:bg-accent/10'
  let suffix = ''
  if (answer) {
    const isCorrect = question.answer === value
    const isChosen = answer.userAnswer === value
    if (isCorrect) {
      state = 'border-success bg-success/10'
      suffix = ' (resposta correta)'
    } else if (isChosen) {
      state = 'border-error bg-error/10'
      suffix = ' (sua resposta)'
    } else {
      state = 'border-border bg-surface-2 opacity-50'
    }
  }
  return (
    <button
      type="button"
      onClick={() => onClick(value)}
      disabled={answer !== undefined}
      aria-label={`${label}${suffix}`}
      className={`flex min-h-16 items-center justify-center gap-2 rounded-xl border-2 px-4 py-4 text-lg font-bold transition-colors disabled:cursor-default ${state}`}
    >
      <span aria-hidden="true">{icon}</span> {label}
      {answer && question.answer === value && (
        <span aria-hidden="true" className="text-success">
          ✓
        </span>
      )}
      {answer && answer.userAnswer === value && question.answer !== value && (
        <span aria-hidden="true" className="text-error">
          ✗
        </span>
      )}
    </button>
  )
}
