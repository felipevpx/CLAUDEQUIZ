import { act, renderHook } from '@testing-library/react'
import { useTimer } from './useTimer'

function setHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('useTimer', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
  })

  it('começa com a duração cheia e parado', () => {
    const { result } = renderHook(() => useTimer({ duration: 20, onExpire: vi.fn() }))
    expect(result.current.timeRemaining).toBe(20)
    expect(result.current.isRunning).toBe(false)
  })

  it('expira em 20 s e chama onExpire uma única vez', () => {
    const onExpire = vi.fn()
    const { result } = renderHook(() => useTimer({ duration: 20, onExpire }))
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(19_900))
    expect(onExpire).not.toHaveBeenCalled()
    expect(result.current.timeRemaining).toBeCloseTo(0.1, 1)
    act(() => vi.advanceTimersByTime(5_000))
    expect(onExpire).toHaveBeenCalledTimes(1)
    expect(result.current.timeRemaining).toBe(0)
    expect(result.current.isRunning).toBe(false)
  })

  it('stop() para o timer e devolve o tempo restante', () => {
    const onExpire = vi.fn()
    const { result } = renderHook(() => useTimer({ duration: 20, onExpire }))
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(6_000))
    let left = 0
    act(() => {
      left = result.current.stop()
    })
    expect(left).toBeCloseTo(14, 1)
    act(() => vi.advanceTimersByTime(30_000))
    expect(onExpire).not.toHaveBeenCalled()
    expect(result.current.timeRemaining).toBeCloseTo(14, 1)
  })

  it('reset() volta para a duração cheia', () => {
    const { result } = renderHook(() => useTimer({ duration: 20, onExpire: vi.fn() }))
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(5_000))
    act(() => result.current.reset())
    expect(result.current.timeRemaining).toBe(20)
    expect(result.current.isRunning).toBe(false)
  })

  it('pausa com a aba oculta e retoma ao voltar', () => {
    const onExpire = vi.fn()
    const { result } = renderHook(() => useTimer({ duration: 20, onExpire }))
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(5_000))
    act(() => setHidden(true))
    act(() => vi.advanceTimersByTime(60_000))
    expect(onExpire).not.toHaveBeenCalled()
    expect(result.current.timeRemaining).toBeCloseTo(15, 1)
    act(() => setHidden(false))
    expect(result.current.isRunning).toBe(true)
    act(() => vi.advanceTimersByTime(15_100))
    expect(onExpire).toHaveBeenCalledTimes(1)
  })

  it('não retoma ao voltar para a aba se tinha sido parado manualmente', () => {
    const { result } = renderHook(() => useTimer({ duration: 20, onExpire: vi.fn() }))
    act(() => result.current.start())
    act(() => {
      result.current.stop()
    })
    act(() => setHidden(true))
    act(() => setHidden(false))
    expect(result.current.isRunning).toBe(false)
  })
})
