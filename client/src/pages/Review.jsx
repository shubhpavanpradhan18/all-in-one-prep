import { useEffect, useState } from 'react'
import api, { errorMessage } from '../api/client'
import { MODULES, TIERS } from '../constants'

const VERIFY_SOURCES = {
  'past-interview-experience': 'From a real interview',
  'senior-confirmed': 'Confirmed by a senior',
  'known-pattern': 'Matches a known test pattern',
}

export default function Review() {
  const [tab, setTab] = useState('questions')
  const [questions, setQuestions] = useState([])
  const [templates, setTemplates] = useState([])
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.get('/questions/pending'), api.get('/questions/pending-templates'), api.get('/resources/pending')])
      .then(([q, t, v]) => {
        setQuestions(q.data)
        setTemplates(t.data)
        setVideos(v.data)
        if (q.data.length === 0 && t.data.length > 0) setTab('templates')
      })
      .catch((err) => setError(errorMessage(err, 'Could not load submissions.')))
      .finally(() => setLoading(false))
  }, [])

  return (
    <main className="page">
      <div className="page-head">
        <h1>Review submissions</h1>
        <p>Approve what's accurate and pitched at the right tier. Rejected items are hidden from students.</p>
      </div>
      {error && <div className="alert" role="alert">{error}</div>}

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'questions'} onClick={() => setTab('questions')}>
          Questions ({questions.length})
        </button>
        <button role="tab" aria-selected={tab === 'templates'} onClick={() => setTab('templates')}>
          Generated ({templates.reduce((n, t) => n + t.count, 0)})
        </button>
        <button role="tab" aria-selected={tab === 'videos'} onClick={() => setTab('videos')}>
          Videos ({videos.length})
        </button>
      </div>

      {loading ? (
        <p className="muted">Loading…</p>
      ) : tab === 'templates' ? (
        templates.length === 0
          ? <div className="empty"><p>No generated questions waiting. Run the seed script to add them.</p></div>
          : (
            <>
              <p className="muted small">
                Each template produces many variants of one question type, and every variant's answer has already been
                recomputed and checked in code. Read the samples: if the wording, difficulty and explanation are right for
                students, approve the whole template.
              </p>
              {templates.map((t) => (
                <TemplateReview key={t.templateId} t={t}
                  onDone={() => setTemplates((list) => list.filter((x) => x.templateId !== t.templateId))} />
              ))}
            </>
          )
      ) : tab === 'questions' ? (
        questions.length === 0
          ? <div className="empty"><p>No questions waiting. New submissions appear here.</p></div>
          : questions.map((q) => (
            <QuestionReview key={q._id} q={q}
              onDone={() => setQuestions((list) => list.filter((x) => x._id !== q._id))} />
          ))
      ) : (
        videos.length === 0
          ? <div className="empty"><p>No videos waiting. New suggestions appear here.</p></div>
          : videos.map((v) => (
            <VideoReview key={v._id} v={v}
              onDone={() => setVideos((list) => list.filter((x) => x._id !== v._id))} />
          ))
      )}
    </main>
  )
}

function useDecision(endpoint, onDone) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function decide(body) {
    setBusy(true)
    setError('')
    try {
      await api.patch(endpoint, body)
      onDone()
    } catch (err) {
      setError(errorMessage(err, 'Could not save the decision.'))
      setBusy(false)
    }
  }
  return { busy, error, decide }
}

function QuestionReview({ q, onDone }) {
  const [verified, setVerified] = useState(false)
  const [verifiedSource, setVerifiedSource] = useState('past-interview-experience')
  const { busy, error, decide } = useDecision(`/questions/${q._id}/review`, onDone)

  return (
    <article className="review-item">
      <div className="q-meta">
        <span className="tag">{MODULES[q.module]?.name}</span>
        <span className="tag">{q.topic}</span>
        <span className="tag">{TIERS[q.companyTier]?.name}</span>
        <span className="tag">{q.type === 'mcq' ? 'Multiple choice' : 'Coding'}</span>
        {q.companyTags?.map((c) => <span className="tag" key={c}>{c}</span>)}
      </div>
      <p className="q-text">{q.questionText}</p>
      {q.type === 'mcq' && (
        <ul>
          {q.options.map((o, i) => (
            <li key={i} style={o === q.correctAnswer ? { color: 'var(--right)', fontWeight: 700 } : undefined}>
              {o}{o === q.correctAnswer ? ' (correct)' : ''}
            </li>
          ))}
        </ul>
      )}
      {q.explanation && <p className="small"><strong>Explanation:</strong> {q.explanation}</p>}
      <p className="small muted">Submitted by {q.createdBy?.name || 'unknown'}, source: {q.source}</p>

      {error && <div className="alert" role="alert">{error}</div>}
      <div className="review-actions">
        <button className="btn btn-good" disabled={busy}
          onClick={() => decide({ decision: 'approved', verified, verifiedSource })}>Approve</button>
        <button className="btn btn-bad" disabled={busy}
          onClick={() => decide({ decision: 'rejected' })}>Reject</button>
        <label>
          <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />
          Mark as verified
        </label>
        {verified && (
          <select aria-label="How it was verified" value={verifiedSource} onChange={(e) => setVerifiedSource(e.target.value)}>
            {Object.entries(VERIFY_SOURCES).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        )}
      </div>
    </article>
  )
}

function TemplateReview({ t, onDone }) {
  const { busy, error, decide } = useDecision(`/questions/templates/${encodeURIComponent(t.templateId)}/review`, onDone)
  return (
    <article className="review-item">
      <div className="q-meta">
        <span className="tag">{MODULES[t.module]?.name}</span>
        <span className="tag">{t.topic}</span>
        <span className="tag">{TIERS[t.companyTier]?.name}</span>
        <span className="tag">{t.count} variants</span>
      </div>
      <h3 style={{ marginBottom: '0.75rem' }}>Template: {t.templateId}</h3>
      <ol className="template-samples">
        {t.samples.map((s, i) => (
          <li key={i}>
            <div className="q-text" style={{ fontSize: 'var(--t-base)', marginBottom: '0.4rem' }}>{s.questionText}</div>
            <div className="small">
              Options: {s.options.map((o, j) => (
                <span key={j}>
                  <span className={o === s.correctAnswer ? 'sample-answer' : undefined}>{o}</span>
                  {j < s.options.length - 1 ? '  /  ' : ''}
                </span>
              ))}
            </div>
            <div className="small muted">{s.explanation}</div>
          </li>
        ))}
      </ol>
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="review-actions">
        <button className="btn btn-good" disabled={busy} onClick={() => decide({ decision: 'approved' })}>
          Approve all {t.count}
        </button>
        <button className="btn btn-bad" disabled={busy} onClick={() => decide({ decision: 'rejected' })}>
          Reject all {t.count}
        </button>
      </div>
    </article>
  )
}

function VideoReview({ v, onDone }) {
  const { busy, error, decide } = useDecision(`/resources/${v._id}/review`, onDone)
  return (
    <article className="review-item">
      <div className="q-meta">
        <span className="tag">{v.module}</span>
        {v.topic && <span className="tag">{v.topic}</span>}
        {v.companyTier && <span className="tag">{TIERS[v.companyTier]?.name}</span>}
      </div>
      <h3>{v.title}</h3>
      <p>
        <a href={v.url} target="_blank" rel="noopener noreferrer">Open the video</a> to check it before approving.
      </p>
      <p className="small muted">Suggested by {v.createdBy?.name || 'unknown'}{v.source ? `, from ${v.source}` : ''}</p>
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="review-actions">
        <button className="btn btn-good" disabled={busy} onClick={() => decide({ decision: 'approved' })}>Approve</button>
        <button className="btn btn-bad" disabled={busy} onClick={() => decide({ decision: 'rejected' })}>Reject</button>
      </div>
    </article>
  )
}
