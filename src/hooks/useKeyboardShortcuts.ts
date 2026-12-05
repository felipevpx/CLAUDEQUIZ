import { useEffect, useRef } from 'react'

export type ShortcutMap = Partial<Record<string, () => void>>

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT'
  )
}

/**
 * Atalhos globais de teclado. As chaves do mapa são `KeyboardEvent.key` em minúsculas
 * (ex.: "v", "f", "enter"). Ignora teclas digitadas em campos de texto, combinações com
 * Ctrl/Alt/Meta e repetição de tecla. "Enter" sobre um botão/link é deixado para o
 * comportamento nativo (evita disparar duas vezes).
 */
export function useKeyboardShortcuts(shortcuts: ShortcutMap, enabled = true): void {
  const ref = useRef(shortcuts)
  useEffect(() => {
    ref.current = shortcuts
  }, [shortcuts])

  useEffect(() => {
    if (!enabled) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
      if (isTypingTarget(e.target)) return
      const key = e.key.toLowerCase()
      if (
        key === 'enter' &&
        e.target instanceof HTMLElement &&
        (e.target.tagName === 'BUTTON' || e.target.tagName === 'A')
      )
        return
      const handler = ref.current[key]
      if (handler) {
        e.preventDefault()
        handler()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled])
}
