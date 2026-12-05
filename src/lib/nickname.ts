import { BLOCK_ANYWHERE, BLOCK_WHOLE_WORD } from './nicknameBlocklist'

export const NICKNAME_MIN = 3
export const NICKNAME_MAX = 20
/**
 * Letras (inclusive acentuadas latinas), números, espaço, "_", "-" e ".".
 * Espelho exato do check `scores_nickname_chars` em supabase/migrations/0001_leaderboard.sql.
 */
export const NICKNAME_PATTERN = /^[A-Za-z0-9À-ÖØ-öø-ÿ _.-]+$/u

const LEET: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
}

/** Minúsculas e sem acento. */
function stripAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/** Minúsculas, sem acento e com "leet speak" convertido (P0RR4 → porra). */
export function normalizeNickname(value: string): string {
  return stripAccents(value).replace(/[013457@$]/g, (c) => LEET[c] ?? c)
}

const words = (value: string) => value.split(/[^a-z]+/).filter(Boolean)

export function containsBlockedTerm(value: string): boolean {
  const plain = stripAccents(value)
  const leet = normalizeNickname(value)
  const lettersOnly = leet.replace(/[^a-z]/g, '')
  // Palavras separadas por números ("puta123") e também lidas em leet ("pu7a").
  const tokens = new Set([...words(plain), ...words(leet)])
  return (
    BLOCK_ANYWHERE.some((term) => lettersOnly.includes(term)) ||
    BLOCK_WHOLE_WORD.some((term) => tokens.has(term))
  )
}

export type NicknameValidation = { ok: true; value: string } | { ok: false; error: string }

export function validateNickname(value: string): NicknameValidation {
  if (value.trim().length === 0) return { ok: false, error: 'Digite um nickname.' }
  if (value !== value.trim()) return { ok: false, error: 'Remova os espaços do início e do fim.' }
  const length = [...value].length
  if (length < NICKNAME_MIN)
    return { ok: false, error: `Use pelo menos ${NICKNAME_MIN} caracteres.` }
  if (length > NICKNAME_MAX)
    return { ok: false, error: `Use no máximo ${NICKNAME_MAX} caracteres.` }
  if (!NICKNAME_PATTERN.test(value))
    return { ok: false, error: 'Use apenas letras, números, espaço, _, - e .' }
  if (containsBlockedTerm(value)) return { ok: false, error: 'Escolha outro nickname, por favor.' }
  return { ok: true, value }
}
