import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'

import { READ_KEY, canSpeak, mmss, speak, useDictation } from '../lib/speech'

export default function InterviewRoom() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [iv, setIv] = useState(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState('')      // '' | 'answer' | 'finish'
  const [error, setError] = useState('')
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [readAloud, setReadAloud] = useState(() => { try { return localStorage.getItem(READ_KEY) === '1' } catch { return false } })
  const [elapsed, setElapsed] = useState(0)
  const askedAt = useRef(Date.now())
  const spokenCount = useRef(0)
  const bottom = useRef(null)
  const dialog = useRef(null)

  const addSpoken = useCallback((t) => setText((cur) => (cur ? `${cur.replace(/\s+$/, '')} ${t}` : t)), [])
  const dict = useDictation(addSpoken)

  const finish = useCallback(async () => {
    setBusy('finish'); setError('')
    try {
      await api.post(`/interviews/${id}/finish`, null, { slowOk: true })
      navigate(`/interview/report/${id}`, { replace: true })
    } catch (err) {
      setError(errorMessage(err, 'Your feedback could not be prepared. Try again.'))
      setBusy('')
    }
  }, [id, navigate])

  useEffect(() => {
    api.get(`/interviews/${id}`).then(({ data }) => {
      if (data.status === 'finished') navigate(`/interview/report/${id}`, { replace: true })
      else { spokenCount.current = readAloud ? data.turns.length - 1 : data.turns.length; setIv(data) }
    }).catch((err) => setError(errorMessage(err, 'Could not open the interview.')))
  }, [id, navigate]) // eslint-disable-line react-hooks/exhaustive-deps

  // New interviewer message: scroll to it, read it aloud if asked, restart the answer clock.
  useEffect(() => {
    if (!iv) return
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    const turns = iv.turns
    for (let i = spokenCount.current; i < turns.length; i++) if (turns[i].role === 'interviewer' && readAloud) speak(turns[i].text)
    spokenCount.current = turns.length
    askedAt.current = Date.now(); setElapsed(0)
    if (iv.done && busy !== 'finish') finish()
  }, [iv]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { const t = setInterval(() => setElapsed(Math.round((Date.now() - askedAt.current) / 1000)), 1000); return () => clearInterval(t) }, [])
  useEffect(() => () => { if (canSpeak) window.speechSynthesis.cancel() }, [])
  useEffect(() => {
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])
  useEffect(() => { if (confirmEnd) dialog.current?.showModal() }, [confirmEnd])

  async function send(skip = false) {
    if (busy || (!skip && !text.trim())) return
    dict.stop()
    setBusy('answer'); setError('')
    try {
      const { data } = await api.post(`/interviews/${id}/answer`, skip ? { skip: true } : { text, durationSec: elapsed }, { slowOk: true })
      setText('')
      setIv(data)
    } catch (err) {
      setError(errorMessage(err, 'Your answer could not be sent. Try again.'))
    } finally {
      setBusy('')
    }
  }

  function toggleRead() {
    const v = !readAloud
    setReadAloud(v)
    try { localStorage.setItem(READ_KEY, v ? '1' : '0') } catch { /* private mode */ }
    if (!v && canSpeak) window.speechSynthesis.cancel()
    if (v && iv) { const last = [...iv.turns].reverse().find((t) => t.role === 'interviewer'); if (last) speak(last.text) }
  }

  if (!iv) return <main className="exam"><div className="exam-loading">{error ? <div className="alert" role="alert">{error}</div> : 'Opening the interview room…'}</div></main>

  const qNum = Math.min(iv.current + 1, iv.total)
  const lastIsFollowUp = iv.turns.at(-1)?.kind === 'follow_up'

  return (
    <main className="exam interview">
      <header className="exam-bar">
        <div className="exam-title">
          <span className="brand-mark" aria-hidden="true" />
          <span><b>{iv.typeLabel} interview</b><small>{iv.company ? `${iv.company} · ` : ''}Question {qNum} of {iv.total}{lastIsFollowUp ? ' · follow-up' : ''}</small></span>
        </div>
        <ol className="iv-progress" aria-label={`Question ${qNum} of ${iv.total}`}>
          {Array.from({ length: iv.total }, (_, i) => <li key={i} className={i < iv.current ? 'done' : i === iv.current ? 'now' : ''} />)}
        </ol>
        <div className="exam-actions">
          {canSpeak && (
            <button type="button" className="btn-quiet" aria-pressed={readAloud} onClick={toggleRead}>{readAloud ? 'Reading aloud: on' : 'Read questions aloud'}</button>
          )}
          <button type="button" className="btn" onClick={() => setConfirmEnd(true)} disabled={!!busy}>End interview</button>
        </div>
      </header>

      <div className="iv-body">
        <ol className="iv-transcript" aria-live="polite">
          {iv.turns.map((t, i) => (
            <li key={i} className={`iv-msg ${t.role}${t.kind === 'skip' ? ' skipped' : ''}`}>
              <span className="iv-who" aria-hidden="true">{t.role === 'interviewer' ? 'IN' : 'You'}</span>
              <div>
                <span className="visually-hidden">{t.role === 'interviewer' ? 'Interviewer:' : 'You:'}</span>
                <p>{t.kind === 'skip' ? 'Skipped this question' : t.text}</p>
              </div>
            </li>
          ))}
          {busy === 'answer' && <li className="iv-msg interviewer thinking"><span className="iv-who" aria-hidden="true">IN</span><div><p><i /><i /><i /><span className="visually-hidden">The interviewer is replying</span></p></div></li>}
          {busy === 'finish' && <li className="iv-preparing" role="status">Preparing your feedback. This takes a few seconds…</li>}
        </ol>

        {!iv.done && (
          <div className="iv-composer">
            {error && <div className="alert" role="alert">{error}</div>}
            <label className="visually-hidden" htmlFor="iv-answer">Your answer</label>
            <textarea id="iv-answer" rows={4} value={text} maxLength={2000} disabled={!!busy}
              placeholder={dict.supported ? 'Type your answer, or press the microphone and speak' : 'Type your answer'}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send() } }} />
            {dict.interim && <p className="iv-interim" aria-hidden="true">{dict.interim}</p>}
            <div className="iv-controls">
              {dict.supported && (
                <button type="button" className={`mic-btn${dict.listening ? ' on' : ''}`} aria-pressed={dict.listening} onClick={dict.listening ? dict.stop : dict.start} disabled={!!busy}>
                  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
                  {dict.listening ? 'Stop' : 'Speak'}
                </button>
              )}
              <span className={`iv-clock${elapsed > 180 ? ' long' : ''}`} title="Time on this answer">{mmss(elapsed)}{elapsed > 180 ? ' · try to wrap up' : ''}</span>
              <span className="iv-spacer" />
              <button type="button" className="btn-quiet" onClick={() => send(true)} disabled={!!busy}>Skip question</button>
              <button type="button" className="btn" onClick={() => send()} disabled={!!busy || !text.trim()}>{busy === 'answer' ? 'Sending…' : 'Send answer'}</button>
            </div>
            <p className="small muted iv-tip">Ctrl + Enter sends. Aim for one to two minutes per answer.{dict.supported ? ' Voice typing uses your browser\'s speech service.' : ''}</p>
          </div>
        )}
        {iv.done && error && (
          <div className="iv-composer"><div className="alert" role="alert">{error}</div><button type="button" className="btn" onClick={finish} disabled={busy === 'finish'}>Try again</button></div>
        )}
        {/* Scrolling here keeps the newest question just above the answer box. */}
        <div ref={bottom} aria-hidden="true" />
      </div>

      {confirmEnd && (
        <dialog ref={dialog} className="modal modal-small" onClose={() => setConfirmEnd(false)} aria-labelledby="end-title">
          <h2 id="end-title">End the interview now?</h2>
          <p>You&apos;ll get feedback on the {iv.answeredCount || 'no'} question{iv.answeredCount === 1 ? '' : 's'} you&apos;ve answered so far.</p>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={() => dialog.current?.close()}>Keep going</button>
            <button type="button" className="btn btn-danger" onClick={() => { dialog.current?.close(); finish() }}>End and get feedback</button>
          </div>
        </dialog>
      )}
    </main>
  )
}
