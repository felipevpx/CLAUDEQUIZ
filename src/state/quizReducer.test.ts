import { makeQuestion } from '../test/factories'
import { initialState, quizReducer, type QuizState } from './quizReducer'

const questions = [
  makeQuestion({ id: 'q1', answer: true }),
  makeQuestion({ id: 'q2', answer: false }),
]

const started = () => quizReducer(initialState, { type: 'START', questions })

describe('quizReducer', () => {
  it('START vai para a primeira pergunta', () => {
    const s = started()
    expect(s.screen).toBe('question')
    expect(s.currentIndex).toBe(0)
    expect(s.questions).toBe(questions)
  })

  it('START sem perguntas não muda o estado', () => {
    expect(quizReducer(initialState, { type: 'START', questions: [] })).toBe(initialState)
  })

  it('ANSWER correto soma pontos e vai para o feedback', () => {
    const s = quizReducer(started(), { type: 'ANSWER', answer: true, timeRemaining: 20 })
    expect(s.screen).toBe('feedback')
    expect(s.score).toBe(150)
    expect(s.answers[0]).toEqual({
      questionId: 'q1',
      userAnswer: true,
      correct: true,
      timeRemaining: 20,
      points: 150,
    })
  })

  it('ANSWER errado vale 0', () => {
    const s = quizReducer(started(), { type: 'ANSWER', answer: false, timeRemaining: 20 })
    expect(s.answers[0].correct).toBe(false)
    expect(s.score).toBe(0)
  })

  it('TIMEOUT registra erro com userAnswer null', () => {
    const s = quizReducer(started(), { type: 'TIMEOUT' })
    expect(s.screen).toBe('feedback')
    expect(s.answers[0]).toMatchObject({
      userAnswer: null,
      correct: false,
      points: 0,
      timeRemaining: 0,
    })
  })

  it('ignora ANSWER/TIMEOUT fora da tela de pergunta (duplo clique, corrida com o timer)', () => {
    const fb = quizReducer(started(), { type: 'ANSWER', answer: true, timeRemaining: 10 })
    expect(quizReducer(fb, { type: 'ANSWER', answer: true, timeRemaining: 10 })).toBe(fb)
    expect(quizReducer(fb, { type: 'TIMEOUT' })).toBe(fb)
    expect(quizReducer(initialState, { type: 'TIMEOUT' })).toBe(initialState)
  })

  it('NEXT avança e, na última, vai para o resultado', () => {
    let s = quizReducer(started(), { type: 'ANSWER', answer: true, timeRemaining: 0 })
    s = quizReducer(s, { type: 'NEXT' })
    expect(s).toMatchObject({ screen: 'question', currentIndex: 1 })
    s = quizReducer(s, { type: 'ANSWER', answer: false, timeRemaining: 0 })
    s = quizReducer(s, { type: 'NEXT' })
    expect(s.screen).toBe('result')
    expect(s.score).toBe(200)
  })

  it('NEXT fora do feedback é ignorado', () => {
    const s = started()
    expect(quizReducer(s, { type: 'NEXT' })).toBe(s)
  })

  const finished = (): QuizState => {
    let s = started()
    for (const q of questions) {
      s = quizReducer(s, { type: 'ANSWER', answer: q.answer, timeRemaining: 20 })
      s = quizReducer(s, { type: 'NEXT' })
    }
    return s
  }

  it('RESTART zera o estado e começa outra partida', () => {
    const s = quizReducer(quizReducer(finished(), { type: 'SCORE_SUBMITTED', entryId: 'e1' }), {
      type: 'RESTART',
      questions,
    })
    expect(s).toMatchObject({
      screen: 'question',
      currentIndex: 0,
      answers: [],
      score: 0,
      submittedEntryId: null,
    })
  })

  it('HOME volta ao estado inicial', () => {
    expect(quizReducer(finished(), { type: 'HOME' })).toEqual(initialState)
  })

  it('leaderboard a partir do início volta ao início', () => {
    const lb = quizReducer(initialState, { type: 'SHOW_LEADERBOARD' })
    expect(lb).toMatchObject({ screen: 'leaderboard', previousScreen: 'idle' })
    expect(quizReducer(lb, { type: 'BACK' }).screen).toBe('idle')
  })

  it('leaderboard a partir do resultado preserva a partida e o submittedEntryId', () => {
    const res = quizReducer(finished(), { type: 'SCORE_SUBMITTED', entryId: 'e1' })
    const back = quizReducer(quizReducer(res, { type: 'SHOW_LEADERBOARD' }), { type: 'BACK' })
    expect(back).toMatchObject({
      screen: 'result',
      score: 300,
      submittedEntryId: 'e1',
      previousScreen: null,
    })
    expect(back.answers).toHaveLength(2)
  })

  it('SHOW_LEADERBOARD é ignorado durante a partida', () => {
    const s = started()
    expect(quizReducer(s, { type: 'SHOW_LEADERBOARD' })).toBe(s)
  })

  it('SCORE_SUBMITTED vale com o ranking aberto a partir do resultado', () => {
    const lb = quizReducer(finished(), { type: 'SHOW_LEADERBOARD' })
    const s = quizReducer(lb, { type: 'SCORE_SUBMITTED', entryId: 'e9' })
    expect(s.submittedEntryId).toBe('e9')
    const fromIdle = quizReducer(initialState, { type: 'SHOW_LEADERBOARD' })
    expect(quizReducer(fromIdle, { type: 'SCORE_SUBMITTED', entryId: 'x' })).toBe(fromIdle)
  })

  it('SCORE_SUBMITTED só vale uma vez e só no resultado', () => {
    const once = quizReducer(finished(), { type: 'SCORE_SUBMITTED', entryId: 'e1' })
    expect(quizReducer(once, { type: 'SCORE_SUBMITTED', entryId: 'e2' }).submittedEntryId).toBe(
      'e1',
    )
    const s = started()
    expect(quizReducer(s, { type: 'SCORE_SUBMITTED', entryId: 'e3' })).toBe(s)
  })
})
