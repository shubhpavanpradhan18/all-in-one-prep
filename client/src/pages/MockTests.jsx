import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { TIERS } from '../constants'

const minutesText = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`)
const dateText = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

// Instructions shown before the clock starts, as in a real test hall.
function StartDialog({ test, length, setLength, onClose, onStart, busy, error }) {
  const ref = useRef(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const l = test.lengths[length]
  return (
    <dialog ref={ref} className="modal" onClose={onClose} aria-labelledby="start-title">
      <h2 id="start-title">{test.testName}</h2>
      <div className="length-switch" role="radiogroup" aria-label="Test length">
        {['full', 'quick'].map((k) => (
          <button key={k} type="button" role="radio" aria-checked={length === k} onClick={() => setLength(k)}>
            <b>{k === 'full' ? 'Full test' : 'Quick test'}</b>
            <span>{test.lengths[k].questions} questions · {minutesText(test.lengths[k].minutes)}</span>
          </button>
        ))}
      </div>
      <ol className="section-plan">
        {l.sections.map((s, i) => (
          <li key={s.name}><span className="plan-num">{i + 1}</span><span>{s.name}</span><span className="muted">{s.questions} {s.kind === 'coding' ? (s.questions === 1 ? 'problem' : 'problems') : 'questions'} · {s.minutes} min</span></li>
        ))}
      </ol>
      <ul className="rules">
        <li>Each section has its own timer. When it runs out, the next section starts by itself.</li>
        <li>You can move between questions inside a section, but you can&apos;t go back to an earlier section.</li>
        <li>The clock keeps running if you close the tab, just like the real test.</li>
        <li>Answers and explanations appear in the report at the end. Prep is switched off until then.</li>
        {l.sections.some((s) => s.kind === 'coding') && <li>Coding problems earn marks for the share of hidden tests they pass. Your best submission counts.</li>}
      </ul>
      {test.notIncluded.length > 0 && (
        <details className="not-included">
          <summary>Not in this mock ({test.notIncluded.length})</summary>
          <ul>{test.notIncluded.map((n) => <li key={n}>{n}</li>)}</ul>
        </details>
      )}
      {test.sizeNote && <p className="small muted">{test.sizeNote}</p>}
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={() => ref.current?.close()}>Not now</button>
        <button type="button" className="btn" onClick={onStart} disabled={busy}>{busy ? 'Preparing your paper…' : 'Start the test'}</button>
      </div>
    </dialog>
  )
}

export default function MockTests() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [history, setHistory] = useState([])
  const [error, setError] = useState('')
  const [picked, setPicked] = useState(null)
  const [length, setLength] = useState('quick')
  const [busy, setBusy] = useState(false)
  const [startError, setStartError] = useState('')

  useEffect(() => {
    Promise.all([api.get('/mock/tests'), api.get('/mock/attempts')])
      .then(([t, h]) => { setData(t.data); setHistory(h.data) })
      .catch((err) => setError(errorMessage(err, 'Could not load mock tests.')))
  }, [])

  async function start() {
    setBusy(true); setStartError('')
    try {
      const { data: state } = await api.post(`/mock/tests/${picked.slug}/start`, { length })
      navigate(`/mock/attempt/${state.id}`)
    } catch (err) {
      if (err.response?.status === 409 && err.response.data.attemptId) navigate(`/mock/attempt/${err.response.data.attemptId}`)
      else setStartError(errorMessage(err, 'Could not start the test.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page">
      <div className="page-head">
        <h1>Mock tests</h1>
        <p>Timed tests built the way each company runs its online test: the same sections, in the same order, with a timer for each. Take the quick version on a short break, or the full one for a real rehearsal.</p>
      </div>

      {error && <div className="alert" role="alert">{error}</div>}
      {data?.active && (
        <div className="resume-banner">
          <span><b>{data.active.testName}</b> is still running. The clock hasn&apos;t stopped.</span>
          <Link className="btn" to={`/mock/attempt/${data.active.id}`}>Go back to it</Link>
        </div>
      )}
      {data && !data.judgeOn && (
        <p className="notice">Coding sections are left out until the code runner is switched on.</p>
      )}

      {!data && !error && (
        <div className="skeleton-list" aria-label="Loading tests">{[0, 1, 2].map((i) => <div key={i} className="skeleton-card"><span /><span /><span /></div>)}</div>
      )}

      <div className="test-cards">
        {data?.tests.map((t) => (
          <article className="test-card" key={t.slug}>
            <div className="test-card-head">
              <span className="test-company">{t.company}</span>
              <span className="tag" title={TIERS[t.tier]?.detail}>{TIERS[t.tier]?.name}</span>
            </div>
            <h2>{t.testName}</h2>
            <p className="small muted">{t.about}</p>
            <ol className="test-sections" aria-label="Sections">
              {t.lengths.full.sections.map((s) => (
                <li key={s.name} className={s.kind}>{s.name}</li>
              ))}
            </ol>
            <div className="test-meta">
              <span><b>{minutesText(t.lengths.full.minutes)}</b> full</span>
              <span><b>{minutesText(t.lengths.quick.minutes)}</b> quick</span>
              {t.attempts > 0 && <span><b>{t.bestPct}%</b> best of {t.attempts}</span>}
            </div>
            <button type="button" className="btn" disabled={!t.runnable || !!data.active}
              onClick={() => { setPicked(t); setStartError('') }}>
              {t.runnable ? 'Choose length and start' : 'Needs the code runner'}
            </button>
          </article>
        ))}
      </div>

      {history.length > 0 && (
        <section className="section">
          <h2>Your tests</h2>
          <ul className="history">
            {history.map((h) => (
              <li key={h.id}>
                <Link to={`/mock/report/${h.id}`}>
                  <span className={`history-pct ${h.pct >= 70 ? 'good' : h.pct >= 45 ? 'ok' : 'low'}`}>{h.pct}%</span>
                  <span><b>{h.testName}</b><small>{h.length === 'quick' ? 'Quick' : 'Full'} · {dateText(h.finishedAt)} · {h.marks} of {h.maxMarks} marks</small></span>
                  <span className="history-go">Report</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {picked && (
        <StartDialog test={picked} length={length} setLength={setLength} busy={busy} error={startError}
          onClose={() => setPicked(null)} onStart={start} />
      )}
    </main>
  )
}
