import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { COMPANIES, MODULES, TIERS } from '../constants'
import QuestionItem from '../components/QuestionItem'
import VideoPanel from '../components/VideoPanel'

// One page serves Aptitude, DSA and CS Fundamentals; the module comes from
// the URL (/practice/dsa). Tier and topic live in the URL too, so a
// filtered view can be bookmarked or shared with a friend.
export default function ModulePage() {
  const { module } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const tier = searchParams.get('tier') || ''
  const topic = searchParams.get('topic') || ''
  const company = searchParams.get('company') || ''

  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const info = MODULES[module]

  useEffect(() => {
    if (!info) return
    setLoading(true)
    setError('')
    const params = { module }
    if (tier) params.companyTier = tier
    if (company) params.company = company
    api.get('/questions', { params })
      .then((res) => setQuestions(res.data))
      .catch((err) => setError(errorMessage(err, 'Could not load questions.')))
      .finally(() => setLoading(false))
  }, [module, tier, company, info])

  // Topics come from the questions themselves, so the list never offers a
  // topic that has nothing in it.
  const topics = useMemo(
    () => [...new Set(questions.map((q) => q.topic))].sort(),
    [questions],
  )
  const visible = topic ? questions.filter((q) => q.topic === topic) : questions

  if (!info) return <Navigate to="/" replace />

  function setFilter(key, value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key === 'tier') next.delete('topic')
    setSearchParams(next)
  }

  return (
    <main className="page">
      <div className="page-head">
        <h1>{info.name}</h1>
        <p>{info.blurb} Pick a tier to match the companies you're preparing for.</p>
      </div>

      <div className="filters">
        <div>
          <div className="small" style={{ fontWeight: 700, marginBottom: '0.3rem' }}>Company tier</div>
          <div className="tier-tabs" role="group" aria-label="Company tier">
            <button className="tier-tab" aria-pressed={!tier} onClick={() => setFilter('tier', '')}>All tiers</button>
            {Object.entries(TIERS).map(([key, t]) => (
              <button key={key} className="tier-tab" aria-pressed={tier === key}
                title={t.detail} onClick={() => setFilter('tier', key)}>
                {t.name}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label htmlFor="topic">Topic</label>
          <select id="topic" value={topic} onChange={(e) => setFilter('topic', e.target.value)}>
            <option value="">All topics</option>
            {topics.map((t) => <option key={t} value={t}>{t}</option>)}
            {topic && !topics.includes(topic) && <option value={topic}>{topic}</option>}
          </select>
        </div>
        <div className="field">
          <label htmlFor="company">Company test</label>
          <select id="company" value={company} onChange={(e) => setFilter('company', e.target.value)}>
            <option value="">Any company</option>
            {COMPANIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      {tier && <p className="small muted" style={{ marginTop: '-0.75rem' }}>{TIERS[tier].detail}.</p>}
      {company && (
        <p className="small muted" style={{ marginTop: tier ? 0 : '-0.75rem' }}>
          Showing questions that match {company}'s test pattern. <Link to="/companies">See {company}'s full test format</Link>.
        </p>
      )}

      <div className="two-col">
        <div>
          {error && <div className="alert" role="alert">{error}</div>}
          {loading ? (
            <p className="muted">Loading questions…</p>
          ) : visible.length === 0 ? (
            <div className="empty">
              <p>No questions here yet{tier ? ` for ${TIERS[tier].name}` : ''}{topic ? ` in ${topic}` : ''}{company ? ` matching ${company}` : ''}.</p>
              <p className="small">Try another tier or topic, or ask Prep for a practice question.</p>
            </div>
          ) : (
            <div className="qsheet">
              {visible.map((q, i) => <QuestionItem key={q._id} number={i + 1} question={q} />)}
            </div>
          )}
        </div>
        <VideoPanel module={module} companyTier={tier} topic={topic} />
      </div>
    </main>
  )
}
