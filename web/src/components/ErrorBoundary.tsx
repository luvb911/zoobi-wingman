import { Component, type ReactNode } from 'react'

interface State {
  error: Error | null
}

/** Last line of defence: a render crash shows a real message, not a white screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error('ZOOBI crashed rendering:', error)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-ink px-6 text-center">
        <p className="text-3xl">💀</p>
        <h1 className="display text-2xl text-white">Something broke on our side.</h1>
        <p className="max-w-sm text-sm text-mist">
          Nothing was charged. Reload and try again, and if it keeps happening, tell support what you were doing.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-punch px-5 py-2.5 text-sm font-medium text-white"
          >
            Reload
          </button>
          <a href={import.meta.env.BASE_URL} className="rounded-full border border-line px-5 py-2.5 text-sm text-mist">
            Back home
          </a>
        </div>
      </div>
    )
  }
}
