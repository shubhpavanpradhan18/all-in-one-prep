import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { MODULES } from '../constants'

// Switches between the System Design question bank and the case studies.
export function DesignTabs({ current }) {
  return (
    <nav className="tabs link-tabs" aria-label="System design">
      <Link to="/practice/system_design" aria-current={current === 'questions' ? 'page' : undefined}>Practice questions</Link>
      <Link to="/practice/system_design/cases" aria-current={current === 'cases' ? 'page' : undefined}>Case studies</Link>
    </nav>
  )
}

const KIND = { hld: 'High-level design', lld: 'Low-level design' }

function CaseCard({ c }) {
  const p = c.progress
  return (
    <Link to={`/practice/system_design/cases/${c.slug}`} className={`case-card kind-${c.kind}`}>
      <span className="case-kind">{KIND[c.kind]} · {c.level}</span>
      <h2>{c.title}</h2>
      <p>{c.summary}</p>
      <span className="case-meta">
        {c.steps} steps
        <span className="case-checks" aria-label={`${p.correct} of ${c.questions} check questions right`}>
          {Array.from({ length: c.questions }, (_, i) => <i key={i} className={i < p.correct ? 'ok' : i < p.answered ? 'no' : ''} />)}
        </span>
      </span>
    </Link>
  )
}

export default function DesignCases() {
  const [cases, setCases] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api.get('/design/cases').then(({ data }) => setCases(data)).catch((err) => setError(errorMessage(err, 'Could not load the case studies.')))
  }, [])
  return (
    <main className="page">
      <nav className="module-switch" aria-label="Modules">
        {Object.entries(MODULES).map(([key, m]) => <NavLink key={key} to={`/practice/${key}`} className={key === 'system_design' ? 'active' : undefined}>{m.name}</NavLink>)}
      </nav>
      <div className="page-head">
        <h1>System Design</h1>
        <p>Walk through the classic interview problems one step at a time. Think about each step first, then compare with a model answer, and finish with a few check questions.</p>
      </div>
      <DesignTabs current="cases" />
      {error && <div className="alert" role="alert">{error}</div>}
      {!cases && !error && <div className="skeleton" style={{ height: 240 }} />}
      {cases && ['hld', 'lld'].map((kind) => (
        <section key={kind} className="case-group">
          <h2 className="case-group-title">{KIND[kind]}</h2>
          <p className="small muted">{kind === 'hld'
            ? 'Design a whole system: requirements, estimates, data, scaling and trade-offs. Asked by Amazon and product companies.'
            : 'Design the classes for one program: responsibilities, relationships and patterns. The design round freshers get most often.'}</p>
          <div className="case-cards">{cases.filter((c) => c.kind === kind).map((c) => <CaseCard key={c.slug} c={c} />)}</div>
        </section>
      ))}
    </main>
  )
}
