import { Component } from 'react'

// Catches a crash in one page so the rest of the app keeps working.
// After a new deploy, an open tab may ask for a page file that no longer
// exists; reloading once fetches the new version.
const RELOAD_KEY = 'aiop-reloaded-for-update'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error) {
    const stale = /dynamically imported module|Importing a module script failed|Loading chunk/i.test(String(error?.message))
    try {
      if (stale && !sessionStorage.getItem(RELOAD_KEY)) {
        sessionStorage.setItem(RELOAD_KEY, '1')
        window.location.reload()
        return
      }
    } catch { /* storage unavailable */ }
    console.error(error)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="page narrow">
        <div className="page-head">
          <h1>This page hit a problem</h1>
          <p>Something went wrong while showing it. Your answers and progress are saved on the server.</p>
        </div>
        <div className="form-actions">
          <button type="button" className="btn" onClick={() => window.location.reload()}>Reload the page</button>
          <a className="btn btn-ghost" href="/">Go to your home page</a>
        </div>
      </main>
    )
  }
}
