import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, useParams, useSearchParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { CODE_LANGUAGES, COMPANIES, MODULES, tiersFor } from '../constants'
import { DesignTabs } from './DesignCases'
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
  // Code reading snippets come in four languages; students can stick to theirs.
  const isCode = module === 'code_reading'
  const lang = isCode ? searchParams.get('lang') || '' : ''
  // DSA has two sets: hand-written core problems and generated pattern drills.
  const isDsa = module === 'dsa'
  const set = isDsa ? (searchParams.get('set') === 'drills' ? 'drills' : 'core') : ''

  const [questions, setQuestions] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [setTotals, setSetTotals] = useState({ core: null, drills: null })
  // Answers given on this page since it opened: true = right, false = wrong.
  const [session, setSession] = useState([])
  const [showFilters, setShowFilters] = useState(false)
  const activeFilters = [tier, topic, company, fresh, lang].filter(Boolean).length

  const info = MODULES[module]
  const TIERS = tiersFor(module)

  function params(extra = {}) {
    const p = { module, ...extra }
    if (tier) p.companyTier = tier
    if (company) p.company = company
    if (set) p.set = set
    if (lang) p.lang = lang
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
  }, [module, tier, topic, company, fresh, set, lang, info]) // eslint-disable-line react-hooks/exhaustive-deps

  // Topic list with counts, independent of paging.
  useEffect(() => {
    if (!info) return
    api.get('/questions/topics', { params: params() })
      .then(({ data }) => setTopics(data))
      .catch(() => setTopics([]))
  }, [module, tier, company, set, lang, info]) // eslint-disable-line react-hooks/exhaustive-deps

  // Counts for the two DSA tabs.
  useEffect(() => {
    if (!isDsa) return
    const base = { module, limit: 1 }
    Promise.all([api.get('/questions', { params: { ...base, set: 'core' } }), api.get('/questions', { params: { ...base, set: 'drills' } })])
      .then(([c, d]) => setSetTotals({ core: c.data.total, drills: d.data.total }))
      .catch(() => setSetTotals({ core: null, drills: null }))
  }, [module, isDsa])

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

  // A new module starts a new session. On phones the module strip scrolls,
  // so bring the current module into view.
  useEffect(() => {
    setSession([])
    document.querySelector('.module-switch a.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [module])

  if (!info) return <Navigate to="/" replace />

  function setFilter(key, value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key === 'tier' || key === 'company' || key === 'set') next.delete('topic')
    setSearchParams(next)
  }

  return (
    <main className="page">
      <nav className="module-switch" aria-label="Modules">
        {Object.entries(MODULES).map(([key, m]) => <NavLink key={key} to={`/practice/${key}`}>{m.name}</NavLink>)}
      </nav>
      <div className="page-head">
        <h1>{info.name}</h1>
        <p>{info.blurb} {module === 'code_reading' ? 'Pick a difficulty to match where you are.' : 'Pick a tier to match the companies you\'re preparing for.'}</p>
      </div>

      {module === 'system_design' && <DesignTabs current="questions" />}

      {isDsa && (
        <>
          <div className="tabs" role="tablist" aria-label="Problem set">
            <button role="tab" aria-selected={set === 'core'} onClick={() => setFilter('set', '')}>
              Core problems{setTotals.core !== null ? ` (${setTotals.core})` : ''}
            </button>
            <button role="tab" aria-selected={set === 'drills'} onClick={() => setFilter('set', 'drills')}>
              Pattern drills{setTotals.drills !== null ? ` (${setTotals.drills})` : ''}
            </button>
          </div>
          <p className="small muted" style={{ marginTop: '-0.75rem' }}>
            {set === 'core'
              ? 'Each core problem teaches a different technique. Start here.'
              : 'Drills repeat one technique in many disguises, so you learn to spot it in a new story. Every drill has its own hidden tests.'}
          </p>
        </>
      )}

      <button type="button" className="filters-toggle" aria-expanded={showFilters} aria-controls="filters" onClick={() => setShowFilters((v) => !v)}>
        Filters{activeFilters ? <span className="count">{activeFilters}</span> : null}
        <span aria-hidden="true">{showFilters ? '▴' : '▾'}</span>
      </button>
      <div className={`filters${showFilters ? ' open' : ''}`} id="filters">
        <div>
          <div className="small" style={{ fontWeight: 700, marginBottom: '0.3rem' }}>{isCode ? 'Difficulty' : 'Company tier'}</div>
          <div className="tier-tabs" role="group" aria-label={isCode ? 'Difficulty' : 'Company tier'}>
            <button className="tier-tab" aria-pressed={!tier} onClick={() => setFilter('tier', '')}>{isCode ? 'All levels' : 'All tiers'}</button>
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
        {isCode && (
          <div className="field">
            <label htmlFor="lang">Language</label>
            <select id="lang" value={lang} onChange={(e) => setFilter('lang', e.target.value)}>
              <option value="">All four languages</option>
              {CODE_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        )}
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
          {session.length > 0 && (
            <div className="session-strip" role="status">
              <span><b>{session.filter(Boolean).length}</b> of {session.length} right this session</span>
              <ol aria-hidden="true">
                {session.slice(-24).map((ok, i) => <li key={i} className={ok ? 'ok' : 'no'} />)}
              </ol>
            </div>
          )}
          {loading ? (
            <div className="skeleton-list" aria-label="Loading questions">
              {[0, 1, 2].map((i) => <div key={i} className="skeleton-card"><span /><span /><span /></div>)}
            </div>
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
                {questions.map((q, i) => (
                  <QuestionItem key={q._id} number={i + 1} question={q} onResult={(ok) => setSession((s) => [...s, ok])} />
                ))}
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
