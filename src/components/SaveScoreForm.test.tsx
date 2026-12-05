import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { countEntries, LeaderboardError, submitScore } from '../lib/leaderboard'
import { SaveScoreForm, type Submission } from './SaveScoreForm'

vi.mock('../lib/leaderboard', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/leaderboard')>()
  return { ...actual, submitScore: vi.fn(), countEntries: vi.fn() }
})

function Harness({ onSubmitted = vi.fn() }: { onSubmitted?: (s: Submission) => void }) {
  const [submission, setSubmission] = useState<Submission | null>(null)
  return (
    <SaveScoreForm
      score={1120}
      correctCount={7}
      submission={submission}
      onSubmitted={(s) => {
        setSubmission(s)
        onSubmitted(s)
      }}
      onShowLeaderboard={vi.fn()}
    />
  )
}

const input = () => screen.getByLabelText('Nickname')
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))

describe('SaveScoreForm', () => {
  beforeEach(() => {
    vi.mocked(submitScore).mockReset()
    vi.mocked(countEntries).mockReset()
  })

  it('mostra o aviso de privacidade', () => {
    render(<Harness />)
    expect(screen.getByText(/ficarão visíveis publicamente/)).toBeInTheDocument()
  })

  it('valida o nickname antes de enviar', () => {
    render(<Harness />)
    fireEvent.change(input(), { target: { value: 'ab' } })
    save()
    expect(screen.getByRole('alert')).toHaveTextContent(/pelo menos 3/)
    expect(input()).toHaveAttribute('aria-invalid', 'true')
    expect(submitScore).not.toHaveBeenCalled()
  })

  it('salva, mostra a posição e desabilita', async () => {
    vi.mocked(submitScore).mockResolvedValue({ id: 'e1', rank: 37 })
    vi.mocked(countEntries).mockResolvedValue(1204)
    const onSubmitted = vi.fn()
    render(<Harness onSubmitted={onSubmitted} />)
    fireEvent.change(input(), { target: { value: 'dev_felino' } })
    save()
    expect(await screen.findByText(/Você ficou em/)).toHaveTextContent('Você ficou em #37 de 1.204')
    expect(screen.getByRole('button', { name: 'Salvo ✓' })).toBeDisabled()
    expect(submitScore).toHaveBeenCalledWith('dev_felino', 1120, 7)
    expect(onSubmitted).toHaveBeenCalledWith({ entryId: 'e1', rank: 37, total: 1204 })
    expect(localStorage.getItem('ccquiz:nickname')).toBe('dev_felino')
  })

  it('mostra a posição mesmo se a contagem total falhar', async () => {
    vi.mocked(submitScore).mockResolvedValue({ id: 'e1', rank: 5 })
    vi.mocked(countEntries).mockRejectedValue(new LeaderboardError('network'))
    render(<Harness />)
    fireEvent.change(input(), { target: { value: 'ana.dev' } })
    save()
    expect(await screen.findByText(/Você ficou em/)).toHaveTextContent(/#5\s*🏆/)
  })

  it('mostra erro sem quebrar a tela e permite tentar de novo', async () => {
    vi.mocked(submitScore).mockRejectedValueOnce(new LeaderboardError('network'))
    render(<Harness />)
    fireEvent.change(input(), { target: { value: 'ana.dev' } })
    save()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível salvar agora. Tente de novo.',
    )
    vi.mocked(submitScore).mockResolvedValueOnce({ id: 'e2', rank: 1 })
    vi.mocked(countEntries).mockResolvedValue(1)
    save()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Salvo ✓' })).toBeInTheDocument())
  })

  it('pré-preenche com o último nickname', () => {
    localStorage.setItem('ccquiz:nickname', 'mari-ops')
    render(<Harness />)
    expect(input()).toHaveValue('mari-ops')
  })
})
