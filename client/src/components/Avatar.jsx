import { useEffect, useState } from 'react'
import api from '../api/client'
import Character from './Character'

// A person's picture: their photo, their character, or their initials.
// Photos need the login token, so they are fetched as blobs and cached by
// user and version (a new upload changes the version).
const cache = new Map()
function loadPhoto(id, version) {
  const key = `${id}:${version}`
  if (!cache.has(key)) {
    cache.set(key, api.get(`/users/${id}/photo`, { responseType: 'blob', params: { v: version } })
      .then(({ data }) => URL.createObjectURL(data))
      .catch(() => { cache.delete(key); return null }))
  }
  return cache.get(key)
}

export const initialsOf = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')

export default function Avatar({ person, size = 36, animate = false, className = '' }) {
  const kind = person?.avatar?.kind || 'initials'
  const id = person?.id || person?._id
  const [src, setSrc] = useState(null)
  useEffect(() => {
    let live = true
    setSrc(null)
    if (kind === 'photo' && id && person?.photoVersion) loadPhoto(id, person.photoVersion).then((u) => { if (live) setSrc(u) })
    return () => { live = false }
  }, [kind, id, person?.photoVersion])

  const style = { width: size, height: size }
  if (kind === 'photo' && src) return <img className={`avatar-img ${className}`} src={src} alt="" style={style} />
  if (kind === 'character' && person?.avatar?.character) return <span className={`avatar-char ${className}`} style={style}><Character c={person.avatar.character} size={size} animate={animate} /></span>
  return <span className={`avatar ${className}`} style={{ ...style, fontSize: Math.max(11, size * 0.38) }} aria-hidden="true">{initialsOf(person?.name)}</span>
}
