import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { canSpeak, speak, useDictation } from '../lib/speech'

// Communication practice: Just a Minute, email writing and a group
// discussion with AI participants. Each ends with feedback the student can
// come back to from the history list.

const KINDS = {
  jam: { name: 'Just a Minute', blurb: 'Speak on a surprise topic for 60 seconds. Used in Genpact, BPO and many campus first rounds.' },
  email: { name: 'Email writing', blurb: 'Write a workplace email that covers a brief. Part of Accenture\'s communication assessment and many non-technical tests.' },
  gd: { name: 'Group discussion', blurb: 'Discuss a topic with three AI participants. Get in early, build on others\' points and summarise.' },
}
const words = (t) => (String(t).match(/[A-Za-z0-9']+/g) || []).length
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`

function Score({ label, value }) {
  return (
    <li className="cm-score">
      <span>{label}</span>
      <span className="meter" aria-hidden="true"><span style={{ width: `${value * 10}%` }} /></span>
      <b>{value}<small>/10</small></b>
    </li>
  )
}
const LABELS = {
  relevance: 'Relevance', structure: 'Structure', language: 'Language', confidence: 'Confidence',
  tone: 'Tone', grammar: 'Grammar', content: 'Content', initiative: 'Initiative', listening: 'Listening', communication: 'Communication',
}

function Feedback({ report, children }) {
  return (
    <section className="cm-feedback" aria-live="polite">
      <div className="cm-overall"><b>{report.overall}</b><span>out of 10</span></div>
      <ul className="cm-scores">{Object.entries(report.scores).map(([k, v]) => <Score key={k} label={LABELS[k] || k} value={v} />)}</ul>
      {children}
      {report.strengths && <p><b>What worked:</b> {report.strengths}</p>}
      {report.improve && <p><b>To improve:</b> {report.improve}</p>}
    </section>
  )
}

export function JamReport({ r, text }) {
  const fillers = Object.entries(r.fillers || {})
  return (
    <Feedback report={r}>
      <p className="small muted">
        {r.words} words{r.wordsPerMinute ? ` · about ${r.wordsPerMinute} words a minute` : ''}
        {fillers.length ? ` · filler words: ${fillers.map(([f, n]) => `“${f}” ×${n}`).join(', ')}` : ' · no filler words found'}
      </p>
      {r.betterOpening && <p><b>A stronger opening:</b> “{r.betterOpening}”</p>}
      {r.outline?.length > 0 && <><b>Points you could cover</b><ul>{r.outline.map((o) => <li key={o}>{o}</li>)}</ul></>}
      {text && <details><summary>What you said</summary><p className="cm-said">{text}</p></details>}
    </Feedback>
  )
}

export function EmailReport({ r, text }) {
  return (
    <Feedback report={r}>
      <ul className="cm-points">
        {r.points.map((p) => <li key={p.point} className={p.covered ? 'ok' : 'miss'}><b>{p.covered ? 'Covered' : 'Missing'}</b> {p.point}{p.note ? <small> · {p.note}</small> : null}</li>)}
      </ul>
      {!r.hasSubject && <p className="small"><b>No subject line found.</b> Start with “Subject: …” so the reader knows what the email is about.</p>}
      {r.corrections?.length > 0 && (
        <><b>Corrections</b><ul className="cm-corrections">{r.corrections.map((c) => <li key={c.wrong}><s>{c.wrong}</s> → {c.right}</li>)}</ul></>
      )}
      {r.improved && <details><summary>A model version of your email</summary><pre className="cm-email">{r.improved}</pre></details>}
      {text && <details><summary>Your email</summary><pre className="cm-email">{text}</pre></details>}
    </Feedback>
  )
}

export function GdReport({ r }) {
  return (
    <Feedback report={r}>
      <p className="small muted">
        {r.contributions} contribution{r.contributions === 1 ? '' : 's'} · {r.words} words · {r.shareOfWords}% of the discussion
        {r.openedDiscussion ? ' · you opened the discussion' : ''}
      </p>
      {r.missedPoints?.length > 0 && <><b>Points nobody raised</b><ul>{r.missedPoints.map((m) => <li key={m}>{m}</li>)}</ul></>}
      {r.summaryExample && <p><b>A closing summary you could use:</b> “{r.summaryExample}”</p>}
    </Feedback>
  )
}

// Speak or type: dictation fills the text box, which stays editable.
function SpeakOrType({ value, onChange, disabled, rows = 6, placeholder }) {
  const add = useCallback((t) => onChange((cur) => (cur ? `${cur.replace(/\s+$/, '')} ${t}` : t)), [onChange])
  const dict = useDictation(add)
  useEffect(() => { if (disabled && dict.listening) dict.stop() }, [disabled]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="cm-input">
      <textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} placeholder={placeholder} />
      {dict.interim && <p className="small muted cm-interim">{dict.interim}</p>}
      <div className="cm-input-bar">
        {dict.supported
          ? <button type="button" className={`btn btn-ghost${dict.listening ? ' recording' : ''}`} onClick={dict.listening ? dict.stop : dict.start} disabled={disabled}>{dict.listening ? 'Stop speaking' : 'Speak instead'}</button>
          : <span className="small muted">Voice input works in Chrome and Edge.</span>}
        <span className="small muted">{words(value)} words</span>
      </div>
    </div>
  )
}

function useTask(kind) {
  const [task, setTask] = useState(null)
  const [error, setError] = useState('')
  const next = useCallback((not) => {
    setTask(null); setError('')
    api.get('/communication/task', { params: { kind, ...(not !== undefined ? { not } : {}) } })
      .then(({ data }) => setTask(data)).catch((err) => setError(errorMessage(err, 'Could not pick a task.')))
  }, [kind])
  useEffect(() => { next() }, [next])
  return { task, error, next }
}

function JamPractice({ onDone }) {
  const { task, error, next } = useTask('jam')
  const [text, setText] = useState('')
  const [left, setLeft] = useState(60)
  const [running, setRunning] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [err, setErr] = useState('')
  const started = useRef(0)

  useEffect(() => {
    if (!running) return undefined
    const t = setInterval(() => {
      const l = 60 - Math.floor((Date.now() - started.current) / 1000)
      setLeft(l)
      if (l <= 0) setRunning(false)
    }, 250)
    return () => clearInterval(t)
  }, [running])

  function begin() { started.current = Date.now(); setLeft(60); setRunning(true); setText(''); setResult(null) }
  async function submit() {
    setRunning(false); setBusy(true); setErr('')
    try {
      const seconds = started.current ? Math.min(90, Math.round((Date.now() - started.current) / 1000)) : 60
      const { data } = await api.post('/communication/jam', { taskIndex: task.taskIndex, text, seconds }, { slowOk: true })
      setResult(data); onDone()
    } catch (e) { setErr(errorMessage(e, 'Could not get feedback.')) } finally { setBusy(false) }
  }

  if (error) return <div className="alert" role="alert">{error}</div>
  if (!task) return <p className="muted">Picking a topic…</p>
  return (
    <div className="cm-stage">
      <div className="cm-topic">
        <span className="small muted">Your topic</span>
        <h2>{task.topic}</h2>
        {!running && !result && <button type="button" className="btn-quiet" onClick={() => next(task.taskIndex)}>Different topic</button>}
      </div>
      {!result && (
        <>
          <div className={`cm-timer${running ? ' on' : ''}${left <= 10 && running ? ' low' : ''}`} role="timer" aria-live="off">{mmss(left)}</div>
          {!running && !text && <p className="small muted">Take a few seconds to think of an opening and two or three points, then start. Speak (or type) until the timer ends.</p>}
          {(running || text) && <SpeakOrType value={text} onChange={setText} disabled={busy} placeholder="Start speaking, or type what you would say…" />}
          {err && <div className="alert" role="alert">{err}</div>}
          <div className="form-actions">
            {!running && !text && <button type="button" className="btn" onClick={begin}>Start the minute</button>}
            {(running || text) && <button type="button" className="btn" onClick={submit} disabled={busy || words(text) < 5}>{busy ? 'Getting feedback…' : 'Get feedback'}</button>}
          </div>
        </>
      )}
      {result && (
        <>
          <JamReport r={result.report} text={result.text} />
          <button type="button" className="btn" onClick={() => { setResult(null); setText(''); setLeft(60); next(task.taskIndex) }}>Try another topic</button>
        </>
      )}
    </div>
  )
}

function EmailPractice({ onDone }) {
  const { task, error, next } = useTask('email')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [err, setErr] = useState('')
  const started = useRef(Date.now())
  useEffect(() => { started.current = Date.now() }, [task])

  async function submit() {
    setBusy(true); setErr('')
    try {
      const { data } = await api.post('/communication/email', { taskIndex: task.taskIndex, text, seconds: Math.round((Date.now() - started.current) / 1000) }, { slowOk: true })
      setResult(data); onDone()
    } catch (e) { setErr(errorMessage(e, 'Could not get feedback.')) } finally { setBusy(false) }
  }

  if (error) return <div className="alert" role="alert">{error}</div>
  if (!task) return <p className="muted">Picking a task…</p>
  const n = words(text)
  return (
    <div className="cm-stage">
      <div className="cm-brief">
        <span className="small muted">Write to {task.to}</span>
        <h2>{task.situation}</h2>
        <p className="small"><b>Your email must cover:</b></p>
        <ol>{task.points.map((p) => <li key={p}>{p}</li>)}</ol>
        <p className="small muted">Aim for {task.wordRange[0]}–{task.wordRange[1]} words in about {task.suggestedMinutes} minutes. Start with a subject line.</p>
        {!result && !text && <button type="button" className="btn-quiet" onClick={() => next(task.taskIndex)}>Different task</button>}
      </div>
      {!result && (
        <>
          <textarea className="cm-email-box" rows={12} value={text} onChange={(e) => setText(e.target.value)} disabled={busy}
            placeholder={'Subject: …\n\nDear …,\n\n…\n\nRegards,\nYour name'} aria-label="Your email" />
          <p className={`small ${n > task.wordRange[1] ? 'warn-text' : 'muted'}`}>{n} words{n > task.wordRange[1] ? ': a little long, try to tighten it' : ''}</p>
          {err && <div className="alert" role="alert">{err}</div>}
          <button type="button" className="btn" onClick={submit} disabled={busy || n < 5}>{busy ? 'Marking your email…' : 'Get feedback'}</button>
        </>
      )}
      {result && (
        <>
          <EmailReport r={result.report} text={result.text} />
          <button type="button" className="btn" onClick={() => { setResult(null); setText(''); next(task.taskIndex) }}>Write another email</button>
        </>
      )}
    </div>
  )
}

const READ_GD = 'aiop-gd-read-aloud'
function GdPractice({ onDone }) {
  const { task, error, next } = useTask('gd')
  const [gd, setGd] = useState(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [readAloud, setReadAloud] = useState(() => { try { return localStorage.getItem(READ_GD) === '1' } catch { return false } })
  const spoken = useRef(0)
  const bottom = useRef(null)

  useEffect(() => {
    if (!gd) return
    const fresh = gd.turns.slice(spoken.current).filter((t) => t.speaker !== 'student')
    spoken.current = gd.turns.length
    if (readAloud && canSpeak && fresh.length) speak(fresh.map((t) => `${t.speaker === 'Moderator' ? '' : `${t.speaker} says. `}${t.text.replace(/^Moderator: /, '')}`).join(' '))
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [gd]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (canSpeak) window.speechSynthesis.cancel() }, [])

  async function start(studentStarts) {
    setBusy(true); setErr('')
    try { const { data } = await api.post('/communication/gd', { taskIndex: task.taskIndex, studentStarts }, { slowOk: true }); spoken.current = 0; setGd(data) }
    catch (e) { setErr(errorMessage(e, 'Could not start the discussion.')) } finally { setBusy(false) }
  }
  async function say() {
    setBusy(true); setErr('')
    try { const { data } = await api.post(`/communication/gd/${gd.id}/say`, { text }, { slowOk: true }); setGd(data); setText('') }
    catch (e) { setErr(errorMessage(e, 'Could not send.')) } finally { setBusy(false) }
  }
  async function finish() {
    setBusy(true); setErr('')
    if (canSpeak) window.speechSynthesis.cancel()
    try { const { data } = await api.post(`/communication/gd/${gd.id}/finish`, null, { slowOk: true }); setGd(data); onDone() }
    catch (e) { setErr(errorMessage(e, 'Could not prepare feedback.')) } finally { setBusy(false) }
  }

  if (error) return <div className="alert" role="alert">{error}</div>
  if (!task) return <p className="muted">Picking a topic…</p>
  if (!gd) {
    return (
      <div className="cm-stage">
        <div className="cm-topic">
          <span className="small muted">{task.type} topic</span>
          <h2>{task.topic}</h2>
          <button type="button" className="btn-quiet" onClick={() => next(task.taskIndex)}>Different topic</button>
        </div>
        <p>You&apos;ll discuss this with {task.participants.join(', ')}. You get {task.turns} turns. Speaking first, building on others by name, and closing with a summary all count in your favour.</p>
        {err && <div className="alert" role="alert">{err}</div>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={() => start(true)} disabled={busy}>I&apos;ll open the discussion</button>
          <button type="button" className="btn btn-ghost" onClick={() => start(false)} disabled={busy}>Let someone else start</button>
        </div>
      </div>
    )
  }
  return (
    <div className="cm-stage">
      <div className="cm-topic"><span className="small muted">Topic</span><h2>{gd.topic}</h2></div>
      <ol className="gd-transcript">
        {gd.turns.map((t, i) => (
          <li key={i} className={t.speaker === 'student' ? 'me' : t.speaker === 'Moderator' ? 'mod' : ''}>
            {t.speaker !== 'Moderator' && <span className="gd-who">{t.speaker === 'student' ? 'You' : t.speaker}</span>}
            <p>{t.text.replace(/^Moderator: /, '')}</p>
          </li>
        ))}
        <li ref={bottom} aria-hidden="true" className="gd-end" />
      </ol>
      {gd.report ? (
        <>
          <GdReport r={gd.report} />
          <button type="button" className="btn" onClick={() => { setGd(null); next(task.taskIndex) }}>Try another topic</button>
        </>
      ) : (
        <>
          {gd.turnsLeft > 0 && <SpeakOrType value={text} onChange={setText} disabled={busy} rows={3} placeholder="Make your point…" />}
          {err && <div className="alert" role="alert">{err}</div>}
          <div className="form-actions">
            {gd.turnsLeft > 0 && <button type="button" className="btn" onClick={say} disabled={busy || words(text) < 3}>{busy ? 'Others are responding…' : 'Speak'}</button>}
            <button type="button" className={gd.turnsLeft > 0 ? 'btn-quiet' : 'btn'} onClick={finish} disabled={busy}>{gd.turnsLeft > 0 ? 'End and get feedback' : 'Get feedback'}</button>
            <span className="small muted">{gd.turnsLeft} turn{gd.turnsLeft === 1 ? '' : 's'} left</span>
            {canSpeak && (
              <label className="check-field small"><input type="checkbox" checked={readAloud} onChange={(e) => { setReadAloud(e.target.checked); try { localStorage.setItem(READ_GD, e.target.checked ? '1' : '0') } catch { /* ignore */ } if (!e.target.checked) window.speechSynthesis.cancel() }} /> Read others aloud</label>
            )}
          </div>
        </>
      )}
    </div>
  )
}

const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export default function Communication() {
  const [params, setParams] = useSearchParams()
  const mode = KINDS[params.get('mode')] ? params.get('mode') : ''
  const [opts, setOpts] = useState(null)
  const load = useCallback(() => api.get('/communication/options').then(({ data }) => setOpts(data)).catch(() => setOpts({ aiOn: false, history: [] })), [])
  useEffect(() => { load() }, [load])

  return (
    <main className="page communication">
      <div className="page-head">
        <h1>Communication</h1>
        <p>Non-technical rounds, and many technical ones, filter on communication first. Practise the formats companies use and get feedback on each attempt.</p>
      </div>
      {opts && !opts.aiOn && <div className="alert">Communication practice needs the AI service, which isn&apos;t set up on this server yet.</div>}
      <nav className="tabs link-tabs" aria-label="Practice type">
        {Object.entries(KINDS).map(([k, v]) => <Link key={k} to={`?mode=${k}`} aria-current={mode === k ? 'page' : undefined}>{v.name}</Link>)}
      </nav>
      {!mode && (
        <>
          <div className="cm-cards">
            {Object.entries(KINDS).map(([k, v]) => (
              <button type="button" key={k} className={`cm-card kind-${k}`} onClick={() => setParams({ mode: k })}>
                <h2>{v.name}</h2><p>{v.blurb}</p><span className="cm-go">Start</span>
              </button>
            ))}
          </div>
          {opts?.history?.length > 0 && (
            <section className="section">
              <h2>Your recent practice</h2>
              <ul className="admin-list">
                {opts.history.map((h) => (
                  <li key={h.id}><div><b>{KINDS[h.kind].name}</b> · {h.topic}<small>{day(h.createdAt)}</small></div>
                    <span className="row-actions">{h.overall !== null && <b>{h.overall}/10</b>}<Link to={`/communication/review/${h.id}`}>Review</Link></span></li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
      {mode === 'jam' && <JamPractice onDone={load} />}
      {mode === 'email' && <EmailPractice onDone={load} />}
      {mode === 'gd' && <GdPractice onDone={load} />}
    </main>
  )
}

// Reviewing one past attempt.
export function CommunicationReview() {
  const { id } = useParams()
  const [p, setP] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api.get(`/communication/${id}`).then(({ data }) => setP(data)).catch((err) => setError(errorMessage(err, 'Could not load this practice.'))) }, [id])
  return (
    <main className="page communication">
      <p className="small"><Link to="/communication">← Communication</Link></p>
      {error && <div className="alert" role="alert">{error}</div>}
      {p && (
        <div className="cm-stage">
          <div className="cm-topic"><span className="small muted">{KINDS[p.kind].name}</span><h2>{p.topic}</h2></div>
          {p.kind === 'gd' && (
            <ol className="gd-transcript">{p.turns.map((t, i) => <li key={i} className={t.speaker === 'student' ? 'me' : t.speaker === 'Moderator' ? 'mod' : ''}>{t.speaker !== 'Moderator' && <span className="gd-who">{t.speaker === 'student' ? 'You' : t.speaker}</span>}<p>{t.text.replace(/^Moderator: /, '')}</p></li>)}</ol>
          )}
          {p.report && p.kind === 'jam' && <JamReport r={p.report} text={p.text} />}
          {p.report && p.kind === 'email' && <EmailReport r={p.report} text={p.text} />}
          {p.report && p.kind === 'gd' && <GdReport r={p.report} />}
          {!p.report && <p className="muted">This discussion ended without feedback.</p>}
        </div>
      )}
    </main>
  )
}
