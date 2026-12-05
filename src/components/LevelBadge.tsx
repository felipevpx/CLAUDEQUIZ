import { CATEGORY_LABELS, LEVEL_LABELS, type Category, type Level } from '../types/quiz'

const LEVEL_CLASSES: Record<Level, string> = {
  iniciante: 'text-level-iniciante border-level-iniciante/40 bg-level-iniciante/10',
  intermediario: 'text-level-intermediario border-level-intermediario/40 bg-level-intermediario/10',
  avancado: 'text-level-avancado border-level-avancado/40 bg-level-avancado/10',
}

const badge = 'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold'

export function LevelBadge({ level }: { level: Level }) {
  return <span className={`${badge} ${LEVEL_CLASSES[level]}`}>{LEVEL_LABELS[level]}</span>
}

export function CategoryBadge({ category }: { category: Category }) {
  return (
    <span className={`${badge} border-border bg-surface-2 text-text-muted`}>
      {CATEGORY_LABELS[category]}
    </span>
  )
}
