import { track } from '@vercel/analytics'
import { trackEvent } from './analytics'

vi.mock('@vercel/analytics', () => ({ track: vi.fn() }))

describe('trackEvent', () => {
  it('repassa o evento e as propriedades', () => {
    trackEvent('quiz_complete', { score: 1120, correctCount: 7 })
    expect(track).toHaveBeenCalledWith('quiz_complete', { score: 1120, correctCount: 7 })
  })

  it('nunca lança erro', () => {
    vi.mocked(track).mockImplementationOnce(() => {
      throw new Error('boom')
    })
    expect(() => trackEvent('quiz_start')).not.toThrow()
  })
})
