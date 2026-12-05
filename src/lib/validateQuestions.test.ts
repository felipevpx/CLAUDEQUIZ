import bank from '../data/questions.json'
import { makeBank, makeQuestion } from '../test/factories'
import { validateQuestions } from './validateQuestions'

describe('validateQuestions: banco real (src/data/questions.json)', () => {
  it('passa em todas as regras do PRD §6.5', () => {
    expect(validateQuestions(bank)).toEqual([])
  })
})

describe('validateQuestions: regras', () => {
  const valid = makeBank(10)

  it('aceita um banco válido', () => expect(validateQuestions(valid)).toEqual([]))

  it('rejeita não-array', () => expect(validateQuestions({})).toHaveLength(1))

  it('detecta id duplicado', () => {
    const errors = validateQuestions([...valid, { ...valid[0] }])
    expect(errors.some((e) => e.includes('duplicado'))).toBe(true)
  })

  it('detecta campo vazio ou ausente', () => {
    const errors = validateQuestions([...valid, makeQuestion({ id: 'x1', explanation: '  ' })])
    expect(errors.some((e) => e.includes('"explanation"'))).toBe(true)
  })

  it('detecta level e category inválidos', () => {
    const bad = { ...makeQuestion({ id: 'x2' }), level: 'expert', category: 'misc' }
    const errors = validateQuestions([...valid, bad])
    expect(errors.some((e) => e.includes('level inválido'))).toBe(true)
    expect(errors.some((e) => e.includes('category inválida'))).toBe(true)
  })

  it('detecta textos longos demais', () => {
    const errors = validateQuestions([
      ...valid,
      makeQuestion({ id: 'x3', statement: 'a'.repeat(201), explanation: 'b'.repeat(301) }),
    ])
    expect(errors.some((e) => e.includes('statement com 201'))).toBe(true)
    expect(errors.some((e) => e.includes('explanation com 301'))).toBe(true)
  })

  it('exige sourceUrl https', () => {
    const errors = validateQuestions([
      ...valid,
      makeQuestion({ id: 'x4', sourceUrl: 'http://example.com' }),
    ])
    expect(errors.some((e) => e.includes('sourceUrl'))).toBe(true)
  })

  it('exige no mínimo 10 perguntas por nível', () => {
    const errors = validateQuestions(
      valid
        .filter((q) => q.level !== 'avancado')
        .concat(valid.filter((q) => q.level === 'avancado').slice(0, 9)),
    )
    expect(errors.some((e) => e.includes('avancado: 9 perguntas'))).toBe(true)
  })

  it('exige 40% a 60% de Verdadeiras por nível', () => {
    const skewed = valid.map((q) => (q.level === 'iniciante' ? { ...q, answer: true } : q))
    expect(validateQuestions(skewed).some((e) => e.includes('iniciante: 100%'))).toBe(true)
  })
})
