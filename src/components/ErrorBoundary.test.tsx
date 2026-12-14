import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { ErrorBoundary } from './ErrorBoundary'

let shouldThrow = true

function Bomb() {
  if (shouldThrow) throw new Error('boom')
  return <p>Conteúdo do quiz</p>
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    shouldThrow = true
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => vi.mocked(console.error).mockRestore())

  it('mostra a mensagem em PT-BR em vez de tela em branco', () => {
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Algo deu errado')
    expect(screen.getByRole('button', { name: 'Recarregar a página' })).toBeInTheDocument()
  })

  it('"Tentar de novo" volta a renderizar o conteúdo', () => {
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    )
    shouldThrow = false
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(screen.getByText('Conteúdo do quiz')).toBeInTheDocument()
  })

  it('não interfere quando não há erro', () => {
    function Ok() {
      const [n] = useState(1)
      return <p>ok {n}</p>
    }
    render(
      <ErrorBoundary>
        <Ok />
      </ErrorBoundary>,
    )
    expect(screen.getByText('ok 1')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
