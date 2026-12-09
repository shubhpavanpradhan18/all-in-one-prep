import { useEffect, useState } from 'react'

// Free hosting puts the server to sleep after a while without visitors, and
// the first request then takes up to a minute. Rather than a page that seems
// frozen, show a short note until the server answers.
export default function ServerWake() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const on = (e) => setSlow(!!e.detail)
    window.addEventListener('aiop-server-slow', on)
    return () => window.removeEventListener('aiop-server-slow', on)
  }, [])
  if (!slow) return null
  return (
    <div className="server-wake" role="status">
      <span className="wake-dot" aria-hidden="true" />
      Waking up the server. On free hosting this can take up to a minute after a quiet spell; your page will load by itself.
    </div>
  )
}
