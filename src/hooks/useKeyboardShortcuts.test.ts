import { renderHook } from '@testing-library/react'
import { useKeyboardShortcuts } from './useKeyboardShortcuts'

const press = (key: string, target: EventTarget = window, init: KeyboardEventInit = {}) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...init }))

describe('useKeyboardShortcuts', () => {
  it('chama o handler pela tecla, sem diferenciar maiúsculas', () => {
    const v = vi.fn()
    const f = vi.fn()
    renderHook(() => useKeyboardShortcuts({ v, f }))
    press('v')
    press('F')
    expect(v).toHaveBeenCalledTimes(1)
    expect(f).toHaveBeenCalledTimes(1)
  })

  it('ignora quando desabilitado', () => {
    const v = vi.fn()
    renderHook(() => useKeyboardShortcuts({ v }, false))
    press('v')
    expect(v).not.toHaveBeenCalled()
  })

  it('ignora teclas digitadas em inputs (campo de nickname)', () => {
    const v = vi.fn()
    renderHook(() => useKeyboardShortcuts({ v }))
    const input = document.createElement('input')
    document.body.appendChild(input)
    press('v', input)
    expect(v).not.toHaveBeenCalled()
    input.remove()
  })

  it('ignora combinações com Ctrl/Meta e repetição', () => {
    const v = vi.fn()
    renderHook(() => useKeyboardShortcuts({ v }))
    press('v', window, { ctrlKey: true })
    press('v', window, { metaKey: true })
    press('v', window, { repeat: true })
    expect(v).not.toHaveBeenCalled()
  })

  it('deixa Enter sobre botões para o comportamento nativo', () => {
    const enter = vi.fn()
    renderHook(() => useKeyboardShortcuts({ enter }))
    const button = document.createElement('button')
    document.body.appendChild(button)
    press('Enter', button)
    expect(enter).not.toHaveBeenCalled()
    press('Enter')
    expect(enter).toHaveBeenCalledTimes(1)
    button.remove()
  })
})
