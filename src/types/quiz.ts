export const LEVELS = ['iniciante', 'intermediario', 'avancado'] as const
export type Level = (typeof LEVELS)[number]

export const CATEGORIES = ['negocio', 'uso-basico', 'avancado', 'automacao'] as const
export type Category = (typeof CATEGORIES)[number]

export const LEVEL_LABELS: Record<Level, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
}

export const CATEGORY_LABELS: Record<Category, string> = {
  negocio: 'Negócio e conceitos',
  'uso-basico': 'Uso básico',
  avancado: 'Recursos avançados',
  automacao: 'Automação e SDK',
}

export interface Question {
  id: string
  level: Level
  category: Category
  /** Afirmação, máx. 200 caracteres. */
  statement: string
  /** true = Verdadeiro */
  answer: boolean
  /** 1 a 3 frases, máx. 300 caracteres. */
  explanation: string
  /** Link da documentação oficial. */
  sourceUrl: string
}

export interface AnswerRecord {
  questionId: string
  /** null = tempo esgotado */
  userAnswer: boolean | null
  correct: boolean
  /** Segundos restantes no momento da resposta. */
  timeRemaining: number
  points: number
}
