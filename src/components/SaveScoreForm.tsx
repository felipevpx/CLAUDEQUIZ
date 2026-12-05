import { useId, useState, type FormEvent } from 'react'
import { formatNumber } from '../lib/format'
import { countEntries, friendlyMessage, submitScore } from '../lib/leaderboard'
import { NICKNAME_MAX, validateNickname } from '../lib/nickname'
import { getNickname, setNickname } from '../lib/storage'
import { btnPrimary, btnSecondary } from './ui'

export interface Submission {
  entryId: string
  rank: number
  /** Total de entradas no ranking geral; ausente se a contagem falhar. */
  total?: number
}

interface Props {
  score: number
  correctCount: number
  /** Envio já feito nesta partida (o formulário mostra o resultado e não envia de novo). */
  submission: Submission | null
  onSubmitted: (submission: Submission) => void
  onShowLeaderboard: () => void
}

export function SaveScoreForm({
  score,
  correctCount,
  submission,
  onSubmitted,
  onShowLeaderboard,
}: Props) {
  const [nickname, setValue] = useState(getNickname)
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)
  const inputId = useId()
  const hintId = useId()
  const errorId = useId()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (submission || status === 'saving') return
    const result = validateNickname(nickname)
    if (!result.ok) {
      setStatus('error')
      setError(result.error)
      return
    }
    setStatus('saving')
    setError(null)
    try {
      const { id, rank } = await submitScore(result.value, score, correctCount)
      setNickname(result.value)
      const total = await countEntries('all').catch(() => undefined)
      setStatus('idle')
      onSubmitted({ entryId: id, rank, total })
    } catch (err) {
      setStatus('error')
      setError(friendlyMessage(err, 'save'))
    }
  }

  return (
    <section
      className="mt-6 rounded-2xl border border-border bg-surface-2/50 p-5"
      aria-labelledby={`${inputId}-title`}
    >
      <h2 id={`${inputId}-title`} className="font-semibold">
        Salvar no ranking global
      </h2>

      {submission ? (
        <div className="mt-3" role="status">
          <p className="text-lg">
            Você ficou em{' '}
            <strong className="tabular text-accent">#{formatNumber(submission.rank)}</strong>
            {submission.total ? (
              <>
                {' '}
                de <span className="tabular">{formatNumber(submission.total)}</span>
              </>
            ) : null}{' '}
            <span aria-hidden="true">🏆</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" className={btnPrimary} disabled>
              Salvo ✓
            </button>
            <button type="button" className={btnSecondary} onClick={onShowLeaderboard}>
              Ver no ranking
            </button>
          </div>
        </div>
      ) : (
        <form className="mt-3" onSubmit={handleSubmit} noValidate>
          <label htmlFor={inputId} className="text-sm text-text-muted">
            Nickname
          </label>
          <div className="mt-1 flex flex-col gap-3 sm:flex-row">
            <input
              id={inputId}
              type="text"
              value={nickname}
              onChange={(e) => {
                setValue(e.target.value)
                if (status === 'error') {
                  setStatus('idle')
                  setError(null)
                }
              }}
              maxLength={NICKNAME_MAX + 5}
              autoComplete="nickname"
              spellCheck={false}
              placeholder="ex.: dev_felino"
              aria-invalid={status === 'error'}
              aria-describedby={`${hintId}${error ? ` ${errorId}` : ''}`}
              disabled={status === 'saving'}
              className="min-h-12 flex-1 rounded-xl border border-border bg-surface px-4 text-text placeholder:text-text-muted/60 focus:border-accent"
            />
            <button type="submit" className={btnPrimary} disabled={status === 'saving'}>
              {status === 'saving' ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
          {error && (
            <p id={errorId} className="mt-2 text-sm font-medium text-error" role="alert">
              {error}
            </p>
          )}
          <p id={hintId} className="mt-2 text-xs text-text-muted">
            ⓘ Seu nickname e sua pontuação ficarão visíveis publicamente no ranking. Não use seu
            nome completo nem dados pessoais.
          </p>
        </form>
      )}
    </section>
  )
}
