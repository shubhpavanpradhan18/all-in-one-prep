import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { QuestionText, ProblemText, codeOptions } from '../components/QuestionItem'
import CodeRunner from '../components/CodeRunner'

const LETTERS = 'ABCDEFGH'
const GRACE_MS = 5500 // a little more than the server's grace, so it has closed the section

function clock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
  const pad = (n) => String(n).padStart(2, '0')
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

function Confirm({ title, children, confirmLabel, onConfirm, onCancel, danger }) {
  const ref = useRef(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className="modal modal-small" onClose={onCancel} aria-labelledby="confirm-title">
      <h2 id="confirm-title">{title}</h2>
      {children}
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={() => ref.current?.close()}>Keep working</button>
        <button type="button" className={`btn${danger ? ' btn-danger' : ''}`} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </dialog>
  )
}

export default function MockExam() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [state, setState] = useState(null)
  const [answers, setAnswers] = useState({})   // questionId -> { answer, flagged, passed, total, ... }
  const [qi, setQi] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirm, setConfirm] = useState(null)  // 'section' | 'end'
  const offset = useRef(0)
  const sectionIndex = useRef(-1)
  const refreshing = useRef(false)

  const apply = useCallback((data) => {
    if (data.status === 'finished') { navigate(`/mock/report/${data.id}`, { replace: true }); return }
    offset.current = new Date(data.serverNow).getTime() - Date.now()
    if (data.section.index !== sectionIndex.current) {
      if (sectionIndex.current !== -1) {
        const prev = data.sections[sectionIndex.current]
        setNotice(`${prev.name} is closed. Now: ${data.section.name}, ${data.section.questions.length} ${data.section.kind === 'coding' ? 'problem' : 'question'}${data.section.questions.length === 1 ? '' : 's'} in ${data.section.minutes} minutes.`)
      }
      sectionIndex.current = data.section.index
      setQi(0)
    }
    setAnswers(Object.fromEntries(data.section.answers.map((a) => [a.questionId, a])))
    setState(data)
  }, [navigate])

  const refresh = useCallback(async () => {
    if (refreshing.current) return
    refreshing.current = true
    try { apply((await api.get(`/mock/attempts/${id}`)).data) } catch (err) { setError(errorMessage(err, 'Could not load the test.')) } finally { refreshing.current = false }
  }, [apply, id])

  useEffect(() => { refresh() }, [refresh])
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t) }, [])

  // Warn before leaving the page while the test runs.
  useEffect(() => {
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  const section = state?.section
  const remaining = section ? new Date(section.deadline).getTime() - (now + offset.current) : 0
  const timeUp = section && remaining <= 0

  // When time runs out, wait for the server to close the section, then reload.
  // If the server hasn't closed it yet (a slow network or a clock a little
  // off), keep checking every few seconds rather than waiting forever.
  useEffect(() => {
    if (!timeUp) return undefined
    let again
    const t = setTimeout(() => { refresh(); again = setInterval(refresh, 4000) }, Math.max(0, GRACE_MS + remaining))
    return () => { clearTimeout(t); clearInterval(again) }
  }, [timeUp, refresh]) // eslint-disable-line react-hooks/exhaustive-deps

  const question = section?.questions[qi]

  async function save(questionId, patch) {
    const before = answers[questionId]
    setAnswers((a) => ({ ...a, [questionId]: { ...a[questionId], questionId, ...patch } }))
    setError('')
    try {
      await api.put(`/mock/attempts/${id}/answers`, { questionId, ...patch })
    } catch (err) {
      setAnswers((a) => ({ ...a, [questionId]: before }))
      if (err.response?.status === 409) refresh()
      else setError(errorMessage(err, 'Your answer was not saved. Check your connection and try again.'))
    }
  }

  const choose = (opt) => { if (!timeUp && question) save(question._id, { answer: opt }) }
  const go = (i) => setQi(Math.min(Math.max(i, 0), section.questions.length - 1))

  // Keyboard: A–D answer, ← → move between questions (not while typing code).
  useEffect(() => {
    const onKey = (e) => {
      if (!section || section.kind !== 'mcq' || confirm || /input|textarea|select/i.test(e.target.tagName)) return
      const k = e.key.toUpperCase()
      const idx = LETTERS.indexOf(k)
      if (idx >= 0 && question?.options?.[idx] != null) choose(question.options[idx])
      else if (e.key === 'ArrowRight') go(qi + 1)
      else if (e.key === 'ArrowLeft') go(qi - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }) // eslint-disable-line react-hooks/exhaustive-deps

  async function act(path) {
    setConfirm(null)
    try { apply((await api.post(`/mock/attempts/${id}/${path}`, { index: section.index })).data) } catch (err) { setError(errorMessage(err, 'Something went wrong. Try again.')) }
  }

  if (!state) {
    return <main className="exam"><div className="exam-loading">{error ? <div className="alert" role="alert">{error}</div> : 'Opening your paper…'}</div></main>
  }

  const count = (pred) => section.questions.filter((q) => pred(answers[q._id])).length
  const answered = count((a) => (section.kind === 'coding' ? a?.total : a?.answer))
  const flagged = count((a) => a?.flagged)
  const isLast = section.index === state.sections.length - 1
  const urgency = remaining < 60000 ? 'last-minute' : remaining < 5 * 60000 ? 'hurry' : ''
  const mine = question && answers[question._id]

  return (
    <main className="exam">
      <header className="exam-bar">
        <div className="exam-title">
          <span className="brand-mark" aria-hidden="true" />
          <span><b>{state.testName}</b><small>Section {section.index + 1} of {state.sections.length}: {section.name}</small></span>
        </div>
        <div className={`exam-timer ${urgency}`} role="timer" aria-live={urgency === 'last-minute' ? 'polite' : 'off'} aria-label={`Time left in this section: ${clock(remaining)}`}>
          {timeUp ? "Time's up" : clock(remaining)}
        </div>
        <div className="exam-actions">
          <button type="button" className="btn-quiet" onClick={() => setConfirm('end')}>End test</button>
          <button type="button" className="btn" onClick={() => setConfirm('section')} disabled={timeUp}>
            {isLast ? 'Finish test' : 'Submit section'}
          </button>
        </div>
      </header>

      <ol className="exam-steps" aria-label="Sections">
        {state.sections.map((s, i) => <li key={s.name} className={s.state}><span>{i + 1}</span>{s.name}</li>)}
      </ol>

      {notice && <div className="exam-notice" role="status"><span>{notice}</span><button type="button" className="btn-quiet" onClick={() => setNotice('')}>Got it</button></div>}
      {error && <div className="alert exam-alert" role="alert">{error}</div>}
      {timeUp && <div className="exam-notice hurry" role="status">Time&apos;s up for this section. Saving and moving on…</div>}

      <div className={`exam-body ${section.kind}`}>
        <section className="exam-question" aria-label={`Question ${qi + 1}`}>
          {question && (
            <>
              <div className="exam-q-head">
                <span className="exam-q-num">Q{qi + 1}</span>
                <span className="tag">{question.topic}</span>
                {section.kind === 'mcq' && (
                  <button type="button" className={`flag-btn${mine?.flagged ? ' on' : ''}`} aria-pressed={!!mine?.flagged}
                    onClick={() => save(question._id, { flagged: !mine?.flagged })} disabled={timeUp}>
                    {mine?.flagged ? 'Marked for review' : 'Mark for review'}
                  </button>
                )}
              </div>
              {section.kind === 'mcq' ? (
                <>
                  <QuestionText id={`eq-${question._id}`} number={qi + 1} question={question} />
                  <ul className="options" aria-label="Answer options">
                    {question.options.map((opt, i) => (
                      <li key={i}>
                        <button type="button" className={`option${mine?.answer === opt ? ' chosen' : ''}`} aria-pressed={mine?.answer === opt}
                          onClick={() => choose(opt)} disabled={timeUp}>
                          <span className="bubble" aria-hidden="true">{LETTERS[i]}</span><span className={codeOptions(question) ? 'opt-code' : undefined}>{opt}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="exam-nav">
                    <button type="button" className="btn btn-ghost" onClick={() => go(qi - 1)} disabled={qi === 0}>Previous</button>
                    {mine?.answer && <button type="button" className="btn-quiet" onClick={() => save(question._id, { answer: null })} disabled={timeUp}>Clear answer</button>}
                    <button type="button" className="btn" onClick={() => go(qi + 1)} disabled={qi === section.questions.length - 1}>Next</button>
                  </div>
                  <p className="small muted exam-keys">Keys: A to D to answer, ← and → to move.</p>
                </>
              ) : (
                <>
                  <ProblemText id={`eq-${question._id}`} number={qi + 1} text={question.questionText} />
                  {mine?.total ? <p className="best-so-far">Best so far: <b>{mine.passed} of {mine.total}</b> tests passed</p> : null}
                  <CodeRunner key={question._id} question={question} mockAttemptId={id} saved={mine} onResult={refresh} />
                  {section.questions.length > 1 && (
                    <div className="exam-nav">
                      <button type="button" className="btn btn-ghost" onClick={() => go(qi - 1)} disabled={qi === 0}>Previous problem</button>
                      <button type="button" className="btn btn-ghost" onClick={() => go(qi + 1)} disabled={qi === section.questions.length - 1}>Next problem</button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </section>

        <aside className="palette" aria-label="Question palette">
          <div className="palette-head">
            <b>{answered}</b> of {section.questions.length} {section.kind === 'coding' ? 'submitted' : 'answered'}
            {flagged > 0 && <span> · {flagged} marked</span>}
          </div>
          <ol className="palette-grid">
            {section.questions.map((q, i) => {
              const a = answers[q._id]
              const done = section.kind === 'coding' ? a?.total : a?.answer
              return (
                <li key={q._id}>
                  <button type="button" onClick={() => go(i)} aria-current={i === qi ? 'true' : undefined}
                    className={`pal${done ? ' done' : ''}${a?.flagged ? ' flagged' : ''}${i === qi ? ' here' : ''}`}
                    aria-label={`Question ${i + 1}${done ? ', answered' : ''}${a?.flagged ? ', marked for review' : ''}`}>
                    {i + 1}
                  </button>
                </li>
              )
            })}
          </ol>
          <ul className="palette-key small muted" aria-hidden="true">
            <li><i className="pal done" /> {section.kind === 'coding' ? 'Submitted' : 'Answered'}</li>
            {section.kind === 'mcq' && <li><i className="pal flagged" /> Marked</li>}
            <li><i className="pal" /> Not {section.kind === 'coding' ? 'submitted' : 'answered'}</li>
          </ul>
        </aside>
      </div>

      {confirm === 'section' && (
        <Confirm title={isLast ? 'Finish the test?' : `Submit ${section.name}?`} confirmLabel={isLast ? 'Finish and see my report' : 'Submit section'}
          onCancel={() => setConfirm(null)} onConfirm={() => act('next')}>
          <p>You have {section.kind === 'coding' ? 'submitted' : 'answered'} <b>{answered} of {section.questions.length}</b>{flagged ? `, with ${flagged} marked for review` : ''}. {Math.ceil(remaining / 60000)} minute{Math.ceil(remaining / 60000) === 1 ? '' : 's'} are still left.</p>
          <p className="muted">{isLast ? 'Your report opens straight away.' : "You can't come back to this section after submitting."}</p>
        </Confirm>
      )}
      {confirm === 'end' && (
        <Confirm title="End the whole test now?" confirmLabel="End test" danger onCancel={() => setConfirm(null)} onConfirm={() => act('end')}>
          <p>Everything you&apos;ve answered so far is marked. Sections you haven&apos;t reached count as unanswered.</p>
        </Confirm>
      )}
    </main>
  )
}
