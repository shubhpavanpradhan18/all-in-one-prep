import { useEffect, useRef, useState } from 'react'
import api, { errorMessage } from '../api/client'
import { TIERS } from '../constants'

const LETTERS = 'ABCDEFGH'

// One question on the sheet. MCQs are answered by filling a bubble; the
// server grades it and only then sends back the correct answer and
// explanation. Coding questions are logged as attempted until automatic
// code checking arrives in Phase 2.
export default function QuestionItem({ number, question }) {
  const [chosen, setChosen] = useState(null)
  const [result, setResult] = useState(null)
  const [code, setCode] = useState(question.codeTemplate || '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const shownAt = useRef(0)
  useEffect(() => {
    shownAt.current = Date.now()
  }, [])

  async function submit(answerGiven) {
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/attempts', {
        questionId: question._id,
        answerGiven,
        timeTakenSec: Math.round((Date.now() - shownAt.current) / 1000),
      })
      setResult(data)
    } catch (err) {
      setError(errorMessage(err, 'Could not save your answer.'))
      setChosen(null)
    } finally {
      setBusy(false)
    }
  }

  function choose(option) {
    if (result || busy) return
    setChosen(option)
    submit(option)
  }

  function optionClass(option) {
    const classes = ['option']
    if (option === chosen) classes.push('chosen')
    if (result) {
      if (option === result.correctAnswer) classes.push('is-answer')
      if (option === chosen) classes.push(result.isCorrect ? 'is-right' : 'is-wrong')
    }
    return classes.join(' ')
  }

  return (
    <article className="q" aria-labelledby={`q-${question._id}`}>
      <div className="q-num" aria-hidden="true">{number}</div>
      <div>
        <div className="q-meta">
          <span className="tag">{question.topic}</span>
          <span className="tag" title={TIERS[question.companyTier]?.detail}>
            {TIERS[question.companyTier]?.name}
          </span>
          {question.companyTags?.map((c) => <span className="tag" key={c}>{c}</span>)}
          {question.verified && (
            <span className="tag tag-verified" title="Confirmed from a real interview or a senior">
              Asked in a real interview
            </span>
          )}
        </div>

        <div className="q-text" id={`q-${question._id}`}>
          <span className="visually-hidden">Question {number}: </span>
          {question.questionText}
        </div>

        {question.type === 'mcq' ? (
          <ul className="options" aria-label="Answer options">
            {question.options.map((opt, i) => (
              <li key={i}>
                <button
                  type="button"
                  className={optionClass(opt)}
                  onClick={() => choose(opt)}
                  disabled={!!result || busy}
                  aria-pressed={opt === chosen}
                >
                  <span className="bubble" aria-hidden="true">{LETTERS[i]}</span>
                  <span>{opt}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div>
            <label className="visually-hidden" htmlFor={`code-${question._id}`}>Your code</label>
            <textarea
              id={`code-${question._id}`}
              className="code-area"
              spellCheck={false}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              disabled={!!result}
            />
            {!result && (
              <button className="btn" onClick={() => submit(code)} disabled={busy || !code.trim()}>
                {busy ? 'Saving…' : 'Submit my solution'}
              </button>
            )}
          </div>
        )}

        {error && <div className="alert" role="alert" style={{ marginTop: '0.75rem' }}>{error}</div>}

        {result && (
          <div className="result" role="status">
            {question.type === 'mcq' ? (
              <strong className={result.isCorrect ? 'right' : 'wrong'}>
                {result.isCorrect ? 'Correct.' : `Not quite. The answer is "${result.correctAnswer}".`}
              </strong>
            ) : (
              <strong>
                Saved. Code isn't checked automatically yet, so compare your approach with the explanation below.
              </strong>
            )}
            {result.explanation && <p>{result.explanation}</p>}
          </div>
        )}
      </div>
    </article>
  )
}
