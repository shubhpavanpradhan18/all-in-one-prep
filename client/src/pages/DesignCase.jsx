import { Fragment, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import QuestionItem from '../components/QuestionItem'
import { DesignTabs } from './DesignCases'

// One case study: think about each step, reveal the model answer, see the
// architecture or the classes, then answer the check questions.

function Flow({ flow }) {
  return (
    <div className="flow" role="img" aria-label={`Architecture: ${flow.map((n) => (Array.isArray(n) ? n.join(' and ') : n)).join(', then ')}`}>
      {flow.map((node, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="flow-arrow" aria-hidden="true">→</span>}
          {Array.isArray(node)
            ? <div className="flow-stack">{node.map((n) => <span key={n} className="flow-node">{n}</span>)}</div>
            : <span className="flow-node">{node}</span>}
        </Fragment>
      ))}
    </div>
  )
}

function Classes({ classes }) {
  return (
    <div className="uml">
      {classes.map((c) => (
        <div key={c.name} className="uml-class">
          <div className="uml-name">{c.kind && <small>«{c.kind}»</small>}{c.name}</div>
          {c.fields.length > 0 && <ul className="uml-fields">{c.fields.map((f) => <li key={f}>{f}</li>)}</ul>}
          {c.methods.length > 0 && <ul className="uml-methods">{c.methods.map((m) => <li key={m}>{m}</li>)}</ul>}
        </div>
      ))}
    </div>
  )
}

export default function DesignCase() {
  const { slug } = useParams()
  const [c, setC] = useState(null)
  const [error, setError] = useState('')
  const [shown, setShown] = useState([])
  const [questions, setQuestions] = useState([])
  const [all, setAll] = useState([])

  useEffect(() => {
    setC(null); setShown([]); setError('')
    api.get(`/design/cases/${slug}`)
      .then(({ data }) => {
        setC(data)
        return api.get('/questions', { params: { module: 'system_design', topic: 'Case Studies', case: data.title, limit: 20 } })
      })
      .then(({ data }) => setQuestions(data.questions))
      .catch((err) => setError(errorMessage(err, 'Could not load this case study.')))
    api.get('/design/cases').then(({ data }) => setAll(data)).catch(() => setAll([]))
  }, [slug])

  if (error) return <main className="page"><div className="alert" role="alert">{error}</div><Link to="/practice/system_design/cases">All case studies</Link></main>
  if (!c) return <main className="page"><div className="skeleton" style={{ height: 320 }} /></main>

  const idx = all.findIndex((x) => x.slug === slug)
  const next = idx >= 0 ? all[idx + 1] : null
  const reveal = (i) => setShown((s) => (s.includes(i) ? s : [...s, i]))

  return (
    <main className="page case-page">
      <DesignTabs current="cases" />
      <p className="small"><Link to="/practice/system_design/cases">← All case studies</Link></p>
      <div className="page-head">
        <span className="case-kind">{c.kind === 'hld' ? 'High-level design' : 'Low-level design'} · {c.level}</span>
        <h1>{c.title}</h1>
        <p>{c.summary}</p>
      </div>
      <div className="case-toolbar">
        <span className="small muted">{shown.length} of {c.steps.length} steps revealed</span>
        <button type="button" className="btn-quiet" onClick={() => setShown(shown.length === c.steps.length ? [] : c.steps.map((_, i) => i))}>
          {shown.length === c.steps.length ? 'Hide all answers' : 'Show all answers'}
        </button>
      </div>

      <ol className="case-steps">
        {c.steps.map((s, i) => {
          const open = shown.includes(i)
          return (
            <li key={s.title} className={`case-step${open ? ' open' : ''}`}>
              <h2>{s.title}</h2>
              <p className="case-prompt">{s.prompt}</p>
              {open ? (
                <ul className="case-points">{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
              ) : (
                <button type="button" className="btn btn-ghost" onClick={() => reveal(i)}>I've thought about it. Show the model answer</button>
              )}
            </li>
          )
        })}
      </ol>

      <section className="case-section">
        <h2>{c.flow ? 'The architecture' : 'The classes'}</h2>
        {c.flow ? <Flow flow={c.flow} /> : <Classes classes={c.classes} />}
      </section>

      <section className="case-section">
        <h2>Check yourself</h2>
        <div className="qsheet">
          {questions.map((q, i) => <QuestionItem key={q._id} number={i + 1} question={q} />)}
        </div>
      </section>

      {next && (
        <Link className="case-next" to={`/practice/system_design/cases/${next.slug}`}>
          <small>Next case study</small>{next.title}
        </Link>
      )}
    </main>
  )
}
