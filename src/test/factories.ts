import type { Category, Level, Question } from '../types/quiz'

let seq = 0

export function makeQuestion(overrides: Partial<Question> = {}): Question {
  seq += 1
  return {
    id: `t${seq}`,
    level: 'iniciante' as Level,
    category: 'negocio' as Category,
    statement: `Afirmação ${seq}`,
    answer: true,
    explanation: `Explicação ${seq}`,
    sourceUrl: 'https://code.claude.com/docs/en/overview',
    ...overrides,
  }
}

/** Banco com `perLevel` perguntas por nível, metade verdadeira. */
export function makeBank(perLevel = 12): Question[] {
  const levels: Level[] = ['iniciante', 'intermediario', 'avancado']
  return levels.flatMap((level) =>
    Array.from({ length: perLevel }, (_, i) =>
      makeQuestion({ id: `${level}-${i}`, level, answer: i % 2 === 0 }),
    ),
  )
}

/** RNG determinístico (mulberry32) para testes reprodutíveis. */
export function seededRng(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
