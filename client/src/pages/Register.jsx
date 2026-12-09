import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../api/client'
import AuthLayout from './AuthLayout'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', batch: '', collegeId: '', track: 'technical' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (form.password.length < 8) {
      setError('Use at least 8 characters for your password.')
      return
    }
    setBusy(true)
    try {
      await register(form)
      navigate('/profile?welcome=1', { replace: true })
    } catch (err) {
      setError(errorMessage(err, 'Could not create your account.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <h2>Create your account</h2>
      <p className="muted">Takes a minute. Your progress is saved from your first question.</p>
      {error && <div className="alert" role="alert">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="name">Full name</label>
          <input id="name" autoComplete="name" required value={form.name} onChange={update('name')} />
        </div>
        <div className="field">
          <label htmlFor="email">College email</label>
          <input id="email" type="email" autoComplete="email" required value={form.email} onChange={update('email')} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="new-password" required minLength={8}
            value={form.password} onChange={update('password')} />
          <span className="hint">At least 8 characters.</span>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="batch">Batch</label>
            <input id="batch" placeholder="MCA 2025–27" value={form.batch} onChange={update('batch')} />
          </div>
          <div className="field">
            <label htmlFor="collegeId">Register number</label>
            <input id="collegeId" value={form.collegeId} onChange={update('collegeId')} />
          </div>
        </div>
        <fieldset className="track-pick">
          <legend>I&apos;m preparing for</legend>
          <label className={form.track === 'technical' ? 'on' : ''}><input type="radio" name="track" value="technical" checked={form.track === 'technical'} onChange={update('track')} /><b>Technical roles</b><small>Software, testing, data and IT services</small></label>
          <label className={form.track === 'non_technical' ? 'on' : ''}><input type="radio" name="track" value="non_technical" checked={form.track === 'non_technical'} onChange={update('track')} /><b>Non-technical roles</b><small>Operations, sales, analyst and support</small></label>
        </fieldset>
        <button className="btn" type="submit" disabled={busy} style={{ width: '100%' }}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="small muted" style={{ marginTop: '0.75rem' }}>Your college&apos;s placement cell can see your practice progress and mock scores, to plan training and drives.</p>
      <p className="small" style={{ marginTop: '1.25rem' }}>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  )
}
