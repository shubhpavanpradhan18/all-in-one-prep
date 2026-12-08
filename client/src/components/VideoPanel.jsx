import { useEffect, useState } from 'react'
import api from '../api/client'

// Curated videos for whatever the student is practising right now.
// Links open on the video's own site; nothing is re-hosted here.
export default function VideoPanel({ module, companyTier, topic }) {
  const [videos, setVideos] = useState([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const params = { module }
    if (companyTier) params.companyTier = companyTier
    if (topic) params.topic = topic
    api.get('/resources', { params })
      .then((res) => setVideos(res.data))
      .catch(() => setVideos([]))
      .finally(() => setLoaded(true))
  }, [module, companyTier, topic])

  return (
    <aside className="side-panel" aria-label="Videos for this topic">
      <h3>Watch and learn</h3>
      {!loaded ? (
        <p className="small muted">Loading videos…</p>
      ) : videos.length === 0 ? (
        <p className="small muted">
          No videos for this selection yet. Contributors can suggest one from the Contribute page.
        </p>
      ) : (
        <ul className="video-list">
          {videos.map((v) => (
            <li key={v._id}>
              <a href={v.url} target="_blank" rel="noopener noreferrer">{v.title}</a>
              <div className="small muted">
                {[v.source, v.topic].filter(Boolean).join(', ')}
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}
