import { makeQuestion } from '../test/factories'
import { calcPoints, countCorrect, levelBreakdown, resultMessage } from './scoring'

describe('calcPoints', () => {
  it('acerto com 20 s restantes vale 150', () => expect(calcPoints(true, 20)).toBe(150))
  it('acerto com 0 s restantes vale 100', () => expect(calcPoints(true, 0)).toBe(100))
  it('acerto com 10 s restantes vale 125', () => expect(calcPoints(true, 10)).toBe(125))
  it('arredonda o bônus', () => expect(calcPoints(true, 14.3)).toBe(136))
  it('limita o tempo ao intervalo 0..20', () => {
    expect(calcPoints(true, 25)).toBe(150)
    expect(calcPoints(true, -3)).toBe(100)
  })
  it('erro vale 0', () => expect(calcPoints(false, 20)).toBe(0))
})

describe('resultMessage', () => {
  it.each([
    [0, 'Bom começo'],
    [4, 'Bom começo'],
    [5, 'Mandou bem'],
    [7, 'Mandou bem'],
    [8, 'Excelente'],
    [9, 'Excelente'],
    [10, 'Perfeito'],
  ])('%i acertos → %s', (n, expected) => expect(resultMessage(n)).toContain(expected))
})

describe('levelBreakdown', () => {
  it('conta acertos e total por nível', () => {
    const qs = [
      makeQuestion({ id: 'a', level: 'iniciante' }),
      makeQuestion({ id: 'b', level: 'avancado' }),
      makeQuestion({ id: 'c', level: 'avancado' }),
    ]
    const answers = [
      { questionId: 'a', userAnswer: true, correct: true, timeRemaining: 5, points: 113 },
      { questionId: 'b', userAnswer: false, correct: false, timeRemaining: 5, points: 0 },
      { questionId: 'c', userAnswer: null, correct: false, timeRemaining: 0, points: 0 },
    ]
    expect(levelBreakdown(qs, answers)).toEqual({
      iniciante: { correct: 1, total: 1 },
      intermediario: { correct: 0, total: 0 },
      avancado: { correct: 0, total: 2 },
    })
    expect(countCorrect(answers)).toBe(1)
  })
})
