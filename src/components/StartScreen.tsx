import { btnPrimary, btnSecondary, card } from './ui'

interface Props {
  onStart: () => void
  onShowLeaderboard?: () => void
}

const RULES = [
  ['10', 'afirmações por partida'],
  ['V/F', 'verdadeiro ou falso'],
  ['20 s', 'por pergunta, com bônus por velocidade'],
  ['3', 'níveis misturados: do negócio ao avançado'],
]

export function StartScreen({ onStart, onShowLeaderboard }: Props) {
  return (
    <section
      className={`${card} shadow-[0_0_24px_rgba(217,119,87,0.15)]`}
      aria-labelledby="start-title"
    >
      <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-accent">
        Verdadeiro ou falso?
      </p>
      <h1 id="start-title" className="text-3xl font-extrabold leading-tight sm:text-4xl">
        Quiz Claude Code
      </h1>
      <p className="mt-3 text-lg text-text-muted">
        Teste o que você sabe sobre o Claude Code: do básico ao avançado.
      </p>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {RULES.map(([big, small]) => (
          <li key={big} className="flex items-center gap-3 rounded-xl bg-surface-2 px-4 py-3">
            <span className="tabular min-w-12 text-xl font-bold text-accent">{big}</span>
            <span className="text-sm text-text-muted">{small}</span>
          </li>
        ))}
      </ul>

      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <button type="button" className={`${btnPrimary} sm:flex-1`} onClick={onStart} autoFocus>
          Começar
        </button>
        {onShowLeaderboard && (
          <button type="button" className={btnSecondary} onClick={onShowLeaderboard}>
            🏆 Ver ranking
          </button>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-text-muted sm:text-left">
        Dica: use as teclas <kbd className="rounded bg-surface-2 px-1.5 py-0.5">V</kbd> e{' '}
        <kbd className="rounded bg-surface-2 px-1.5 py-0.5">F</kbd> para responder.
      </p>
    </section>
  )
}
