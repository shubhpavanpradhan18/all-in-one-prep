import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { TIERS } from '../constants'

// How each company's hiring test is structured, from researched patterns.
// Each section links to matching practice on the platform where it exists.
export default function Companies() {
  const [patterns, setPatterns] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(null)

  useEffect(() => {
    api.get('/patterns')
      .then((res) => {
        setPatterns(res.data)
        if (res.data.length) setOpen(res.data[0].slug)
      })
      .catch((err) => setError(errorMessage(err, 'Could not load company patterns.')))
      .finally(() => setLoading(false))
  }, [])

  return (
    <main className="page">
      <div className="page-head">
        <h1>Company test patterns</h1>
        <p>
          What each company's online test looks like: the sections, how many questions, how much time, and
          what they cover. Patterns change between drives, so always confirm with your admit card or the
          placement cell.
        </p>
      </div>

      {error && <div className="alert" role="alert">{error}</div>}
      {loading && <p className="muted">Loading…</p>}
      {!loading && !error && patterns.length === 0 && (
        <div className="empty"><p>No company patterns yet. An admin can add them with the seed script.</p></div>
      )}

      <div className="company-list">
        {patterns.map((p) => {
          const isOpen = open === p.slug
          return (
            <section className="company" key={p.slug}>
              <button className="company-head" aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : p.slug)}>
                <span>
                  <span className="company-name">{p.testName}</span>
                  <span className="small muted">{p.roles}</span>
                </span>
                <span className="company-meta small">
                  <span className="tag">{TIERS[p.companyTier]?.name}</span>
                  <span className="muted">{p.totalTime}</span>
                  <span className="chevron" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                </span>
              </button>

              {isOpen && (
                <div className="company-body">
                  <p>{p.summary}</p>
                  <p className="small muted">Negative marking: {p.negativeMarking}</p>

                  <div className="table-wrap">
                    <table className="sections">
                      <thead>
                        <tr>
                          <th scope="col">Section</th>
                          <th scope="col">Questions</th>
                          <th scope="col">Time (min)</th>
                          <th scope="col">What it covers</th>
                          <th scope="col"><span className="visually-hidden">Practise</span></th>
                        </tr>
                      </thead>
                      <tbody>
                        {p.sections.map((s) => (
                          <tr key={s.name}>
                            <th scope="row">
                              {s.name}
                              {s.stage && <div className="small muted">{s.stage}</div>}
                            </th>
                            <td>{s.questions || '—'}</td>
                            <td>{s.minutes || '—'}</td>
                            <td>
                              {s.topics.join(', ')}
                              {s.notes && <div className="small muted">{s.notes}</div>}
                            </td>
                            <td>
                              {s.practice?.module ? (
                                <Link to={practiceLink(s.practice, p.company)}>Practise</Link>
                              ) : (
                                <span className="small muted">Not here yet</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {p.afterTest && <p><strong>After the test:</strong> {p.afterTest}</p>}

                  <details className="sources">
                    <summary className="small">
                      Sources, last checked {new Date(p.lastChecked).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
                    </summary>
                    <ul className="small">
                      {p.sources.map((src) => (
                        <li key={src.url}><a href={src.url} target="_blank" rel="noopener noreferrer">{src.title}</a></li>
                      ))}
                    </ul>
                  </details>
                </div>
              )}
            </section>
          )
        })}
      </div>
    </main>
  )
}

function practiceLink(practice, company) {
  const params = new URLSearchParams({ company })
  if (practice.topic) params.set('topic', practice.topic)
  return `/practice/${practice.module}?${params}`
}
