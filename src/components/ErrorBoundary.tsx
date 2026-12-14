import { Component, type ErrorInfo, type ReactNode } from 'react'
import { btnPrimary, btnSecondary, card } from './ui'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

/**
 * Captura erros de renderização para não deixar a tela em branco.
 * Mostra uma mensagem em PT-BR com opções de tentar de novo ou recarregar.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro na interface do quiz:', error, info.componentStack)
  }

  private reset = () => this.setState({ hasError: false })

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="mx-auto flex min-h-dvh max-w-2xl items-center px-4">
        <section className={`${card} w-full text-center`} role="alert">
          <p className="text-4xl" aria-hidden="true">
            ⚠️
          </p>
          <h1 className="mt-3 text-2xl font-extrabold">Algo deu errado</h1>
          <p className="mt-2 text-text-muted">
            O quiz encontrou um erro inesperado. Tente de novo ou recarregue a página.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" className={btnPrimary} onClick={this.reset}>
              Tentar de novo
            </button>
            <button type="button" className={btnSecondary} onClick={() => window.location.reload()}>
              Recarregar a página
            </button>
          </div>
        </section>
      </div>
    )
  }
}
