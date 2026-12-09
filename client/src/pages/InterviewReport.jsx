import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'

const DIMENSIONS = {
  communication: 'Communication',
  technicalAccuracy: 'Technical accuracy',
  structure: 'Structure',
  confidence: 'Confidence',
}
const level = (n) => (n >= 8 ? 'good' : n >= 6 ? 'ok' : 'low')

function RatingBubbles({ rating }) {
  return (
    <span className="rating" role="img" aria-label={`Rated ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= rating ? 'on' : ''} />)}
    </span>
  )
}

export default function InterviewReport() {
  const { id } = useParams()
  const [iv, setIv] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get(`/interviews/${id}`).then(({ data }) => setIv(data)).catch((err) => setError(errorMessage(err, 'Could not load the feedback.')))
  }, [id])

  if (error) return <main className="page"><div className="alert" role="alert">{error}</div><Link to="/interview">Back to interviews</Link></main>
  if (!iv) return <main className="page"><div className="skeleton-list">{[0, 1].map((i) => <div key={i} className="skeleton-card"><span /><span /><span /></div>)}</div></main>
  if (iv.status !== 'finished') return <main className="page"><p>This interview is still running. <Link to={`/interview/${id}`}>Go back to it</Link>.</p></main>

  const r = iv.report
  if (!r) {
    return (
      <main className="page">
        <h1>No feedback for this one</h1>
        <p className="muted">The interview ended before any question was answered. Start a new one when you&apos;re ready.</p>
        <Link className="btn" to="/interview">Start an interview</Link>
      </main>
    )
  }

  return (
    <main className="page report">
      <section className="report-hero">
        <div>
          <p className="today-date">{iv.typeLabel} interview{iv.company ? ` · ${iv.company}` : ''} · {new Date(iv.finishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}</p>
          <div className="report-score"><b>{r.overall}</b><span>/10</span></div>
          <p><span className={`verdict ${level(r.overall)}`}>{r.verdict}</span></p>
          {r.summary && <p className="muted">{r.summary}</p>}
          <div className="today-actions">
            <Link className="btn" to="/interview">Practise again</Link>
          </div>
        </div>
        <dl className="dimension-list">
          {Object.entries(r.dimensions).map(([k, d]) => (
            <div key={k}>
              <dt><span>{DIMENSIONS[k] || k}</span><b className={`pct ${level(d.score)}`}>{d.score}/10</b></dt>
              <dd><span className="meter" aria-hidden="true"><span style={{ width: `${d.score * 10}%` }} /></span>{d.note && <small>{d.note}</small>}</dd>
            </div>
          ))}
        </dl>
      </section>

      {r.nextSteps?.length > 0 && (
        <section className="section">
          <h2>Practise next</h2>
          <ol className="next-steps">{r.nextSteps.map((s) => <li key={s}>{s}</li>)}</ol>
        </section>
      )}

      <section className="section">
        <h2>Question by question</h2>
        <ol className="review-list">
          {r.questions.map((q, i) => (
            <li key={i} className={`review-item iv-review ${q.rating >= 4 ? 'right' : q.rating >= 3 ? 'part' : 'wrong'}`}>
              <div className="review-head"><span className="review-num">{i + 1}</span><span className="tag">{q.area}</span><RatingBubbles rating={q.rating} /></div>
              <p className="iv-q">{q.question}</p>
              {q.skipped ? <p className="small muted">You skipped this question.</p> : (
                <details><summary>Your answer{q.answers.length > 1 ? 's' : ''}</summary>{q.answers.map((a, j) => <p key={j} className="iv-your">{a}</p>)}</details>
              )}
              {q.strengths && <p className="fb fb-good"><b>What worked:</b> {q.strengths}</p>}
              {q.improve && <p className="fb fb-improve"><b>To improve:</b> {q.improve}</p>}
              {q.modelAnswer && <p className="fb fb-model"><b>A strong answer would cover:</b> {q.modelAnswer}</p>}
            </li>
          ))}
        </ol>
        <p className="small muted">Feedback is written by AI against fixed points for each question. Use it as a guide, and practise with friends or seniors too.</p>
      </section>
    </main>
  )
}
