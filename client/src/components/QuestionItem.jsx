import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { DRILL_TOPICS, tiersFor } from '../constants'
import CodeRunner from './CodeRunner'

const LETTERS = 'ABCDEFGH'

// Pseudocode questions are a prompt line, a blank line, then code. The code
// part goes in a monospace block so indentation and operators read the way
// they do in the real test.
// Coding problems are stored as blank-line-separated blocks: a title, the
// statement, then "Input format:", "Output format:", "Constraints:" and
// "Example" blocks. Give each its proper heading, and put examples in a
// monospace block so spacing in the input is exact.
const PROBLEM_LABELS = ['Input format:', 'Output format:', 'Constraints:']

export function ProblemText({ id, number, text }) {
  const [title, ...blocks] = text.split('\n\n')
  return (
    <div className="q-text problem" id={id}>
      <h3 className="problem-title">
        <span className="visually-hidden">Question {number}: </span>{title}
      </h3>
      {blocks.map((block, i) => {
        const label = PROBLEM_LABELS.find((l) => block.startsWith(l))
        if (label) {
          return (
            <div key={i} className="problem-part">
              <div className="problem-label">{label.slice(0, -1)}</div>
              <div>{block.slice(label.length).trim()}</div>
            </div>
          )
        }
        if (block.startsWith('Example')) {
          const [heading, ...rest] = block.split('\n')
          return (
            <div key={i} className="problem-part">
              <div className="problem-label">{heading}</div>
              <pre className="code-block">{rest.join('\n')}</pre>
            </div>
          )
        }
        return <p key={i}>{block}</p>
      })}
    </div>
  )
}

// Reading comprehension: instruction, passage, then the question itself.
function PassageText({ id, number, text }) {
  const at = text.indexOf('\n\nQuestion: ')
  const head = text.slice(0, at)
  const [instruction, ...rest] = head.split('\n\n')
  return (
    <div className="q-text passage-q" id={id}>
      <span className="visually-hidden">Question {number}: </span>
      <p className="passage-label">{instruction}</p>
      <blockquote className="passage">{rest.join('\n\n')}</blockquote>
      <p className="passage-question">{text.slice(at + '\n\nQuestion: '.length)}</p>
    </div>
  )
}

// Code reading: a prompt, then a snippet in one of four languages. Snippets
// with numbered lines (find the bug) get a line-number gutter so "Line 6"
// in the options is easy to find.
const CODE_LANG = /\b(Python|JavaScript|Java|C\+\+)(?=\s)/
export const isCodeReading = (q) => q.module === 'code_reading'
// Bug questions answer with a line of code, so their options read as code.
export const codeOptions = (q) => isCodeReading(q) && /^(Find|Fix) the Bug$/.test(q.topic)

function CodeText({ id, number, text }) {
  const at = text.indexOf('\n\n')
  const prompt = text.slice(0, at)
  const lines = text.slice(at + 2).split('\n')
  const numbered = lines.every((l) => /^\s*\d+ {2}/.test(l))
  const lang = (prompt.match(CODE_LANG) || [])[1]
  return (
    <div className="q-text code-q" id={id}>
      <span className="visually-hidden">Question {number}: </span>
      <p className="code-prompt">{prompt}</p>
      <div className="code-card">
        {lang && <span className={`code-lang lang-${lang.replace('++', 'pp').toLowerCase()}`}>{lang}</span>}
        <pre className={`code-block${numbered ? ' numbered' : ''}`}>
          {numbered
            ? lines.map((l, i) => {
                const m = l.match(/^\s*(\d+) {2}(.*)$/)
                return <span key={i} className="code-line"><span className="ln" aria-hidden="true">{m[1]}</span>{m[2] || ' '}{'\n'}</span>
              })
            : lines.join('\n')}
        </pre>
      </div>
    </div>
  )
}

// Data interpretation and Excel questions: intro, a table, then the question.
function TableText({ id, number, text }) {
  const [intro, ...rest] = text.split('\n\n')
  const ask = rest.pop()
  return (
    <div className="q-text" id={id}>
      <span className="visually-hidden">Question {number}: </span>
      <p className="code-prompt">{intro}</p>
      <pre className="code-block data-table">{rest.join('\n\n')}</pre>
      <p className="passage-question">{ask}</p>
    </div>
  )
}

export function QuestionText({ id, number, question }) {
  const text = question.questionText
  if (question.module === 'business' && /^(Data Interpretation|Excel Formulas)$/.test(question.topic) && text.split('\n\n').length >= 3) return <TableText id={id} number={number} text={text} />
  if (question.type === 'coding') return <ProblemText id={id} number={number} text={text} />
  if (isCodeReading(question) && text.includes('\n\n')) return <CodeText id={id} number={number} text={text} />
  if (question.topic === 'Reading Comprehension' && text.includes('\n\nQuestion: ')) return <PassageText id={id} number={number} text={text} />
  const split = question.topic === 'Pseudocode' ? text.indexOf('\n\n') : -1
  return (
    <div className="q-text" id={id}>
      <span className="visually-hidden">Question {number}: </span>
      {split === -1 ? text : (
        <>
          {text.slice(0, split)}
          <pre className="code-block">{text.slice(split + 2)}</pre>
        </>
      )}
    </div>
  )
}

// One question on the sheet. MCQs are answered by filling a bubble; the
// server grades it and only then sends back the correct answer and
// explanation. Coding problems get the code runner, which runs the code
// against the examples and hidden tests (see CodeRunner).
export default function QuestionItem({ number, question, onResult }) {
  const [chosen, setChosen] = useState(null)
  const [result, setResult] = useState(null)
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
      onResult?.(data.isCorrect)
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
          <span className="tag" title={tiersFor(question.module)[question.companyTier]?.detail}>
            {tiersFor(question.module)[question.companyTier]?.name}
          </span>
          {question.verified ? (
            <span className="tag tag-verified" title="Confirmed by a senior or from a real interview report">
              Asked in a real interview{question.companyTags?.length ? `: ${question.companyTags.join(', ')}` : ''}
            </span>
          ) : question.companyTags?.length > 0 && (
            // Unverified questions only claim to match a company's test
            // pattern, never that the company asked this exact question.
            <span className="tag" title={`Matches the test pattern of: ${question.companyTags.join(', ')}`}>
              {question.companyTags.length <= 2
                ? `Fits ${question.companyTags.join(' and ')} pattern`
                : `Fits ${question.companyTags.length} companies' patterns`}
            </span>
          )}
        </div>

        <QuestionText id={`q-${question._id}`} number={number} question={question} />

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
                  <span className={codeOptions(question) ? 'opt-code' : undefined}>{opt}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <CodeRunner question={question} onResult={onResult} />
        )}

        {error && <div className="alert" role="alert" style={{ marginTop: '0.75rem' }}>{error}</div>}

        {result && (
          <div className="result" role="status">
            <strong className={result.isCorrect ? 'right' : 'wrong'}>
              {result.isCorrect ? 'Correct.' : `Not quite. The answer is "${result.correctAnswer}".`}
            </strong>
            {result.explanation && <p>{result.explanation}</p>}
            {question.module === 'dsa' && !question.templateId && DRILL_TOPICS.includes(question.topic) && (
              <p>
                <Link to={`/practice/dsa?set=drills&topic=${encodeURIComponent(question.topic)}`}>
                  Practise more {question.topic.toLowerCase()} problems
                </Link>
              </p>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
