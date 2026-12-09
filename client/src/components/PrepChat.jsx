import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import api, { errorMessage } from '../api/client'

const GREETING = {
  role: 'assistant',
  content: "Hi, I'm Prep. Ask me about a doubt, a topic you're stuck on, interview tips, or how to use this site.",
  local: true, // shown on screen, never sent to the server
}

const SUGGESTIONS = [
  'What should I study next?',
  'Explain normalization in DBMS simply',
  'How do I answer "Tell me about yourself"?',
]

// Floating assistant available on every page. The conversation lives only
// in this component's state; the server doesn't store chats. Each request
// sends the recent messages plus the current page, so Prep knows where the
// student is.
export default function PrepChat() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([GREETING])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const location = useLocation()
  const listRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages, busy, open])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  async function send(text) {
    const content = text.trim()
    if (!content || busy) return
    const next = [...messages, { role: 'user', content }]
    setMessages(next)
    setInput('')
    setError('')
    setBusy(true)
    try {
      const history = next.filter((m) => !m.local).map(({ role, content }) => ({ role, content }))
      const { data } = await api.post('/prep/chat', {
        messages: history,
        context: { page: location.pathname, inTimedTest: false },
      }, { slowOk: true })
      setMessages([...next, { role: 'assistant', content: data.reply }])
    } catch (err) {
      setError(errorMessage(err, "Prep couldn't reply. Try again in a moment."))
    } finally {
      setBusy(false)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape') setOpen(false)
  }

  if (!open) {
    return (
      <button className="prep-launch" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className="brand-mark" aria-hidden="true" />
        Ask Prep
      </button>
    )
  }

  const onlyGreeting = messages.length === 1

  return (
    <section className="prep-panel" role="dialog" aria-label="Prep assistant" onKeyDown={handleKeyDown}>
      <div className="prep-head">
        <h2><span className="brand-mark" aria-hidden="true" style={{ borderColor: '#8fa8e6' }} />Prep</h2>
        <button onClick={() => setOpen(false)} aria-label="Close Prep">×</button>
      </div>

      <div className="prep-messages" ref={listRef} aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`msg msg-${m.role}`}>{m.content}</div>
        ))}
        {busy && <div className="msg msg-assistant muted">Prep is thinking…</div>}
        {error && <div className="msg msg-error" role="alert">{error}</div>}
      </div>

      {onlyGreeting && (
        <div className="prep-suggestions">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => send(s)}>{s}</button>
          ))}
        </div>
      )}

      <form className="prep-form" onSubmit={(e) => { e.preventDefault(); send(input) }}>
        <label htmlFor="prep-input" className="visually-hidden">Message Prep</label>
        <input id="prep-input" ref={inputRef} value={input} maxLength={2000}
          placeholder="Ask anything about placements" onChange={(e) => setInput(e.target.value)} />
        <button className="btn" type="submit" disabled={busy || !input.trim()}>Send</button>
      </form>
    </section>
  )
}
