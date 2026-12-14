const numberFormat = new Intl.NumberFormat('pt-BR')

export const formatNumber = (n: number): string => numberFormat.format(n)

export const answerLabel = (answer: boolean): string => (answer ? 'Verdadeiro' : 'Falso')

const relative = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })

/**
 * "há 2 dias", "há 5 minutos", "agora". Datas no futuro (relógio do aparelho atrasado
 * em relação ao servidor) também aparecem como "agora".
 */
export function formatRelative(date: Date, now: Date = new Date()): string {
  const diffSec = Math.round((date.getTime() - now.getTime()) / 1000)
  if (diffSec > -60) return 'agora'
  const abs = Math.abs(diffSec)
  if (abs < 3600) return relative.format(Math.round(diffSec / 60), 'minute')
  if (abs < 86400) return relative.format(Math.round(diffSec / 3600), 'hour')
  if (abs < 86400 * 30) return relative.format(Math.round(diffSec / 86400), 'day')
  if (abs < 86400 * 365) return relative.format(Math.round(diffSec / (86400 * 30)), 'month')
  return relative.format(Math.round(diffSec / (86400 * 365)), 'year')
}
