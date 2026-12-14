import { answerLabel, formatNumber, formatRelative } from './format'

describe('formatRelative', () => {
  const now = new Date('2026-12-14T12:00:00Z')
  const ago = (sec: number) => new Date(now.getTime() - sec * 1000)

  it('menos de 1 minuto → "agora"', () => expect(formatRelative(ago(30), now)).toBe('agora'))
  it('minutos, horas e dias no passado', () => {
    expect(formatRelative(ago(5 * 60), now)).toBe('há 5 minutos')
    expect(formatRelative(ago(3 * 3600), now)).toBe('há 3 horas')
    expect(formatRelative(ago(4 * 86400), now)).toBe('há 4 dias')
  })
  it('data no futuro (relógio adiantado/atrasado) → "agora"', () => {
    expect(formatRelative(ago(-120), now)).toBe('agora')
    expect(formatRelative(ago(-3 * 86400), now)).toBe('agora')
  })
})

describe('format', () => {
  it('formata números no padrão pt-BR', () => expect(formatNumber(1204)).toBe('1.204'))
  it('rótulo da resposta', () => {
    expect(answerLabel(true)).toBe('Verdadeiro')
    expect(answerLabel(false)).toBe('Falso')
  })
})
