import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  fetchLeaderboard,
  friendlyMessage,
  getEntry,
  type LeaderboardEntry,
  type LeaderboardTab,
} from '../lib/leaderboard'
import { LeaderboardTable } from './LeaderboardTable'
import { btnSecondary, card } from './ui'

interface Props {
  /** Entrada recém-salva pelo usuário, destacada na tabela. */
  highlightId?: string | null
  onBack: () => void
  onTabView?: (tab: LeaderboardTab) => void
}

type Load =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; entries: LeaderboardEntry[]; pinned: LeaderboardEntry | null }

const TABS: Array<{ id: LeaderboardTab; label: string }> = [
  { id: 'all', label: 'Geral' },
  { id: 'week', label: 'Últimos 7 dias' },
]

export function LeaderboardScreen({ highlightId, onBack, onTabView }: Props) {
  const [tab, setTab] = useState<LeaderboardTab>('all')
  const [load, setLoad] = useState<Load>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const tabRefs = useRef<Partial<Record<LeaderboardTab, HTMLButtonElement | null>>>({})

  useEffect(() => headingRef.current?.focus(), [])

  useEffect(() => {
    onTabView?.(tab)
  }, [tab, onTabView])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const entries = await fetchLeaderboard(tab)
        let pinned: LeaderboardEntry | null = null
        if (highlightId && !entries.some((e) => e.id === highlightId)) {
          pinned = await getEntry(highlightId, tab).catch(() => null)
        }
        if (!cancelled) setLoad({ status: 'ready', entries, pinned })
      } catch (err) {
        if (!cancelled) setLoad({ status: 'error', message: friendlyMessage(err, 'load') })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [tab, highlightId, attempt])

  // O estado de carregamento é definido no evento que dispara a nova consulta.
  const retry = useCallback(() => {
    setLoad({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  const selectTab = useCallback(
    (next: LeaderboardTab) => {
      if (next === tab) return
      setLoad({ status: 'loading' })
      setTab(next)
    },
    [tab],
  )

  // Padrão WAI-ARIA de abas: setas/Home/End movem o foco e ativam a aba;
  // só a aba ativa fica na ordem do Tab (roving tabindex).
  const onTabKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      const index = TABS.findIndex((t) => t.id === tab)
      const last = TABS.length - 1
      const target =
        e.key === 'ArrowRight'
          ? index === last
            ? 0
            : index + 1
          : e.key === 'ArrowLeft'
            ? index === 0
              ? last
              : index - 1
            : e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? last
                : null
      if (target === null) return
      e.preventDefault()
      const next = TABS[target].id
      selectTab(next)
      tabRefs.current[next]?.focus()
    },
    [tab, selectTab],
  )

  return (
    <section className={card} aria-labelledby="leaderboard-title">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-11 rounded-lg px-2 font-semibold text-text-muted hover:text-text"
        >
          ← Voltar
        </button>
        <h1
          id="leaderboard-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-extrabold outline-none"
        >
          🏆 Ranking global
        </h1>
      </div>

      <div
        role="tablist"
        aria-label="Período do ranking"
        className="mt-5 flex gap-2 rounded-xl bg-surface-2 p-1"
        onKeyDown={onTabKeyDown}
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[t.id] = el
            }}
            id={`leaderboard-tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls="leaderboard-panel"
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => selectTab(t.id)}
            className={`min-h-11 flex-1 rounded-lg px-3 text-sm font-semibold transition-colors ${
              tab === t.id ? 'bg-accent text-on-accent' : 'text-text-muted hover:text-text'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        id="leaderboard-panel"
        role="tabpanel"
        aria-labelledby={`leaderboard-tab-${tab}`}
        className="mt-5"
        aria-busy={load.status === 'loading'}
      >
        {load.status === 'loading' && (
          <div className="space-y-2" data-testid="leaderboard-skeleton">
            <span className="sr-only">Carregando ranking…</span>
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-9 animate-pulse rounded-lg bg-surface-2" />
            ))}
          </div>
        )}

        {load.status === 'error' && (
          <div className="py-8 text-center" role="alert">
            <p className="text-text-muted">{load.message}</p>
            <button type="button" className={`${btnSecondary} mt-4`} onClick={retry}>
              Tentar de novo
            </button>
          </div>
        )}

        {load.status === 'ready' && load.entries.length === 0 && (
          <p className="py-10 text-center text-lg text-text-muted">Seja o primeiro do ranking!</p>
        )}

        {load.status === 'ready' && load.entries.length > 0 && (
          <LeaderboardTable entries={load.entries} highlightId={highlightId} pinned={load.pinned} />
        )}
      </div>
    </section>
  )
}
