import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { MODULES } from '../constants'
import { COMM_NAMES, INTERVIEW_NAMES, Readiness, since } from './Placement'
import Avatar from '../components/Avatar'

const nice = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const PARTS = [['practice', 'Practice accuracy', 35], ['coverage', 'Modules practised', 15], ['mocks', 'Mock tests', 30], ['interviews', 'Interviews and speaking', 20]]

// One student's progress, as the placement cell sees it. Scores only:
// interview answers and resumes stay private to the student.
export default function PlacementStudent() {
  const { id } = useParams()
  const [s, setS] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api.get(`/placement/students/${id}`).then(({ data }) => setS(data)).catch((err) => setError(errorMessage(err, 'Could not load this student.')))
  }, [id])

  if (error) return <main className="page"><div className="alert" role="alert">{error}</div><Link to="/placement?tab=students">Back to students</Link></main>
  if (!s) return <main className="page"><div className="skeleton-list"><div className="skeleton-card"><span /><span /><span /></div></div></main>

  return (
    <main className="page placement">
      <p className="small"><Link to="/placement?tab=students">← All students</Link></p>
      <div className="pc-head">
        <div className="pc-who">
          <Avatar person={s} size={72} />
          <div>
          <h1>{s.name}</h1>
          {s.headline && <p className="profile-headline">{s.headline}</p>}
          <p className="muted">{[s.batch || 'No batch set', s.collegeId, s.email, s.track === 'non_technical' ? 'Non-technical track' : 'Technical track'].filter(Boolean).join(' · ')}</p>
          {(s.degree || s.college) && <p className="small">{[s.degree && `${s.degree}${s.specialisation ? ` (${s.specialisation})` : ''}`, s.college, s.gradYear && `Class of ${s.gradYear}`, s.cgpa !== null && `CGPA ${s.cgpa}`].filter(Boolean).join(' · ')}</p>}
          {s.targetRoles?.length > 0 && <ul className="role-chips small">{s.targetRoles.map((r) => <li key={r}>{r}</li>)}</ul>}
          {s.skills?.length > 0 && <p className="small muted">Skills: {s.skills.join(', ')}</p>}
          <p className="profile-links small">
            {s.links?.linkedin && <a href={s.links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>}
            {s.links?.github && <a href={s.links.github} target="_blank" rel="noopener noreferrer">GitHub</a>}
            {s.links?.portfolio && <a href={s.links.portfolio} target="_blank" rel="noopener noreferrer">Portfolio</a>}
          </p>
          </div>
        </div>
        <div className="pc-student-score"><Readiness value={s.readiness} band={s.band} /><span className="small">{s.band}</span></div>
      </div>

      <div className="pc-two">
        <section className="pc-block">
          <h2>Readiness, part by part</h2>
          <ul className="parts">
            {PARTS.map(([k, label, max]) => (
              <li key={k}>
                <span>{label}</span>
                <span className="meter" aria-hidden="true"><span style={{ width: `${(s.readinessParts[k] / max) * 100}%` }} /></span>
                <b>{s.readinessParts[k]}<small>/{max}</small></b>
              </li>
            ))}
          </ul>
          <p className="small muted">Last active: {since(s.idleDays)} · Streak: {s.activity.streak} day{s.activity.streak === 1 ? '' : 's'} · Joined {nice(s.joined)}</p>
        </section>
        <section className="pc-block">
          <h2>Accuracy by module</h2>
          <ul className="module-bars">
            {Object.entries(s.modules).map(([m, v]) => (
              <li key={m}>
                <span>{MODULES[m]?.name || m}</span>
                <span className="meter" aria-hidden="true"><span style={{ width: `${v.accuracyPct || 0}%` }} /></span>
                <b>{v.accuracyPct === null ? '–' : `${Math.round(v.accuracyPct)}%`}</b>
                <small className="muted">{v.total} answered</small>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="pc-block">
        <h2>Practice over the last 12 weeks</h2>
        <ol className="mini-calendar" aria-label="Questions answered each day">
          {s.activity.days.map((d) => <li key={d.date} title={`${d.date}: ${d.count} answered`} className={d.count >= 10 ? 'l3' : d.count >= 5 ? 'l2' : d.count ? 'l1' : ''} />)}
        </ol>
      </section>

      <section className="pc-block">
        <h2>Weakest topics</h2>
        {s.weakTopics.length ? (
          <ul className="chip-list">{s.weakTopics.map((t) => <li key={`${t.module}-${t.topic}`}><b>{t.topic}</b> {Math.round(t.accuracyPct)}% <small className="muted">({t.total})</small></li>)}</ul>
        ) : <p className="small muted">No topic below 60% yet (topics count after 3 answers).</p>}
      </section>

      <div className="pc-two">
        <section className="pc-block">
          <h2>Mock tests</h2>
          {s.mocks.length ? (
            <table className="pc-table"><thead><tr><th>Test</th><th>Score</th><th>Date</th></tr></thead>
              <tbody>{s.mocks.map((m, i) => <tr key={i}><th>{m.testName}{m.length === 'quick' ? ' (quick)' : ''}</th><td>{m.pct}%</td><td>{nice(m.finishedAt)}</td></tr>)}</tbody></table>
          ) : <p className="small muted">No mock tests yet.</p>}
        </section>
        <section className="pc-block">
          <h2>Mock interviews</h2>
          {s.interviews.length ? (
            <table className="pc-table"><thead><tr><th>Type</th><th>Score</th><th>Date</th></tr></thead>
              <tbody>{s.interviews.map((v, i) => <tr key={i}><th>{INTERVIEW_NAMES[v.type] || v.type}{v.company ? ` · ${v.company}` : ''}</th><td>{v.overall}/10 <small className="muted">{v.verdict}</small></td><td>{nice(v.finishedAt)}</td></tr>)}</tbody></table>
          ) : <p className="small muted">No mock interviews yet.</p>}
        </section>
      </div>

      {s.communication?.length > 0 && (
        <section className="pc-block">
          <h2>Communication practice</h2>
          <table className="pc-table"><thead><tr><th>Practice</th><th>Topic</th><th>Score</th><th>Date</th></tr></thead>
            <tbody>{s.communication.map((c, i) => <tr key={i}><th>{COMM_NAMES[c.kind]}</th><td>{c.topic}</td><td>{c.overall}/10</td><td>{nice(c.finishedAt)}</td></tr>)}</tbody></table>
        </section>
      )}
    </main>
  )
}
