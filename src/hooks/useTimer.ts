import { useCallback, useEffect, useRef, useState } from 'react'

export interface UseTimerOptions {
  /** Duração em segundos. */
  duration: number
  /** Chamado uma única vez quando o tempo chega a zero. */
  onExpire: () => void
  /** Intervalo de atualização da interface, em ms. */
  tickMs?: number
}

export interface TimerControls {
  /** Segundos restantes (fracionário). */
  timeRemaining: number
  isRunning: boolean
  start: () => void
  /** Para o timer e devolve os segundos restantes. */
  stop: () => number
  /** Para o timer e volta para a duração cheia. */
  reset: () => void
}

/**
 * Timer regressivo baseado no relógio (Date.now), não em contagem de ticks,
 * para não acumular desvio. Pausa quando a aba fica oculta e retoma ao voltar.
 */
export function useTimer({ duration, onExpire, tickMs = 100 }: UseTimerOptions): TimerControls {
  const [timeRemaining, setTimeRemaining] = useState(duration)
  const [isRunning, setIsRunning] = useState(false)

  const remainingMs = useRef(duration * 1000)
  const deadline = useRef<number | null>(null)
  const interval = useRef<ReturnType<typeof setInterval> | null>(null)
  const pausedByVisibility = useRef(false)
  const onExpireRef = useRef(onExpire)

  useEffect(() => {
    onExpireRef.current = onExpire
  }, [onExpire])

  const clear = useCallback(() => {
    if (interval.current !== null) clearInterval(interval.current)
    interval.current = null
  }, [])

  const tick = useCallback(() => {
    if (deadline.current === null) return
    const left = Math.max(0, deadline.current - Date.now())
    remainingMs.current = left
    setTimeRemaining(left / 1000)
    if (left <= 0) {
      clear()
      deadline.current = null
      setIsRunning(false)
      onExpireRef.current()
    }
  }, [clear])

  const start = useCallback(() => {
    if (deadline.current !== null || remainingMs.current <= 0) return
    deadline.current = Date.now() + remainingMs.current
    setIsRunning(true)
    clear()
    interval.current = setInterval(tick, tickMs)
  }, [clear, tick, tickMs])

  const stop = useCallback((): number => {
    if (deadline.current !== null) {
      remainingMs.current = Math.max(0, deadline.current - Date.now())
      deadline.current = null
    }
    clear()
    setIsRunning(false)
    pausedByVisibility.current = false
    const seconds = remainingMs.current / 1000
    setTimeRemaining(seconds)
    return seconds
  }, [clear])

  const reset = useCallback(() => {
    clear()
    deadline.current = null
    pausedByVisibility.current = false
    remainingMs.current = duration * 1000
    setIsRunning(false)
    setTimeRemaining(duration)
  }, [clear, duration])

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        if (deadline.current !== null) {
          stop()
          pausedByVisibility.current = true
        }
      } else if (pausedByVisibility.current) {
        pausedByVisibility.current = false
        start()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [start, stop])

  useEffect(() => clear, [clear])

  return { timeRemaining, isRunning, start, stop, reset }
}
