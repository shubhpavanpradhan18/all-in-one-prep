import { useState } from 'react'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { MODULES, TIERS } from '../constants'

const EMPTY_QUESTION = {
  module: 'aptitude', topic: '', subtopic: '', type: 'mcq', companyTier: 'A',
  companyTags: '', questionText: '', options: ['', '', '', ''], correctIndex: 0,
  explanation: '', codeTemplate: '', source: 'curated',
  testCases: [{ input: '', expectedOutput: '' }],
}

const EMPTY_VIDEO = {
  module: 'aptitude', topic: '', companyTier: 'A', title: '', url: '', source: '',
}

const RESOURCE_MODULES = {
  ...Object.fromEntries(Object.entries(MODULES).map(([k, m]) => [k, m.name])),
  mock_interview: 'Mock interviews',
  hr_gd: 'HR and group discussion',
}

export default function Contribute() {
  const [tab, setTab] = useState('question')
  return (
    <main className="page">
      <div className="page-head">
        <h1>Contribute</h1>
        <p>
          Add a question you were asked or a video that helped you. An admin reviews everything before
          students see it.
        </p>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'question'} onClick={() => setTab('question')}>Add a question</button>
        <button role="tab" aria-selected={tab === 'video'} onClick={() => setTab('video')}>Suggest a video</button>
      </div>
      {tab === 'question' ? <QuestionForm /> : <VideoForm />}
    </main>
  )
}

function QuestionForm() {
  const { user } = useAuth()
  const [f, setF] = useState(EMPTY_QUESTION)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setF({ ...f, [key]: e.target.value })

  function setOption(i, value) {
    const options = [...f.options]
    options[i] = value
    setF({ ...f, options })
  }

  function setTest(i, key, value) {
    setF({ ...f, testCases: f.testCases.map((t, j) => (j === i ? { ...t, [key]: value } : t)) })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    const options = f.options.map((o) => o.trim())
    const tests = f.testCases.filter((t) => t.input.trim() || t.expectedOutput.trim())
    if (f.type === 'mcq') {
      if (options.filter(Boolean).length < 2) return setError('Add at least two answer options.')
      if (!options[f.correctIndex]) return setError('The option marked correct is empty.')
      if (new Set(options.filter(Boolean)).size !== options.filter(Boolean).length) return setError('Two options are the same. Make each one different.')
    } else if (!tests.length || tests.some((t) => !t.expectedOutput.trim())) {
      return setError('Add at least one test case, each with the expected output.')
    }
    setBusy(true)
    try {
      await api.post('/questions', {
        module: f.module,
        topic: f.topic.trim(),
        subtopic: f.subtopic.trim() || undefined,
        type: f.type,
        companyTier: f.companyTier,
        companyTags: f.companyTags.split(',').map((t) => t.trim()).filter(Boolean),
        questionText: f.questionText.trim(),
        options: f.type === 'mcq' ? options.filter(Boolean) : undefined,
        correctAnswer: f.type === 'mcq' ? options[f.correctIndex] : undefined,
        explanation: f.explanation.trim() || undefined,
        codeTemplate: f.type === 'coding' ? f.codeTemplate : undefined,
        testCases: f.type === 'coding' ? tests : undefined,
        source: f.source,
      })
      setMessage('Question submitted. It goes live once an admin approves it.')
      setF({ ...EMPTY_QUESTION, module: f.module, companyTier: f.companyTier, topic: f.topic })
    } catch (err) {
      setError(errorMessage(err, 'Could not submit the question.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 720 }}>
      {message && <div className="success" role="status">{message}</div>}
      {error && <div className="alert" role="alert">{error}</div>}

      <div className="field-row">
        <div className="field">
          <label htmlFor="q-module">Module</label>
          <select id="q-module" value={f.module} onChange={set('module')}>
            {Object.entries(MODULES).map(([k, m]) => <option key={k} value={k}>{m.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="q-type">Question type</label>
          <select id="q-type" value={f.type} onChange={set('type')}>
            <option value="mcq">Multiple choice</option>
            <option value="coding">Coding problem</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="q-tier">Company tier</label>
          <select id="q-tier" value={f.companyTier} onChange={set('companyTier')}>
            {Object.entries(TIERS).map(([k, t]) => <option key={k} value={k}>{t.name}: {t.detail}</option>)}
          </select>
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="q-topic">Topic</label>
          <input id="q-topic" required placeholder="e.g. DBMS, Percentages, Graphs" value={f.topic} onChange={set('topic')} />
        </div>
        <div className="field">
          <label htmlFor="q-subtopic">Subtopic (optional)</label>
          <input id="q-subtopic" placeholder="e.g. Normalization" value={f.subtopic} onChange={set('subtopic')} />
        </div>
        <div className="field">
          <label htmlFor="q-companies">Companies that asked it (optional)</label>
          <input id="q-companies" placeholder="TCS, Infosys" value={f.companyTags} onChange={set('companyTags')} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="q-text">Question</label>
        <textarea id="q-text" required rows={4} value={f.questionText} onChange={set('questionText')} />
      </div>

      {f.type === 'mcq' ? (
        <fieldset className="field" style={{ border: 'none', padding: 0 }}>
          <legend style={{ fontWeight: 700, fontSize: 'var(--t-sm)', marginBottom: '0.4rem' }}>
            Answer options (select the correct one)
          </legend>
          {f.options.map((opt, i) => (
            <div key={i} style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: '0.5rem' }}>
              <input type="radio" name="correct" aria-label={`Option ${i + 1} is correct`}
                style={{ width: 'auto' }} checked={f.correctIndex === i}
                onChange={() => setF({ ...f, correctIndex: i })} />
              <input aria-label={`Option ${i + 1}`} value={opt} onChange={(e) => setOption(i, e.target.value)} />
            </div>
          ))}
        </fieldset>
      ) : (
        <>
          <div className="field">
            <label htmlFor="q-template">Starter code (optional)</label>
            <textarea id="q-template" className="code-area" spellCheck={false} value={f.codeTemplate} onChange={set('codeTemplate')} />
          </div>
          <fieldset className="field" style={{ border: 'none', padding: 0 }}>
            <legend style={{ fontWeight: 700, fontSize: 'var(--t-sm)', marginBottom: '0.4rem' }}>
              Test cases
            </legend>
            <span className="hint" style={{ display: 'block', marginBottom: '0.5rem' }}>
              The first test is shown to students as the example. The rest stay hidden and are used to check submissions.
            </span>
            {f.testCases.map((t, i) => (
              <div key={i} className="field-row" style={{ alignItems: 'flex-end' }}>
                <div className="field">
                  <label htmlFor={`t-in-${i}`}>Test {i + 1} input</label>
                  <textarea id={`t-in-${i}`} className="code-area" rows={3} spellCheck={false} value={t.input} onChange={(e) => setTest(i, 'input', e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor={`t-out-${i}`}>Expected output</label>
                  <textarea id={`t-out-${i}`} className="code-area" rows={3} spellCheck={false} value={t.expectedOutput} onChange={(e) => setTest(i, 'expectedOutput', e.target.value)} />
                </div>
                {f.testCases.length > 1 && (
                  <button type="button" className="btn btn-ghost" style={{ marginBottom: '1rem' }}
                    onClick={() => setF({ ...f, testCases: f.testCases.filter((_, j) => j !== i) })}>Remove</button>
                )}
              </div>
            ))}
            {f.testCases.length < 20 && (
              <button type="button" className="btn btn-ghost" onClick={() => setF({ ...f, testCases: [...f.testCases, { input: '', expectedOutput: '' }] })}>
                Add a test case
              </button>
            )}
          </fieldset>
        </>
      )}

      <div className="field">
        <label htmlFor="q-explanation">Explanation</label>
        <textarea id="q-explanation" rows={3} value={f.explanation} onChange={set('explanation')} />
        <span className="hint">Shown after a student answers. Explain why, not just what.</span>
      </div>

      {user.role === 'admin' && (
        <div className="field" style={{ maxWidth: 260 }}>
          <label htmlFor="q-source">Source</label>
          <select id="q-source" value={f.source} onChange={set('source')}>
            <option value="curated">Written or curated by us</option>
            <option value="ai-generated">AI-generated</option>
            <option value="crowdsourced">From a student</option>
          </select>
        </div>
      )}

      <button className="btn" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit question'}</button>
    </form>
  )
}

function VideoForm() {
  const [f, setF] = useState(EMPTY_VIDEO)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setF({ ...f, [key]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)
    try {
      await api.post('/resources', {
        type: 'video',
        module: f.module,
        topic: f.topic.trim() || undefined,
        companyTier: f.companyTier || undefined,
        title: f.title.trim(),
        url: f.url.trim(),
        source: f.source.trim() || undefined,
      })
      setMessage('Video suggested. It appears on the module page once an admin approves it.')
      setF({ ...EMPTY_VIDEO, module: f.module })
    } catch (err) {
      setError(errorMessage(err, 'Could not submit the video.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 720 }}>
      {message && <div className="success" role="status">{message}</div>}
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="field">
        <label htmlFor="v-title">Video title</label>
        <input id="v-title" required value={f.title} onChange={set('title')} />
      </div>
      <div className="field">
        <label htmlFor="v-url">Link</label>
        <input id="v-url" type="url" required placeholder="https://www.youtube.com/watch?v=…" value={f.url} onChange={set('url')} />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="v-module">Section</label>
          <select id="v-module" value={f.module} onChange={set('module')}>
            {Object.entries(RESOURCE_MODULES).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="v-topic">Topic (optional)</label>
          <input id="v-topic" value={f.topic} onChange={set('topic')} />
        </div>
        <div className="field">
          <label htmlFor="v-tier">Company tier</label>
          <select id="v-tier" value={f.companyTier} onChange={set('companyTier')}>
            <option value="">Any tier</option>
            {Object.entries(TIERS).map(([k, t]) => <option key={k} value={k}>{t.name}</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="v-source">Channel or site (optional)</label>
        <input id="v-source" placeholder="e.g. YouTube, the channel's name" value={f.source} onChange={set('source')} />
      </div>
      <button className="btn" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Suggest video'}</button>
    </form>
  )
}
