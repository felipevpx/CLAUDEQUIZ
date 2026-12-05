import { formatNumber, formatRelative } from '../lib/format'
import type { LeaderboardEntry } from '../lib/leaderboard'

const MEDALS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

interface Props {
  entries: LeaderboardEntry[]
  highlightId?: string | null
  /** Linha do usuário quando está fora da lista exibida. */
  pinned?: LeaderboardEntry | null
}

function Row({ entry, highlight }: { entry: LeaderboardEntry; highlight: boolean }) {
  const medal = MEDALS[entry.position]
  return (
    <tr
      className={
        highlight
          ? 'bg-accent/15 outline outline-1 -outline-offset-1 outline-accent'
          : 'even:bg-surface-2/50'
      }
      aria-current={highlight ? 'true' : undefined}
      data-testid={highlight ? 'my-row' : undefined}
    >
      <td className="tabular py-2.5 pl-3 pr-2 font-semibold">
        <span aria-hidden="true">{medal ?? ''}</span>
        <span className={medal ? 'ml-1' : 'ml-6'}>{entry.position}</span>
      </td>
      <td className="max-w-[9rem] truncate px-2 py-2.5 font-medium sm:max-w-none">
        {entry.nickname}
        {highlight && <span className="ml-1 text-xs text-accent">(você)</span>}
      </td>
      <td className="tabular px-2 py-2.5 text-right font-bold text-accent">
        {formatNumber(entry.score)}
      </td>
      <td className="tabular px-2 py-2.5 text-right text-text-muted">{entry.correctCount}/10</td>
      <td className="hidden px-2 py-2.5 pr-3 text-right text-xs text-text-muted sm:table-cell">
        {formatRelative(entry.createdAt)}
      </td>
    </tr>
  )
}

export function LeaderboardTable({ entries, highlightId, pinned }: Props) {
  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-text-muted">
          <th scope="col" className="py-2 pl-3 pr-2">
            #
          </th>
          <th scope="col" className="px-2 py-2">
            Nickname
          </th>
          <th scope="col" className="px-2 py-2 text-right">
            Pontos
          </th>
          <th scope="col" className="px-2 py-2 text-right">
            Acertos
          </th>
          <th scope="col" className="hidden px-2 py-2 pr-3 text-right sm:table-cell">
            Quando
          </th>
        </tr>
      </thead>
      <tbody>
        {entries.map((e) => (
          <Row key={e.id} entry={e} highlight={e.id === highlightId} />
        ))}
      </tbody>
      {pinned && (
        <tbody className="border-t-2 border-dashed border-border">
          <Row entry={pinned} highlight />
        </tbody>
      )}
    </table>
  )
}
