import { fireEvent, render, screen, within } from '@testing-library/react'
import {
  fetchLeaderboard,
  getEntry,
  LeaderboardError,
  type LeaderboardEntry,
} from '../lib/leaderboard'
import { LeaderboardScreen } from './LeaderboardScreen'

vi.mock('../lib/leaderboard', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/leaderboard')>()
  return { ...actual, fetchLeaderboard: vi.fn(), getEntry: vi.fn() }
})

const entry = (position: number, overrides: Partial<LeaderboardEntry> = {}): LeaderboardEntry => ({
  id: `e${position}`,
  nickname: `jogador${position}`,
  score: 1500 - position * 10,
  correctCount: 9,
  createdAt: new Date(),
  position,
  ...overrides,
})

describe('LeaderboardScreen', () => {
  beforeEach(() => {
    vi.mocked(fetchLeaderboard).mockReset()
    vi.mocked(getEntry).mockReset()
  })

  it('mostra o skeleton enquanto carrega', () => {
    vi.mocked(fetchLeaderboard).mockReturnValue(new Promise(() => {}))
    render(<LeaderboardScreen onBack={vi.fn()} />)
    expect(screen.getByTestId('leaderboard-skeleton')).toBeInTheDocument()
  })

  it('mostra o estado vazio', async () => {
    vi.mocked(fetchLeaderboard).mockResolvedValue([])
    render(<LeaderboardScreen onBack={vi.fn()} />)
    expect(await screen.findByText('Seja o primeiro do ranking!')).toBeInTheDocument()
  })

  it('mostra erro com "Tentar de novo"', async () => {
    vi.mocked(fetchLeaderboard).mockRejectedValueOnce(new LeaderboardError('network'))
    vi.mocked(fetchLeaderboard).mockResolvedValueOnce([entry(1)])
    render(<LeaderboardScreen onBack={vi.fn()} />)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o ranking.',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByText('jogador1')).toBeInTheDocument()
  })

  it('lista as entradas com medalhas no top 3', async () => {
    vi.mocked(fetchLeaderboard).mockResolvedValue([entry(1), entry(2), entry(3), entry(4)])
    render(<LeaderboardScreen onBack={vi.fn()} />)
    const rows = await screen.findAllByRole('row')
    expect(rows).toHaveLength(5) // cabeçalho + 4
    expect(rows[1]).toHaveTextContent('🥇')
    expect(rows[4]).not.toHaveTextContent(/🥇|🥈|🥉/)
  })

  it('troca de aba consulta "Últimos 7 dias"', async () => {
    vi.mocked(fetchLeaderboard).mockResolvedValue([entry(1)])
    const onTabView = vi.fn()
    render(<LeaderboardScreen onBack={vi.fn()} onTabView={onTabView} />)
    await screen.findByText('jogador1')
    fireEvent.click(screen.getByRole('tab', { name: 'Últimos 7 dias' }))
    await screen.findByText('jogador1')
    expect(fetchLeaderboard).toHaveBeenLastCalledWith('week')
    expect(screen.getByRole('tab', { name: 'Últimos 7 dias' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(onTabView).toHaveBeenLastCalledWith('week')
  })

  it('destaca a linha do usuário quando está na lista', async () => {
    vi.mocked(fetchLeaderboard).mockResolvedValue([entry(1), entry(2)])
    render(<LeaderboardScreen onBack={vi.fn()} highlightId="e2" />)
    const mine = await screen.findByTestId('my-row')
    expect(mine).toHaveTextContent('jogador2')
    expect(mine).toHaveTextContent('(você)')
    expect(getEntry).not.toHaveBeenCalled()
  })

  it('fixa a linha do usuário abaixo da tabela quando está fora do top 50', async () => {
    vi.mocked(fetchLeaderboard).mockResolvedValue([entry(1), entry(2)])
    vi.mocked(getEntry).mockResolvedValue(entry(37, { id: 'mine', nickname: 'dev_felino' }))
    render(<LeaderboardScreen onBack={vi.fn()} highlightId="mine" />)
    const mine = await screen.findByTestId('my-row')
    expect(within(mine).getByText('37')).toBeInTheDocument()
    expect(mine).toHaveTextContent('dev_felino')
  })

  it('Voltar chama onBack', async () => {
    vi.mocked(fetchLeaderboard).mockResolvedValue([])
    const onBack = vi.fn()
    render(<LeaderboardScreen onBack={onBack} />)
    fireEvent.click(screen.getByRole('button', { name: /Voltar/ }))
    expect(onBack).toHaveBeenCalled()
  })
})

describe('LeaderboardScreen: abas acessíveis por teclado', () => {
  beforeEach(() => {
    vi.mocked(fetchLeaderboard).mockReset()
    vi.mocked(fetchLeaderboard).mockResolvedValue([entry(1)])
  })

  it('só a aba ativa entra na ordem do Tab e o painel é rotulado por ela', async () => {
    render(<LeaderboardScreen onBack={vi.fn()} />)
    await screen.findByText('jogador1')
    const geral = screen.getByRole('tab', { name: 'Geral' })
    const semana = screen.getByRole('tab', { name: 'Últimos 7 dias' })
    expect(geral).toHaveAttribute('tabindex', '0')
    expect(semana).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', geral.id)
  })

  it('setas, Home e End trocam de aba e movem o foco', async () => {
    render(<LeaderboardScreen onBack={vi.fn()} />)
    await screen.findByText('jogador1')
    const geral = screen.getByRole('tab', { name: 'Geral' })
    const semana = screen.getByRole('tab', { name: 'Últimos 7 dias' })

    fireEvent.keyDown(geral, { key: 'ArrowRight' })
    expect(semana).toHaveAttribute('aria-selected', 'true')
    expect(semana).toHaveFocus()
    expect(fetchLeaderboard).toHaveBeenLastCalledWith('week')

    fireEvent.keyDown(semana, { key: 'ArrowRight' }) // volta ao início (circular)
    expect(geral).toHaveAttribute('aria-selected', 'true')
    expect(geral).toHaveFocus()

    fireEvent.keyDown(geral, { key: 'ArrowLeft' }) // circular para o fim
    expect(semana).toHaveFocus()

    fireEvent.keyDown(semana, { key: 'Home' })
    expect(geral).toHaveFocus()
    fireEvent.keyDown(geral, { key: 'End' })
    expect(semana).toHaveFocus()
    await screen.findByText('jogador1')
  })

  it('outras teclas não trocam de aba', async () => {
    render(<LeaderboardScreen onBack={vi.fn()} />)
    await screen.findByText('jogador1')
    const geral = screen.getByRole('tab', { name: 'Geral' })
    fireEvent.keyDown(geral, { key: 'a' })
    expect(geral).toHaveAttribute('aria-selected', 'true')
  })
})
