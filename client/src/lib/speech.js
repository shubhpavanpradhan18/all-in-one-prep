import { useCallback, useEffect, useRef, useState } from 'react'

export const SpeechRecognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window
export const READ_KEY = 'aiop-read-aloud'

export const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

// Reads interviewer messages aloud, preferring an Indian English voice.
export function speak(text) {
  if (!canSpeak) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  const voices = window.speechSynthesis.getVoices()
  u.voice = voices.find((v) => v.lang === 'en-IN') || voices.find((v) => v.lang?.startsWith('en')) || null
  u.lang = u.voice?.lang || 'en-IN'
  u.rate = 0.98
  window.speechSynthesis.speak(u)
}

// Dictation with the browser's speech recognition. Finished phrases are
// added to the answer box; the phrase being spoken shows faintly.
export function useDictation(onFinal) {
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const rec = useRef(null)
  const wanted = useRef(false)

  const stop = useCallback(() => { wanted.current = false; rec.current?.stop(); setListening(false); setInterim('') }, [])
  const start = useCallback(() => {
    if (!SpeechRecognition) return
    const r = new SpeechRecognition()
    r.lang = 'en-IN'; r.continuous = true; r.interimResults = true
    r.onresult = (e) => {
      let live = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript
        if (e.results[i].isFinal) onFinal(t.trim()); else live += t
      }
      setInterim(live)
    }
    // Browsers stop after a pause; keep going until the student stops it.
    r.onend = () => { if (wanted.current) { try { r.start() } catch { /* already started */ } } else setListening(false) }
    r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { wanted.current = false; setListening(false) } }
    rec.current = r; wanted.current = true
    try { r.start(); setListening(true) } catch { setListening(false) }
  }, [onFinal])
  useEffect(() => () => { wanted.current = false; rec.current?.stop() }, [])
  return { listening, interim, start, stop, supported: !!SpeechRecognition }
}
