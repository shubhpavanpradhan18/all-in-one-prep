import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { DRILL_TOPICS, STARTER_CODE } from '../constants'

const LANG_KEY = 'aiop-language'

// The language list is the same for every problem, so fetch it once.
let languagesPromise = null
function loadLanguages() {
  if (!languagesPromise) {
    languagesPromise = api.get('/questions/languages').then((r) => r.data).catch((err) => {
      languagesPromise = null
      throw err
    })
  }
  return languagesPromise
}

function savedLanguage() {
  try { return localStorage.getItem(LANG_KEY) || 'python' } catch { return 'python' }
}

// Tab inserts four spaces instead of leaving the editor; Ctrl/Cmd + Enter runs.
function handleKeys(e, setCode, onRun) {
  if (e.key === 'Tab' && !e.shiftKey) {
    e.preventDefault()
    const el = e.target
    const { selectionStart: s, selectionEnd: end, value } = el
    setCode(value.slice(0, s) + '    ' + value.slice(end))
    requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s + 4 })
  } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault()
    onRun()
  }
}

function Output({ label, text }) {
  return (
    <div className="run-io">
      <div className="run-io-label">{label}</div>
      <pre className="code-block">{text === '' ? '(nothing printed)' : text}</pre>
    </div>
  )
}

// One row per example: the mark, then the details when it did not pass.
function RunResults({ data }) {
  if (data.mode === 'custom') {
    const r = data.results[0]
    return (
      <div className="run-results" role="status">
        <p className="run-heading">Ran with your input{r.timeSec != null && ` in ${r.timeSec} s`}.</p>
        {r.verdict !== 'Ran' && <p className="run-verdict bad">{r.verdict}</p>}
        {r.detail && <pre className="code-block run-error">{r.detail}</pre>}
        <Output label="Your output" text={r.got} />
      </div>
    )
  }
  const passed = data.results.filter((r) => r.verdict === 'Passed').length
  return (
    <div className="run-results" role="status">
      <p className="run-heading">
        {passed === data.results.length ? 'All examples pass. Submit to run the hidden tests.' : `${passed} of ${data.results.length} examples pass.`}
      </p>
      {data.results.map((r, i) => (
        <div key={i} className="run-case">
          <p className={`run-verdict ${r.verdict === 'Passed' ? 'good' : 'bad'}`}>
            <span className={`mark ${r.verdict === 'Passed' ? 'mark-pass' : 'mark-fail'}`} aria-hidden="true" />
            Example {i + 1}: {r.verdict}
          </p>
          {r.verdict !== 'Passed' && (
            <>
              {r.detail && <pre className="code-block run-error">{r.detail}</pre>}
              <div className="run-io-grid">
                <Output label="Input" text={r.input} />
                <Output label="Expected" text={r.expected} />
                <Output label="Your output" text={r.got} />
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  )
}

// The submit result reads like a marked answer sheet: one bubble per test.
function SubmitResult({ data, question, inTest }) {
  const accepted = data.verdict === 'Accepted'
  const f = data.failedTest
  return (
    <div className={`result submit-result ${accepted ? 'is-accepted' : ''}`} role="status">
      <strong className={accepted ? 'right' : 'wrong'}>
        {accepted
          ? `Accepted. All ${data.total} tests passed${data.maxTimeSec != null ? `, slowest ${data.maxTimeSec} s` : ''}.`
          : `${data.verdict} on ${f.isSample ? 'example' : 'hidden test'} ${f.number}. ${data.passed} of ${data.total} tests passed.`}
      </strong>
      <ol className="marks" aria-label="Result of each test">
        {data.marks.map((ok, i) => (
          <li key={i} className={`mark ${ok ? 'mark-pass' : 'mark-fail'}`} title={`Test ${i + 1}: ${ok ? 'passed' : 'failed'}`}>
            <span className="visually-hidden">Test {i + 1} {ok ? 'passed' : 'failed'}</span>
          </li>
        ))}
      </ol>
      {f?.detail && <pre className="code-block run-error">{f.detail}</pre>}
      {f?.isSample && (
        <div className="run-io-grid">
          <Output label="Input" text={f.input} />
          <Output label="Expected" text={f.expected} />
          <Output label="Your output" text={f.got} />
        </div>
      )}
      {inTest && <p className="hint">Your best submission counts. Marks are shared out by tests passed.</p>}
      {f && !f.isSample && (
        <p className="hint">Hidden tests check edge cases the examples don&apos;t show. Think about empty, smallest and largest inputs, repeats and negative values.</p>
      )}
      {data.explanation && (
        <details className="approach" open={accepted}>
          <summary>{accepted ? 'The intended approach' : 'Stuck? See the intended approach'}</summary>
          <p>{data.explanation}</p>
        </details>
      )}
      {!inTest && question.module === 'dsa' && !question.templateId && DRILL_TOPICS.includes(question.topic) && (
        <p>
          <Link to={`/practice/dsa?set=drills&topic=${encodeURIComponent(question.topic)}`}>
            Practise more {question.topic.toLowerCase()} problems
          </Link>
        </p>
      )}
    </div>
  )
}

// In a mock test, pass mockAttemptId: Submit then goes to the test (best
// result counts, no approach shown) and the saved code is restored.
export default function CodeRunner({ question, onResult, mockAttemptId, saved }) {
  const [info, setInfo] = useState(null)
  const [language, setLanguage] = useState(saved?.language || savedLanguage)
  // Keep one draft per language so switching back never loses work.
  const [drafts, setDrafts] = useState(saved?.code ? { [saved.language]: saved.code } : {})
  const [useCustom, setUseCustom] = useState(false)
  const [customInput, setCustomInput] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [runData, setRunData] = useState(null)
  const [submitData, setSubmitData] = useState(null)
  const shownAt = useRef(0)

  useEffect(() => {
    shownAt.current = Date.now()
    loadLanguages().then(setInfo).catch(() => setInfo({ enabled: false, languages: [] }))
  }, [])

  const code = drafts[language] ?? STARTER_CODE[language] ?? ''
  const setCode = (value) => setDrafts((d) => ({ ...d, [language]: value }))
  const enabled = info?.enabled
  const id = question._id

  function pickLanguage(next) {
    setLanguage(next)
    try { localStorage.setItem(LANG_KEY, next) } catch { /* private mode */ }
  }

  async function send(kind) {
    if (busy || !enabled) return
    setBusy(kind)
    setError('')
    try {
      if (kind === 'run') {
        const { data } = await api.post(`/questions/${id}/run`, { language, code, customInput: useCustom ? customInput : undefined }, { slowOk: true })
        setRunData(data)
      } else {
        setRunData(null)
        const { data } = mockAttemptId
          ? await api.post(`/mock/attempts/${mockAttemptId}/code`, { questionId: id, language, code }, { slowOk: true })
          : await api.post(`/questions/${id}/submit`, {
            language, code, timeTakenSec: Math.round((Date.now() - shownAt.current) / 1000),
          }, { slowOk: true })
        setSubmitData(data)
        onResult?.(data.verdict === 'Accepted')
      }
    } catch (err) {
      setError(errorMessage(err, 'Could not reach the code runner.'))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="runner">
      <div className="runner-bar">
        <label htmlFor={`lang-${id}`}>Language</label>
        <select id={`lang-${id}`} value={language} onChange={(e) => pickLanguage(e.target.value)}>
          {(info?.languages?.length ? info.languages : Object.keys(STARTER_CODE).map((key) => ({ key, name: key }))).map((l) => (
            <option key={l.key} value={l.key}>{l.name}</option>
          ))}
        </select>
        {drafts[language] !== undefined && drafts[language] !== STARTER_CODE[language] && (
          <button type="button" className="btn-quiet" onClick={() => setCode(STARTER_CODE[language])}>Reset code</button>
        )}
      </div>

      <label className="visually-hidden" htmlFor={`code-${id}`}>Your code</label>
      <textarea
        id={`code-${id}`}
        className="code-area"
        wrap="off"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        onKeyDown={(e) => handleKeys(e, setCode, () => send('run'))}
        aria-describedby={`keys-${id}`}
      />
      <p className="hint" id={`keys-${id}`}>Tab indents. Ctrl + Enter runs.</p>

      <label className="custom-toggle">
        <input type="checkbox" checked={useCustom} onChange={(e) => setUseCustom(e.target.checked)} />
        Run with my own input
      </label>
      {useCustom && (
        <>
          <label className="visually-hidden" htmlFor={`stdin-${id}`}>Your input</label>
          <textarea
            id={`stdin-${id}`}
            className="code-area stdin-area"
            spellCheck={false}
            placeholder="Type input in the same format as the examples"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
          />
        </>
      )}

      {info && !enabled && (
        <p className="alert alert-info">Code running isn&apos;t switched on yet. You can still write your solution here and check it against the examples by hand.</p>
      )}

      <div className="runner-actions">
        <button type="button" className="btn btn-ghost" onClick={() => send('run')} disabled={!enabled || !!busy || !code.trim()}>
          {busy === 'run' ? 'Running…' : useCustom ? 'Run my input' : 'Run examples'}
        </button>
        <button type="button" className="btn" onClick={() => send('submit')} disabled={!enabled || !!busy || !code.trim()}>
          {busy === 'submit' ? 'Testing…' : 'Submit'}
        </button>
      </div>

      {error && <div className="alert" role="alert" style={{ marginTop: '0.75rem' }}>{error}</div>}
      {runData && !busy && <RunResults data={runData} />}
      {submitData && <SubmitResult data={submitData} question={question} inTest={!!mockAttemptId} />}
    </div>
  )
}
