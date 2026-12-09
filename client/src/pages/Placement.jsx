import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { MODULES } from '../constants'
import { DrivesPanel, AnnouncementsPanel } from './PlacementNotices'

// The placement cell dashboard: how the class is doing, who needs a nudge,
// and the drives and announcements students see at home.

export const BAND_CLASS = { 'On track': 'band-good', Building: 'band-mid', Early: 'band-early', 'Not started': 'band-none' }
export const INTERVIEW_NAMES = {
  'technical-service': 'Service company technical', 'technical-product': 'Product company technical',
  'system-design': 'System design', 'business-role': 'Non-technical role', hr: 'HR', managerial: 'Managerial',
}
export const COMM_NAMES = { jam: 'Just a Minute', email: 'Email writing', gd: 'Group discussion' }
export const since = (days) => (days === null || days === undefined ? 'Never' : days === 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`)
const show = (v, suffix = '') => (v === null || v === undefined ? '–' : `${v}${suffix}`)

export function Readiness({ value, band }) {
  return (
    <span className={`readiness ${BAND_CLASS[band]}`} title={`${band}: ${value} out of 100`}>
      <span className="readiness-bar" aria-hidden="true"><span style={{ width: `${value}%` }} /></span>
      <b>{value}</b>
    </span>
  )
}

function Overview({ batch }) {
  const [o, setO] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    setO(null); setError('')
    api.get('/placement/overview', { params: batch ? { batch } : {} })
      .then(({ data }) => setO(data)).catch((err) => setError(errorMessage(err, 'Could not load the overview.')))
  }, [batch])
  if (error) return <div className="alert" role="alert">{error}</div>
  if (!o) return <div className="skeleton-list"><div className="skeleton-card"><span /><span /><span /></div></div>
  if (!o.students) return <p className="muted">No students in this batch yet. Students appear here once they sign up and enter this batch.</p>

  const maxWeek = Math.max(1, ...o.weeks.map((w) => w.activeStudents))
  return (
    <div className="pc-overview">
      <div className="pc-figures">
        <div><b>{o.students}</b><span>students</span></div>
        <div><b>{o.activeThisWeek}</b><span>practised in the last 7 days</span></div>
        <div><b>{o.neverStarted}</b><span>have never practised</span></div>
        <div><b>{o.averageReadiness}</b><span>average readiness out of 100</span></div>
        {o.tracks?.nonTechnical > 0 && <div><b>{o.tracks.nonTechnical}</b><span>on the non-technical track</span></div>}
      </div>

      <section className="pc-block">
        <h2>Readiness across the class</h2>
        <div className="band-bar" role="img" aria-label={Object.entries(o.bands).map(([b, n]) => `${b}: ${n}`).join(', ')}>
          {Object.entries(o.bands).filter(([, n]) => n).map(([b, n]) => (
            <span key={b} className={BAND_CLASS[b]} style={{ flexGrow: n }}>{n}</span>
          ))}
        </div>
        <ul className="band-legend">
          {Object.entries(o.bands).map(([b, n]) => (
            <li key={b}><Link to={`?tab=students&band=${encodeURIComponent(b)}${batch ? `&batch=${encodeURIComponent(batch)}` : ''}`}><i className={BAND_CLASS[b]} />{b} <b>{n}</b></Link></li>
          ))}
        </ul>
        <p className="small muted">
          Readiness adds up practice accuracy (up to {o.weights.practice}), modules practised ({o.weights.coverage}),
          mock test scores ({o.weights.mocks}) and mock interview scores ({o.weights.interviews}). Anything not attempted yet counts as zero.
        </p>
      </section>

      <div className="pc-two">
        <section className="pc-block">
          <h2>Accuracy by module</h2>
          <ul className="module-bars">
            {o.modules.map((m) => (
              <li key={m.module}>
                <span>{MODULES[m.module]?.name || m.module}</span>
                <span className="meter" aria-hidden="true"><span style={{ width: `${m.accuracyPct || 0}%` }} /></span>
                <b>{show(m.accuracyPct && Math.round(m.accuracyPct), '%')}</b>
                <small className="muted">{m.students} student{m.students === 1 ? '' : 's'}</small>
              </li>
            ))}
          </ul>
        </section>
        <section className="pc-block">
          <h2>Active students each week</h2>
          <ol className="week-bars" aria-label="Students who practised in each of the last 8 weeks">
            {o.weeks.map((w) => (
              <li key={w.weekStart} title={`Week of ${w.weekStart}: ${w.activeStudents} students, ${w.answers} answers`}>
                <span style={{ height: `${(w.activeStudents / maxWeek) * 100}%` }} />
                <b>{w.activeStudents}</b>
                <small>{new Date(`${w.weekStart}T12:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })}</small>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="pc-block">
        <h2>Topics the class finds hardest</h2>
        {o.topics.length ? (
          <div className="table-wrap">
            <table className="pc-table">
              <thead><tr><th>Topic</th><th>Module</th><th>Accuracy</th><th>Students struggling</th><th>Answers</th></tr></thead>
              <tbody>
                {o.topics.map((t) => (
                  <tr key={`${t.module}-${t.topic}`}>
                    <th>{t.topic}</th><td>{MODULES[t.module]?.name}</td><td><b>{Math.round(t.accuracyPct)}%</b></td>
                    <td>{t.struggling} of {t.students}</td><td>{t.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="muted small">Topics appear once the class has answered at least 15 questions in them.</p>}
      </section>

      <div className="pc-two">
        <section className="pc-block">
          <h2>Mock tests</h2>
          {o.mockTests.length ? (
            <table className="pc-table">
              <thead><tr><th>Test</th><th>Students</th><th>Average</th><th>Best</th></tr></thead>
              <tbody>{o.mockTests.map((t) => <tr key={t.testName}><th>{t.testName}</th><td>{t.students}</td><td>{t.avgPct}%</td><td>{t.bestPct}%</td></tr>)}</tbody>
            </table>
          ) : <p className="muted small">No mock tests finished yet.</p>}
        </section>
        <section className="pc-block">
          <h2>Mock interviews</h2>
          {o.interviews.length ? (
            <table className="pc-table">
              <thead><tr><th>Type</th><th>Students</th><th>Average</th><th>Rated ready</th></tr></thead>
              <tbody>{o.interviews.map((t) => <tr key={t.type}><th>{INTERVIEW_NAMES[t.type] || t.type}</th><td>{t.students}</td><td>{t.avgScore}/10</td><td>{t.readyShare}%</td></tr>)}</tbody>
            </table>
          ) : <p className="muted small">No mock interviews finished yet.</p>}
        </section>
      </div>

      {o.communication?.length > 0 && (
        <section className="pc-block">
          <h2>Communication practice</h2>
          <table className="pc-table">
            <thead><tr><th>Practice</th><th>Students</th><th>Sessions</th><th>Average</th></tr></thead>
            <tbody>{o.communication.map((c) => <tr key={c.kind}><th>{COMM_NAMES[c.kind]}</th><td>{c.students}</td><td>{c.sessions}</td><td>{c.avgScore}/10</td></tr>)}</tbody>
          </table>
        </section>
      )}

      <section className="pc-block">
        <h2>Need a nudge</h2>
        <p className="small muted">Students with no practice in the last 7 days, or who haven&apos;t really started.</p>
        {o.needAttention.length ? (
          <ul className="nudge-list">
            {o.needAttention.map((s) => (
              <li key={s.id}>
                <Link to={`/placement/students/${s.id}`}>{s.name}</Link>
                <span className="small muted">{s.batch || 'No batch'}</span>
                <span className="small">Last active: {since(s.idleDays)}</span>
                <Readiness value={s.readiness} band={s.band} />
              </li>
            ))}
          </ul>
        ) : <p className="small">Everyone has practised this week.</p>}
      </section>
    </div>
  )
}

function Students({ batch }) {
  const [params, setParams] = useSearchParams()
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState(params.get('q') || '')
  const band = params.get('band') || ''
  const inactive = params.get('inactive') === '1'
  const sort = params.get('sort') || 'readiness'
  const track = params.get('track') || ''
  const role = params.get('role') || ''
  const year = params.get('year') || ''
  const minCgpa = params.get('minCgpa') || ''
  const [roleOptions, setRoleOptions] = useState([])
  useEffect(() => { api.get('/auth/profile-options').then(({ data }) => setRoleOptions([...new Set([...data.targetRoles.technical, ...data.targetRoles.non_technical])])).catch(() => {}) }, [])

  const set = (k, v) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n, { replace: true }) }
  const query = { ...(batch ? { batch } : {}), ...(band ? { band } : {}), ...(track ? { track } : {}), ...(role ? { role } : {}), ...(year ? { year } : {}), ...(minCgpa ? { minCgpa } : {}), ...(inactive ? { inactive: '1' } : {}), sort, ...(params.get('q') ? { q: params.get('q') } : {}) }

  useEffect(() => {
    setRows(null); setError('')
    api.get('/placement/students', { params: query }).then(({ data }) => setRows(data)).catch((err) => setError(errorMessage(err, 'Could not load students.')))
  }, [batch, band, inactive, sort, track, role, year, minCgpa, params.get('q')]) // eslint-disable-line react-hooks/exhaustive-deps

  async function exportCsv() {
    try {
      const { data, headers } = await api.get('/placement/students.csv', { params: query, responseType: 'blob' })
      const name = /filename="([^"]+)"/.exec(headers['content-disposition'] || '')?.[1] || 'students.csv'
      const url = URL.createObjectURL(data)
      const a = document.createElement('a'); a.href = url; a.download = name; a.click()
      URL.revokeObjectURL(url)
    } catch (err) { setError(errorMessage(err, 'Could not export the list.')) }
  }

  return (
    <div>
      <form className="pc-filters" onSubmit={(e) => { e.preventDefault(); set('q', q.trim()) }}>
        <div className="field"><label htmlFor="pc-q">Search</label>
          <input id="pc-q" type="search" placeholder="Name, email or register number" value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => set('q', q.trim())} /></div>
        <div className="field"><label htmlFor="pc-band">Readiness</label>
          <select id="pc-band" value={band} onChange={(e) => set('band', e.target.value)}>
            <option value="">Any</option>{Object.keys(BAND_CLASS).map((b) => <option key={b}>{b}</option>)}
          </select></div>
        <div className="field"><label htmlFor="pc-track">Track</label>
          <select id="pc-track" value={track} onChange={(e) => set('track', e.target.value)}>
            <option value="">Both</option><option value="technical">Technical</option><option value="non_technical">Non-technical</option>
          </select></div>
        <div className="field"><label htmlFor="pc-role">Target role</label>
          <select id="pc-role" value={role} onChange={(e) => set('role', e.target.value)}>
            <option value="">Any</option>{roleOptions.map((r) => <option key={r}>{r}</option>)}
          </select></div>
        <div className="field pc-narrow"><label htmlFor="pc-year">Passing year</label>
          <input id="pc-year" type="number" min="2000" max="2040" value={year} onChange={(e) => set('year', e.target.value)} placeholder="Any" /></div>
        <div className="field pc-narrow"><label htmlFor="pc-cgpa">Min. CGPA</label>
          <input id="pc-cgpa" type="number" min="0" max="10" step="0.1" value={minCgpa} onChange={(e) => set('minCgpa', e.target.value)} placeholder="Any" /></div>
        <div className="field"><label htmlFor="pc-sort">Sort by</label>
          <select id="pc-sort" value={sort} onChange={(e) => set('sort', e.target.value)}>
            <option value="readiness">Readiness</option><option value="name">Name</option><option value="accuracy">Accuracy</option>
            <option value="mocks">Mock test average</option><option value="activity">Most recently active</option>
          </select></div>
        <label className="check-field"><input type="checkbox" checked={inactive} onChange={(e) => set('inactive', e.target.checked ? '1' : '')} /> Only inactive for 7+ days</label>
        <button type="button" className="btn btn-ghost" onClick={exportCsv}>Download as CSV</button>
      </form>
      {error && <div className="alert" role="alert">{error}</div>}
      {!rows && !error && <div className="skeleton-list"><div className="skeleton-card"><span /><span /></div></div>}
      {rows && (
        <>
          <p className="small muted" aria-live="polite">{rows.length} student{rows.length === 1 ? '' : 's'}{minCgpa ? ' (students who haven\'t entered a CGPA are left out)' : ''}</p>
          <div className="table-wrap">
            <table className="pc-table students-table">
              <thead><tr><th>Student</th><th>Readiness</th><th>Answered</th><th>Accuracy</th><th>Mock tests</th><th>Interviews</th><th>Last active</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className={r.inactive ? 'is-idle' : ''}>
                    <th>
                      <Link to={`/placement/students/${r.id}`}>{r.name}</Link>
                      <small>{[r.batch || 'No batch', r.collegeId, r.track === 'non_technical' ? 'Non-technical' : null].filter(Boolean).join(' · ')}</small>
                      {(r.degree || r.cgpa !== null) && <small>{[r.degree, r.gradYear, r.cgpa !== null ? `CGPA ${r.cgpa}` : null].filter(Boolean).join(' · ')}</small>}
                    </th>
                    <td><Readiness value={r.readiness} band={r.band} /></td>
                    <td>{r.attempts}</td>
                    <td>{show(r.accuracyPct && Math.round(r.accuracyPct), '%')}</td>
                    <td>{r.mockCount ? `${r.mockAvgPct}% avg (${r.mockCount})` : '–'}</td>
                    <td>{r.interviewCount ? `${r.interviewAvg}/10 (${r.interviewCount})` : '–'}</td>
                    <td>{since(r.idleDays)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

const TABS = [['overview', 'Overview'], ['students', 'Students'], ['drives', 'Drives'], ['announcements', 'Announcements']]

export default function Placement() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'overview'
  const batch = params.get('batch') || ''
  const [batches, setBatches] = useState({ batches: [], withoutBatch: 0 })
  useEffect(() => { api.get('/placement/batches').then(({ data }) => setBatches(data)).catch(() => {}) }, [])

  const go = (changes) => {
    const n = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) { if (v) n.set(k, v); else n.delete(k) }
    setParams(n)
  }

  return (
    <main className="page placement">
      <div className="pc-head">
        <div>
          <h1>Placement cell</h1>
          <p className="muted">Class progress, students who need a nudge, and the drives and notices students see.</p>
        </div>
        {(tab === 'overview' || tab === 'students') && (
          <div className="field pc-batch">
            <label htmlFor="pc-batch">Batch</label>
            <select id="pc-batch" value={batch} onChange={(e) => go({ batch: e.target.value })}>
              <option value="">All students</option>
              {batches.batches.map((b) => <option key={b.name} value={b.name}>{b.name} ({b.students})</option>)}
              {batches.withoutBatch > 0 && <option value="none">No batch set ({batches.withoutBatch})</option>}
            </select>
          </div>
        )}
      </div>
      <div className="tabs" role="tablist" aria-label="Placement cell">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => go({ tab: k === 'overview' ? '' : k, band: '', inactive: '', q: '' })}>{label}</button>
        ))}
      </div>
      {tab === 'overview' && <Overview batch={batch} />}
      {tab === 'students' && <Students batch={batch} />}
      {tab === 'drives' && <DrivesPanel batches={batches.batches} />}
      {tab === 'announcements' && <AnnouncementsPanel batches={batches.batches} />}
    </main>
  )
}
