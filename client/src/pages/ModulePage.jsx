import { useEffect, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { COMPANIES, MODULES, TIERS } from '../constants'
import QuestionItem from '../components/QuestionItem'
import VideoPanel from '../components/VideoPanel'

// One page serves Aptitude, DSA and CS Fundamentals; the module comes from
// the URL (/practice/dsa). Filters live in the URL too, so a filtered view
// can be bookmarked or shared. Questions load 20 at a time in a fixed
// shuffled order, so topics and question types come out mixed.
export default function ModulePage() {
  const { module } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const tier = searchParams.get('tier') || ''
  const topic = searchParams.get('topic') || ''
  const company = searchParams.get('company') || ''
  const fresh = searchParams.get('fresh') === '1'

  const [questions, setQuestions] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  const info = MODULES[module]

  function params(extra = {}) {
    const p = { module, ...extra }
    if (tier) p.companyTier = tier
    if (company) p.company = company
    return p
  }

  // First page whenever the filters change.
  useEffect(() => {
    if (!info) return
    setLoading(true)
    setError('')
    const p = params({ page: 1 })
    if (topic) p.topic = topic
    if (fresh) p.fresh = '1'
    api.get('/questions', { params: p })
      .then(({ data }) => {
        setQuestions(data.questions)
        setTotal(data.total)
        setPages(data.pages)
        setPage(1)
      })
      .catch((err) => setError(errorMessage(err, 'Could not load questions.')))
      .finally(() => setLoading(false))
  }, [module, tier, topic, company, fresh, info]) // eslint-disable-line react-hooks/exhaustive-deps

  // Topic list with counts, independent of paging.
  useEffect(() => {
    if (!info) return
    api.get('/questions/topics', { params: params() })
      .then(({ data }) => setTopics(data))
      .catch(() => setTopics([]))
  }, [module, tier, company, info]) // eslint-disable-line react-hooks/exhaustive-deps

  async function loadMore() {
    setLoadingMore(true)
    try {
      const p = params({ page: page + 1 })
      if (topic) p.topic = topic
      if (fresh) p.fresh = '1'
      const { data } = await api.get('/questions', { params: p })
      // Skip any duplicates if the list shifted between requests.
      setQuestions((prev) => {
        const seen = new Set(prev.map((q) => q._id))
        return [...prev, ...data.questions.filter((q) => !seen.has(q._id))]
      })
      setPage(data.page)
      setPages(data.pages)
    } catch (err) {
      setError(errorMessage(err, 'Could not load more questions.'))
    } finally {
      setLoadingMore(false)
    }
  }

  if (!info) return <Navigate to="/" replace />

  function setFilter(key, value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key === 'tier' || key === 'company') next.delete('topic')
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
            {topics.map((t) => <option key={t.topic} value={t.topic}>{t.topic} ({t.count})</option>)}
            {topic && !topics.some((t) => t.topic === topic) && <option value={topic}>{topic}</option>}
          </select>
        </div>
        <div className="field">
          <label htmlFor="company">Company test</label>
          <select id="company" value={company} onChange={(e) => setFilter('company', e.target.value)}>
            <option value="">Any company</option>
            {COMPANIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <label className="check-field">
          <input type="checkbox" checked={fresh} onChange={(e) => setFilter('fresh', e.target.checked ? '1' : '')} />
          Only questions I haven't tried
        </label>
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
          ) : questions.length === 0 ? (
            <div className="empty">
              {fresh ? (
                <p>You've tried every question that matches these filters. Untick "Only questions I haven't tried" to revise them.</p>
              ) : (
                <p>No questions here yet{tier ? ` for ${TIERS[tier].name}` : ''}{topic ? ` in ${topic}` : ''}{company ? ` matching ${company}` : ''}{fresh ? ' that you haven\'t tried' : ''}.</p>
              )}
              <p className="small">Try another tier or topic, or ask Prep for a practice question.</p>
            </div>
          ) : (
            <>
              <p className="small muted" aria-live="polite">
                Showing {questions.length} of {total} question{total === 1 ? '' : 's'}
              </p>
              <div className="qsheet">
                {questions.map((q, i) => <QuestionItem key={q._id} number={i + 1} question={q} />)}
              </div>
              {page < pages && (
                <div className="load-more">
                  <button className="btn btn-ghost" onClick={loadMore} disabled={loadingMore}>
                    {loadingMore ? 'Loading…' : `Load ${Math.min(20, total - questions.length)} more`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
        <VideoPanel module={module} companyTier={tier} topic={topic} />
      </div>
    </main>
  )
}
