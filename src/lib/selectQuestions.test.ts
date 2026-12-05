import { makeBank, makeQuestion, seededRng } from '../test/factories'
import { selectQuestions, shuffle } from './selectQuestions'

describe('selectQuestions', () => {
  const bank = makeBank(12)

  it('retorna 10 perguntas sem IDs duplicados', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const picked = selectQuestions(bank, { rng: seededRng(seed) })
      expect(picked).toHaveLength(10)
      expect(new Set(picked.map((q) => q.id)).size).toBe(10)
    }
  })

  it('respeita a cota 3/4/3 por nível', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const picked = selectQuestions(bank, { rng: seededRng(seed) })
      const count = (l: string) => picked.filter((q) => q.level === l).length
      expect([count('iniciante'), count('intermediario'), count('avancado')]).toEqual([3, 4, 3])
    }
  })

  it('mantém entre 4 e 6 respostas Verdadeiro', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const trues = selectQuestions(bank, { rng: seededRng(seed) }).filter((q) => q.answer).length
      expect(trues).toBeGreaterThanOrEqual(4)
      expect(trues).toBeLessThanOrEqual(6)
    }
  })

  it('mistura os níveis (não devolve agrupado por nível)', () => {
    const orders = new Set<string>()
    for (let seed = 1; seed <= 20; seed++) {
      orders.add(
        selectQuestions(bank, { rng: seededRng(seed) })
          .map((q) => q.level[0])
          .join(''),
      )
    }
    expect(orders.size).toBeGreaterThan(1)
  })

  it('prioriza perguntas que não estão em recentIds', () => {
    const recentIds = [
      ...bank.filter((q) => q.level === 'iniciante').slice(0, 9),
      ...bank.filter((q) => q.level === 'intermediario').slice(0, 8),
      ...bank.filter((q) => q.level === 'avancado').slice(0, 9),
    ].map((q) => q.id)
    for (let seed = 1; seed <= 30; seed++) {
      const picked = selectQuestions(bank, { recentIds, rng: seededRng(seed) })
      expect(picked.some((q) => recentIds.includes(q.id))).toBe(false)
    }
  })

  it('completa com perguntas recentes quando faltam inéditas', () => {
    const recentIds = bank.map((q) => q.id)
    expect(selectQuestions(bank, { recentIds, rng: seededRng(7) })).toHaveLength(10)
  })

  it('funciona com banco pequeno (devolve o que houver)', () => {
    const small = [
      makeQuestion({ level: 'iniciante' }),
      makeQuestion({ level: 'intermediario', answer: false }),
    ]
    expect(selectQuestions(small)).toHaveLength(2)
  })

  it('o banco provisório/real permite montar a partida', async () => {
    const { default: real } = await import('../data/questions.json')
    expect(selectQuestions(real as never)).toHaveLength(10)
  })
})

describe('shuffle', () => {
  it('não altera o array original e preserva os elementos', () => {
    const input = [1, 2, 3, 4, 5]
    const out = shuffle(input, seededRng(3))
    expect(input).toEqual([1, 2, 3, 4, 5])
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5])
  })
})
