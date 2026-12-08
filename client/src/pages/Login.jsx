import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../api/client'
import AuthLayout from './AuthLayout'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email, password)
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(errorMessage(err, 'Could not log in.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <h2>Log in</h2>
      <p className="muted">Pick up where you left off.</p>
      {error && <div className="alert" role="alert">{error}</div>}
      <form onSubmit={handleSubmit} noValidate={false}>
        <div className="field">
          <label htmlFor="email">College email</label>
          <input id="email" type="email" autoComplete="email" required
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" required
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn" type="submit" disabled={busy} style={{ width: '100%' }}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="small" style={{ marginTop: '1.25rem' }}>
        New here? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  )
}
