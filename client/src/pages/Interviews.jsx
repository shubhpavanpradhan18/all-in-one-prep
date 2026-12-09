import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'

const dateText = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const level = (n) => (n >= 8 ? 'good' : n >= 6 ? 'ok' : 'low')

export default function Interviews() {
  const navigate = useNavigate()
  const [opts, setOpts] = useState(null)
  const [error, setError] = useState('')
  const { user } = useAuth()
  const [type, setType] = useState(user?.track === 'non_technical' ? 'business-role' : 'technical-service')
  const [length, setLength] = useState('quick')
  const [company, setCompany] = useState('')
  const [background, setBackground] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get('/interviews/options').then(({ data }) => setOpts(data)).catch((err) => setError(errorMessage(err, 'Could not load interviews.')))
  }, [])

  async function start(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const { data } = await api.post('/interviews', { type, length, company: company || undefined, background }, { slowOk: true })
      navigate(`/interview/${data.id}`)
    } catch (err) {
      if (err.response?.status === 409 && err.response.data.interviewId) navigate(`/interview/${err.response.data.interviewId}`)
      else setError(errorMessage(err, 'Could not start the interview.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page">
      <div className="page-head">
        <h1>Mock interviews</h1>
        <p>Practise out loud with an AI interviewer. It asks one question at a time, may follow up like a real panel, and gives you detailed feedback at the end.</p>
      </div>

      {error && <div className="alert" role="alert">{error}</div>}
      {opts && !opts.aiOn && <p className="notice">Mock interviews need the AI service, which isn&apos;t switched on yet.</p>}
      {opts?.active && (
        <div className="resume-banner">
          <span>Your <b>{opts.active.typeLabel}</b> interview{opts.active.company ? ` for ${opts.active.company}` : ''} is still open.</span>
          <Link className="btn" to={`/interview/${opts.active.id}`}>Continue it</Link>
        </div>
      )}

      {opts && (
        <form className="interview-setup" onSubmit={start}>
          <fieldset className="type-cards">
            <legend>Interview type</legend>
            {opts.types.map((t) => (
              <label key={t.key} className={`type-card${type === t.key ? ' on' : ''}`}>
                <input type="radio" name="type" value={t.key} checked={type === t.key} onChange={() => setType(t.key)} />
                <span className="type-name">{t.short}</span>
                <span className="type-blurb">{t.blurb}</span>
              </label>
            ))}
          </fieldset>

          <div className="setup-row">
            <fieldset className="length-pick">
              <legend>Length</legend>
              {opts.lengths.map((l) => (
                <label key={l.key} className={length === l.key ? 'on' : ''}>
                  <input type="radio" name="length" value={l.key} checked={length === l.key} onChange={() => setLength(l.key)} />
                  <b>{l.key === 'quick' ? 'Quick' : 'Standard'}</b><span>{l.questions} questions · about {l.questions * 3} min</span>
                </label>
              ))}
            </fieldset>
            <div className="field">
              <label htmlFor="iv-company">Company (optional)</label>
              <select id="iv-company" value={company} onChange={(e) => setCompany(e.target.value)}>
                <option value="">No particular company</option>
                {opts.companies.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="iv-bg">About you (optional)</label>
            <textarea id="iv-bg" rows={3} maxLength={600} value={background} onChange={(e) => setBackground(e.target.value)}
              placeholder="For example: MCA student. Built a hostel complaint app in React and Node. Comfortable with Java and SQL." />
            <span className="hint">The interviewer uses this to ask about your own work. It is kept only with this interview. {600 - background.length} characters left.</span>
          </div>

          <div className="setup-actions">
            <button className="btn" type="submit" disabled={busy || !opts.aiOn || !!opts.active}>{busy ? 'Setting up the room…' : 'Start interview'}</button>
            <span className="small muted">Speak or type your answers. Use a quiet room and Chrome or Edge for voice.</span>
          </div>
        </form>
      )}

      {opts?.history.length > 0 && (
        <section className="section">
          <h2>Your interviews</h2>
          <ul className="history">
            {opts.history.map((h) => (
              <li key={h.id}>
                <Link to={`/interview/report/${h.id}`}>
                  <span className={`history-pct ${level(h.overall)}`}>{h.overall}<small>/10</small></span>
                  <span><b>{h.typeLabel}{h.company ? ` · ${h.company}` : ''}</b><small>{h.verdict} · {h.length === 'quick' ? 'Quick' : 'Standard'} · {dateText(h.finishedAt)}</small></span>
                  <span className="history-go">Feedback</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
