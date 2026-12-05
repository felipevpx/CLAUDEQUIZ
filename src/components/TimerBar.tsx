export const WARNING_SECONDS = 5

interface Props {
  timeRemaining: number
  total: number
}

export function TimerBar({ timeRemaining, total }: Props) {
  const pct = Math.max(0, Math.min(100, (timeRemaining / total) * 100))
  const seconds = Math.ceil(timeRemaining)
  const warning = timeRemaining <= WARNING_SECONDS
  const color = warning ? 'bg-warning' : 'bg-accent'

  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="text-lg">
        ⏱
      </span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div
          className={`h-full rounded-full ${color} transition-[width] duration-100 ease-linear`}
          style={{ width: `${pct}%` }}
          data-testid="timer-fill"
        />
      </div>
      <span
        className={`tabular w-10 text-right font-semibold ${warning ? 'text-warning' : 'text-text'}`}
        aria-label={`${seconds} segundos restantes`}
        data-testid="timer-seconds"
      >
        {seconds}s
      </span>
      {/* Anúncio único para leitores de tela: o texto não muda nos últimos 5 s. */}
      <span className="sr-only" aria-live="polite">
        {warning && timeRemaining > 0 ? 'Restam 5 segundos' : ''}
      </span>
    </div>
  )
}
