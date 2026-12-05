import { answerLabel } from '../lib/format'
import type { AnswerRecord, Question } from '../types/quiz'
import { LevelBadge } from './LevelBadge'
import { link } from './ui'

interface Props {
  questions: Question[]
  answers: AnswerRecord[]
}

export function ReviewList({ questions, answers }: Props) {
  const byId = new Map(answers.map((a) => [a.questionId, a]))
  return (
    <details className="group mt-6 rounded-2xl border border-border bg-surface-2/50">
      <summary className="cursor-pointer list-none rounded-2xl px-5 py-4 font-semibold">
        <span className="inline-block transition-transform group-open:rotate-90" aria-hidden="true">
          ▸
        </span>{' '}
        Revisar respostas
      </summary>
      <ol className="space-y-4 px-5 pb-5">
        {questions.map((q, i) => {
          const a = byId.get(q.id)
          const status = !a || a.userAnswer === null ? 'timeout' : a.correct ? 'correct' : 'wrong'
          return (
            <li key={q.id} className="rounded-xl border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="tabular font-bold text-text-muted">{i + 1}.</span>
                <LevelBadge level={q.level} />
                <span
                  className={`font-semibold ${status === 'correct' ? 'text-success' : status === 'wrong' ? 'text-error' : 'text-warning'}`}
                >
                  {status === 'correct'
                    ? '✓ Acertou'
                    : status === 'wrong'
                      ? '✗ Errou'
                      : '⏱ Tempo esgotado'}
                </span>
                {a && a.points > 0 && (
                  <span className="tabular text-text-muted">+{a.points} pts</span>
                )}
              </div>
              <p className="mt-2 font-medium">{q.statement}</p>
              <p className="mt-2 text-sm text-text-muted">
                Sua resposta:{' '}
                <strong className="text-text">
                  {a?.userAnswer == null ? 'sem resposta' : answerLabel(a.userAnswer)}
                </strong>
                {' · '}Correta: <strong className="text-accent">{answerLabel(q.answer)}</strong>
              </p>
              <p className="mt-2 text-sm">{q.explanation}</p>
              <a
                href={q.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`${link} mt-2 inline-block text-sm`}
              >
                Documentação ↗<span className="sr-only"> (abre em nova aba)</span>
              </a>
            </li>
          )
        })}
      </ol>
    </details>
  )
}
