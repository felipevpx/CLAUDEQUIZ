import { act, fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { trackEvent } from './lib/analytics'
import { countEntries, submitScore } from './lib/leaderboard'
import { makeBank } from './test/factories'

vi.mock('./lib/analytics', () => ({ trackEvent: vi.fn() }))

// Nenhum teste deste arquivo deve acessar a rede.
vi.mock('./lib/leaderboard', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./lib/leaderboard')>()
  return {
    ...actual,
    fetchLeaderboard: vi.fn().mockResolvedValue([]),
    getEntry: vi.fn().mockResolvedValue(null),
    submitScore: vi.fn(),
    countEntries: vi.fn(),
  }
})

const bank = makeBank(12)
const byStatement = new Map(bank.map((q) => [q.statement, q]))

function currentQuestion() {
  const statement = screen.getByRole('heading', { level: 1 }).textContent ?? ''
  const q = byStatement.get(statement)
  if (!q) throw new Error(`pergunta não encontrada: ${statement}`)
  return q
}

const answerButton = (label: 'Verdadeiro' | 'Falso') =>
  screen.getByRole('button', { name: new RegExp(`^${label}`) })

function startGame() {
  render(<App bank={bank} />)
  fireEvent.click(screen.getByRole('button', { name: 'Começar' }))
}

describe('App: fluxo do quiz', () => {
  it('joga uma partida completa de 10 perguntas até o resultado', () => {
    startGame()
    for (let i = 0; i < 10; i++) {
      expect(screen.getByText(/Pergunta/).textContent).toContain(`${i + 1} de 10`)
      const q = currentQuestion()
      fireEvent.click(answerButton(q.answer ? 'Verdadeiro' : 'Falso'))
      expect(screen.getByTestId('feedback')).toHaveAttribute('data-variant', 'correct')
      fireEvent.click(screen.getByRole('button', { name: i === 9 ? /Ver resultado/ : /Próxima/ }))
    }
    expect(screen.getByRole('heading', { name: /Você fez/ })).toBeInTheDocument()
    expect(screen.getByText('10 de 10 acertos')).toBeInTheDocument()
    expect(screen.getByText(/Perfeito! Gabaritou/)).toBeInTheDocument()
    expect(screen.getByText(/Novo recorde/)).toBeInTheDocument()
    expect(screen.getAllByText('3/3')).toHaveLength(2)
    expect(screen.getByText('4/4')).toBeInTheDocument()
  })

  it('em caso de erro mostra a resposta do usuário, a correta e a explicação completa', () => {
    startGame()
    const q = currentQuestion()
    fireEvent.click(answerButton(q.answer ? 'Falso' : 'Verdadeiro'))
    const fb = screen.getByTestId('feedback')
    expect(fb).toHaveAttribute('data-variant', 'wrong')
    expect(within(fb).getByText(/Não foi dessa vez/)).toBeInTheDocument()
    expect(within(fb).getByText(/Você respondeu:/)).toBeInTheDocument()
    expect(within(fb).getByText(/Resposta correta:/).textContent).toContain(
      q.answer ? 'Verdadeiro' : 'Falso',
    )
    expect(within(fb).getByText(q.explanation)).toBeInTheDocument()
    const docLink = within(fb).getByRole('link', { name: /Saiba mais na documentação/ })
    expect(docLink).toHaveAttribute('href', q.sourceUrl)
    expect(docLink).toHaveAttribute('target', '_blank')
    expect(docLink).toHaveAttribute('rel', 'noopener noreferrer')
    // Botões marcados e desabilitados
    expect(screen.getByRole('button', { name: /resposta correta/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: /sua resposta/ })).toBeDisabled()
  })

  it('em caso de acerto mostra a explicação compacta com link', () => {
    startGame()
    const q = currentQuestion()
    fireEvent.click(answerButton(q.answer ? 'Verdadeiro' : 'Falso'))
    const fb = screen.getByTestId('feedback')
    expect(within(fb).getByText(/Você acertou/)).toBeInTheDocument()
    expect(within(fb).getByText(/\+1[0-5]\d pts/)).toBeInTheDocument()
    expect(within(fb).getByRole('link', { name: /Documentação/ })).toHaveAttribute(
      'target',
      '_blank',
    )
  })

  it('atalhos: V/F respondem e Enter avança', () => {
    startGame()
    const q1 = currentQuestion()
    fireEvent.keyDown(window, { key: q1.answer ? 'v' : 'f' })
    expect(screen.getByTestId('feedback')).toHaveAttribute('data-variant', 'correct')
    // Nova tecla V/F na tela de feedback não muda nada
    fireEvent.keyDown(window, { key: 'v' })
    expect(screen.getAllByTestId('feedback')).toHaveLength(1)
    fireEvent.keyDown(document.body, { key: 'Enter' })
    expect(screen.getByText(/Pergunta/).textContent).toContain('2 de 10')
  })

  it('tempo esgotado conta como erro e mostra o estado de tempo esgotado', () => {
    vi.useFakeTimers()
    try {
      startGame()
      const q = currentQuestion()
      act(() => vi.advanceTimersByTime(20_200))
      const fb = screen.getByTestId('feedback')
      expect(fb).toHaveAttribute('data-variant', 'timeout')
      expect(within(fb).getByText(/Tempo esgotado/)).toBeInTheDocument()
      expect(within(fb).queryByText(/Você respondeu/)).not.toBeInTheDocument()
      expect(within(fb).getByText(/Resposta correta:/).textContent).toContain(
        q.answer ? 'Verdadeiro' : 'Falso',
      )
      expect(within(fb).getByText('+0 pts')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('Jogar novamente começa outra partida e Início volta à tela inicial', () => {
    startGame()
    for (let i = 0; i < 10; i++) {
      fireEvent.keyDown(window, { key: 'f' })
      fireEvent.keyDown(document.body, { key: 'Enter' })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Jogar novamente' }))
    expect(screen.getByText(/Pergunta/).textContent).toContain('1 de 10')
    for (let i = 0; i < 10; i++) {
      fireEvent.keyDown(window, { key: 'v' })
      fireEvent.keyDown(document.body, { key: 'Enter' })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Início' }))
    expect(screen.getByRole('button', { name: 'Começar' })).toBeInTheDocument()
  })
})

describe('App: ranking', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('sem variáveis do Supabase, os botões de ranking não aparecem', () => {
    vi.stubEnv('VITE_SUPABASE_URL', '')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '')
    render(<App bank={bank} />)
    expect(screen.queryByRole('button', { name: /ranking/i })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Começar' }))
    for (let i = 0; i < 10; i++) {
      fireEvent.keyDown(window, { key: 'v' })
      fireEvent.keyDown(document.body, { key: 'Enter' })
    }
    expect(screen.getByRole('heading', { name: /Você fez/ })).toBeInTheDocument()
    expect(screen.queryByText(/Salvar no ranking/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /ranking/i })).not.toBeInTheDocument()
  })

  it('com variáveis, o ranking abre do início e volta', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://exemplo.supabase.co')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon')
    render(<App bank={bank} />)
    fireEvent.click(screen.getByRole('button', { name: /Ver ranking/ }))
    expect(screen.getByRole('heading', { name: /Ranking global/ })).toBeInTheDocument()
    expect(await screen.findByText('Seja o primeiro do ranking!')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Voltar/ }))
    expect(screen.getByRole('button', { name: 'Começar' })).toBeInTheDocument()
  })
})

describe('App: analytics', () => {
  beforeEach(() => vi.mocked(trackEvent).mockClear())

  it('dispara os eventos da partida (sem dados pessoais)', () => {
    startGame()
    expect(trackEvent).toHaveBeenCalledWith('quiz_start')
    const q = currentQuestion()
    fireEvent.click(answerButton(q.answer ? 'Verdadeiro' : 'Falso'))
    expect(trackEvent).toHaveBeenCalledWith('question_answered', {
      questionId: q.id,
      level: q.level,
      correct: true,
      timedOut: false,
    })
    fireEvent.click(screen.getByRole('link', { name: /Documentação/ }))
    expect(trackEvent).toHaveBeenCalledWith('learn_more_click', { questionId: q.id })
    fireEvent.keyDown(document.body, { key: 'Enter' })
    for (let i = 1; i < 10; i++) {
      fireEvent.keyDown(window, { key: 'v' })
      fireEvent.keyDown(document.body, { key: 'Enter' })
    }
    expect(trackEvent).toHaveBeenCalledWith(
      'quiz_complete',
      expect.objectContaining({ score: expect.any(Number) }),
    )
    expect(
      vi.mocked(trackEvent).mock.calls.filter(([n]) => n === 'question_answered'),
    ).toHaveLength(10)
  })
})

function playAllTrue() {
  for (let i = 0; i < 10; i++) {
    fireEvent.keyDown(window, { key: 'v' })
    fireEvent.keyDown(document.body, { key: 'Enter' })
  }
}

describe('App: regressões da revisão de código', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://exemplo.supabase.co')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon')
    vi.mocked(trackEvent).mockClear()
  })
  afterEach(() => vi.unstubAllEnvs())

  it('uma partida nova não herda o envio ao ranking da partida anterior', async () => {
    let resolve!: (v: { id: string; rank: number }) => void
    vi.mocked(submitScore).mockReturnValueOnce(new Promise((r) => (resolve = r)))
    vi.mocked(countEntries).mockResolvedValue(100)
    render(<App bank={bank} />)
    fireEvent.click(screen.getByRole('button', { name: 'Começar' }))
    playAllTrue()
    fireEvent.change(screen.getByLabelText('Nickname'), { target: { value: 'ana.dev' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    // Joga de novo antes de o servidor responder
    fireEvent.click(screen.getByRole('button', { name: 'Jogar novamente' }))
    await act(async () => resolve({ id: 'antiga', rank: 7 }))
    playAllTrue()
    expect(screen.queryByRole('button', { name: 'Salvo ✓' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled()
    expect(trackEvent).not.toHaveBeenCalledWith('score_submitted', expect.anything())
  })

  it('o envio concluído com o ranking aberto vale para a partida e destaca a linha', async () => {
    let resolve!: (v: { id: string; rank: number }) => void
    vi.mocked(submitScore).mockReturnValueOnce(new Promise((r) => (resolve = r)))
    vi.mocked(countEntries).mockResolvedValue(100)
    render(<App bank={bank} />)
    fireEvent.click(screen.getByRole('button', { name: 'Começar' }))
    playAllTrue()
    fireEvent.change(screen.getByLabelText('Nickname'), { target: { value: 'ana.dev' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    fireEvent.click(screen.getByRole('button', { name: /^🏆 Ranking/ }))
    await act(async () => resolve({ id: 'minha', rank: 3 }))
    fireEvent.click(screen.getByRole('button', { name: /Voltar/ }))
    expect(await screen.findByText(/Você ficou em/)).toHaveTextContent('#3')
    expect(trackEvent).toHaveBeenCalledWith('score_submitted', expect.objectContaining({ rank: 3 }))
  })

  it('tempo esgotado no mesmo instante de um clique registra a resposta uma única vez', () => {
    vi.useFakeTimers()
    try {
      render(<App bank={bank} />)
      fireEvent.click(screen.getByRole('button', { name: 'Começar' }))
      act(() => {
        vi.advanceTimersByTime(20_200) // dispara o TIMEOUT...
        fireEvent.click(answerButton('Verdadeiro')) // ...e o clique chega antes da nova renderização
      })
      const answered = vi.mocked(trackEvent).mock.calls.filter(([n]) => n === 'question_answered')
      expect(answered).toHaveLength(1)
      expect(answered[0][1]).toMatchObject({ timedOut: true, correct: false })
      expect(screen.getByTestId('feedback')).toHaveAttribute('data-variant', 'timeout')
    } finally {
      vi.useRealTimers()
    }
  })
})
