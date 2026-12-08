import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { MODULES } from '../constants'

export default function Dashboard() {
  const { user } = useAuth()
  const [progress, setProgress] = useState([])
  const [weak, setWeak] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.get('/attempts/progress'), api.get('/attempts/weak-topics')])
      .then(([p, w]) => {
        setProgress(p.data)
        setWeak(w.data)
      })
      .catch((err) => setError(errorMessage(err, 'Could not load your progress.')))
      .finally(() => setLoading(false))
  }, [])

  const byModule = Object.fromEntries(progress.map((p) => [p.module, p]))
  const totalAttempted = progress.reduce((sum, p) => sum + p.totalAttempts, 0)
  const firstName = user.name.split(' ')[0]

  return (
    <main className="page">
      <div className="page-head">
        <h1>Hi, {firstName}</h1>
        <p>
          {totalAttempted === 0
            ? 'Start with any module below. Your scores and weak spots appear here as you practise.'
            : `You've answered ${totalAttempted} question${totalAttempted === 1 ? '' : 's'} so far. Here's where you stand.`}
        </p>
      </div>

      {error && <div className="alert" role="alert">{error}</div>}

      <h2>Your mark sheet</h2>
      <div className="marksheet" aria-busy={loading}>
        {Object.entries(MODULES).map(([key, m]) => {
          const stats = byModule[key]
          const pct = stats ? stats.accuracyPct : 0
          return (
            <div className="mark-row" key={key}>
              <div>
                <h3>{m.name}</h3>
                <div className="small muted">{m.blurb}</div>
              </div>
              <div>
                <div className="meter" role="img"
                  aria-label={stats ? `${pct}% correct` : 'Not started'}>
                  <span style={{ width: `${pct}%` }} />
                </div>
                <div className="mark-stats">
                  {stats
                    ? `${stats.correctAttempts} of ${stats.totalAttempts} correct (${pct}%)`
                    : 'Not started yet'}
                </div>
              </div>
              <Link className="btn btn-ghost" to={`/practice/${key}`}>
                {stats ? 'Practise' : 'Start'}
              </Link>
            </div>
          )
        })}
      </div>

      <section className="section two-col">
        <div>
          <h2>Topics to work on</h2>
          {weak.length === 0 ? (
            <p className="muted">
              Nothing flagged yet. Once you've answered at least 3 questions in a topic, any topic
              under 60% shows up here so you know what to revise first.
            </p>
          ) : (
            <ul className="weak-list">
              {weak.map((w) => (
                <li key={`${w.module}-${w.topic}`}>
                  <span>
                    <strong>{w.topic}</strong>{' '}
                    <span className="muted small">in {MODULES[w.module]?.name || w.module}</span>
                  </span>
                  <span>
                    <span className="score-low">{w.accuracyPct}%</span>{' '}
                    <Link to={`/practice/${w.module}?topic=${encodeURIComponent(w.topic)}`}>Revise</Link>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <aside className="side-panel">
          <h3>Resume ready?</h3>
          <p className="small muted">
            Upload your resume as a PDF for a quick check against the role and companies you're aiming for.
          </p>
          <p><Link to="/resume">Check my resume</Link></p>
        </aside>
      </section>
    </main>
  )
}
