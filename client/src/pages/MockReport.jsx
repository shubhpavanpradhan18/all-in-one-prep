import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { QuestionText, codeOptions } from '../components/QuestionItem'

const LETTERS = 'ABCDEFGH'
const mins = (sec) => (sec < 60 ? `${sec} s` : `${Math.round(sec / 60)} min`)
const level = (pct) => (pct >= 70 ? 'good' : pct >= 45 ? 'ok' : 'low')

function ReviewItem({ item, n }) {
  if (item.type === 'coding') {
    const title = (item.questionText || '').split('\n\n')[0]
    return (
      <li className={`review-item ${item.isCorrect ? 'right' : item.attempted ? 'part' : 'skip'}`}>
        <div className="review-head"><span className="review-num">{n}</span><b>{title}</b>
          <span className="review-marks">{item.marks} / {item.maxMarks}</span></div>
        <p className="small muted">{item.attempted ? `${item.passed} of ${item.total} tests passed (${item.verdict}) in ${item.language}` : 'Not submitted'}</p>
        {item.explanation && <details><summary>The intended approach</summary><p>{item.explanation}</p></details>}
      </li>
    )
  }
  return (
    <li className={`review-item ${item.isCorrect ? 'right' : item.attempted ? 'wrong' : 'skip'}`}>
      <div className="review-head"><span className="review-num">{n}</span><span className="tag">{item.topic}</span>
        <span className="review-marks">{item.isCorrect ? 'Correct' : item.attempted ? 'Wrong' : 'Not answered'}</span></div>
      <QuestionText id={`r-${item.questionId}`} number={n} question={item} />
      <ul className="options review-options">
        {(item.options || []).map((opt, i) => {
          const cls = ['option']
          if (opt === item.correctAnswer) cls.push('is-right')
          if (opt === item.yourAnswer) cls.push('chosen', opt === item.correctAnswer ? 'is-right' : 'is-wrong')
          return (
            <li key={i}><div className={cls.join(' ')}><span className="bubble" aria-hidden="true">{LETTERS[i]}</span><span className={codeOptions(item) ? 'opt-code' : undefined}>{opt}
              {opt === item.yourAnswer && <em className="review-you"> (your answer)</em>}{opt === item.correctAnswer && opt !== item.yourAnswer && <em className="review-you"> (correct)</em>}</span></div></li>
          )
        })}
      </ul>
      {item.explanation && <details open={!item.isCorrect}><summary>Explanation</summary><p>{item.explanation}</p></details>}
    </li>
  )
}

export default function MockReport() {
  const { id } = useParams()
  const [r, setR] = useState(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    api.get(`/mock/attempts/${id}/report`).then(({ data }) => setR(data)).catch((err) => setError(errorMessage(err, 'Could not load the report.')))
  }, [id])

  if (error) return <main className="page"><div className="alert" role="alert">{error}</div><Link to="/mock">Back to mock tests</Link></main>
  if (!r) return <main className="page"><div className="skeleton-list">{[0, 1].map((i) => <div key={i} className="skeleton-card"><span /><span /><span /></div>)}</div></main>

  const totalTime = r.sections.reduce((t, s) => t + s.timeUsedSec, 0)
  const trend = [...r.previous].reverse()
  const keep = (it) => filter === 'all' || (filter === 'wrong' && !it.isCorrect)
  let n = 0
  // Weakest topic in this test, and the module it belongs to.
  const weakest = r.topics[0] && r.topics[0].pct < 60 ? r.topics[0] : null
  const weakestModule = weakest && r.sections.flatMap((s) => s.items).find((i) => i.topic === weakest.topic)?.module

  return (
    <main className="page report">
      <section className="report-hero">
        <div>
          <p className="today-date">{r.testName} · {r.length === 'quick' ? 'Quick test' : 'Full test'} · {new Date(r.finishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}</p>
          <div className="report-score"><b>{Math.round(r.pct)}</b><span>%</span></div>
          <p className="muted">{r.marks} of {r.maxMarks} marks in {mins(totalTime)}</p>
          <div className="today-actions">
            <Link className="btn" to="/mock">Take another test</Link>
            {weakest && weakestModule && (
              <Link className="btn btn-ghost" to={`/practice/${weakestModule}?topic=${encodeURIComponent(weakest.topic)}`}>
                Practise {weakest.topic}
              </Link>
            )}
          </div>
        </div>
        {trend.length > 0 && (
          <figure className="trend-chart" aria-label={`Your last ${trend.length + 1} scores on this test`}>
            <div className="trend-bars">
              {[...trend, { pct: Math.round(r.pct), now: true }].map((t, i) => (
                <div key={i} className={`trend-bar${t.now ? ' now' : ''}`} style={{ '--h': `${Math.max(t.pct, 3)}%` }}><span>{t.pct}%</span></div>
              ))}
            </div>
            <figcaption className="small muted">This test, your earlier tries on the left</figcaption>
          </figure>
        )}
      </section>

      <section className="section">
        <h2>Sections</h2>
        <div className="section-scores">
          {r.sections.map((s) => {
            const pct = s.maxMarks ? Math.round((s.marks / s.maxMarks) * 100) : 0
            return (
              <div className="section-score" key={s.name}>
                <div className="section-score-head"><b>{s.name}</b><span className={`pct ${level(pct)}`}>{pct}%</span></div>
                <span className="meter" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
                <p className="small muted">
                  {s.marks} of {s.maxMarks} marks · {s.attempted} of {s.questions} {s.kind === 'coding' ? 'submitted' : 'answered'} · {mins(s.timeUsedSec)} of {s.minutes} min
                  {s.timedOut && <span className="timed-out"> · time ran out</span>}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {r.topics.length > 0 && (
        <section className="section">
          <h2>By topic</h2>
          <ul className="topic-map">
            {r.topics.map((t) => (
              <li key={t.topic}><span className={`topic-chip ${t.pct >= 75 ? 'good' : t.pct >= 50 ? 'ok' : 'low'}`}><span>{t.topic}</span><b>{t.correct}/{t.total}</b></span></li>
            ))}
          </ul>
        </section>
      )}

      <section className="section">
        <div className="review-bar">
          <h2>Answers</h2>
          <div className="module-switch" role="group" aria-label="Show">
            <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>All</button>
            <button type="button" className={filter === 'wrong' ? 'active' : ''} onClick={() => setFilter('wrong')}>Mistakes only</button>
          </div>
        </div>
        {r.sections.map((s) => (
          <div key={s.name} className="review-section">
            <h3>{s.name}</h3>
            <ol className="review-list">
              {s.items.map((it) => { n++; return keep(it) ? <ReviewItem key={it.questionId} item={it} n={n} /> : null })}
            </ol>
          </div>
        ))}
        {r.notIncluded?.length > 0 && (
          <details className="not-included"><summary>Not in this mock</summary><ul>{r.notIncluded.map((x) => <li key={x}>{x}</li>)}</ul></details>
        )}
      </section>
    </main>
  )
}
