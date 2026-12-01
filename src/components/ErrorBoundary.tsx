import { Component, type ReactNode } from 'react'
import { clearPersistedState } from '../lib/persistence'

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  private reset = () => {
    try {
      clearPersistedState()
    } catch {
      // storage blocked: reloading is still worth trying
    }
    window.location.replace(window.location.pathname)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="mx-auto max-w-md p-8 text-center text-ctp-text" role="alert">
        <h1 className="text-lg font-semibold">The builder hit a problem</h1>
        <p className="mt-2 text-sm text-ctp-subtext1">
          Resetting clears the signature you were editing. Your saved profiles are kept.
        </p>
        <button type="button" className="mt-4 rounded-md bg-ctp-accent px-3 py-2 text-sm text-white" onClick={this.reset}>
          Reset and reload
        </button>
      </div>
    )
  }
}
