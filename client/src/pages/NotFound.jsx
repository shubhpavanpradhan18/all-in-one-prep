import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main className="page narrow not-found">
      <p className="not-found-mark" aria-hidden="true">404</p>
      <h1>This page doesn&apos;t exist</h1>
      <p className="muted">The link may be old, or the address may have a typo.</p>
      <div className="form-actions">
        <Link className="btn" to="/">Go to your home page</Link>
        <Link className="btn btn-ghost" to="/practice/aptitude">Start practising</Link>
      </div>
    </main>
  )
}
