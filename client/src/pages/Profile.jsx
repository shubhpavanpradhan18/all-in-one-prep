import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import Character, { DEFAULT_CHARACTER, PARTS, PART_LABELS } from '../components/Character'

// The student's profile: picture (photo, character or initials), academic
// details, target roles, skills and links. A live preview card at the top
// shows how it looks, with a strength meter listing what's missing.

const SIZE = 256 // photos are cropped to a square and resized before upload

// Centre-crops an image file to a square JPEG data URL in the browser.
function squareJpeg(file) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return reject(new Error('Choose a JPEG, PNG or WebP image.'))
    if (file.size > 12 * 1024 * 1024) return reject(new Error('That file is over 12 MB. Choose a smaller photo.'))
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const side = Math.min(img.width, img.height)
      const canvas = document.createElement('canvas')
      canvas.width = SIZE; canvas.height = SIZE
      canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, SIZE, SIZE)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file could not be read as an image.')) }
    img.src = url
  })
}

const fromUser = (u) => ({
  name: u.name, headline: u.headline || '', track: u.track || 'technical', batch: u.batch || '', collegeId: u.collegeId || '',
  degree: u.degree || '', specialisation: u.specialisation || '', college: u.college || '',
  gradYear: u.gradYear ?? '', cgpa: u.cgpa ?? '', targetRoles: u.targetRoles || [], skills: u.skills || [],
  links: { linkedin: u.links?.linkedin || '', github: u.links?.github || '', portfolio: u.links?.portfolio || '' },
  avatar: { kind: u.avatar?.kind || 'initials', character: u.avatar?.character || DEFAULT_CHARACTER },
})

function CharacterMaker({ value, onChange }) {
  const randomise = () => onChange(Object.fromEntries(Object.entries(PARTS).map(([k, list]) => [k, Math.floor(Math.random() * list.length)])))
  return (
    <div className="char-maker">
      <div className="char-preview"><Character c={value} size={132} /></div>
      <div className="char-parts">
        {Object.entries(PARTS).map(([part, list]) => (
          <fieldset key={part} className="char-part">
            <legend>{PART_LABELS[part]}</legend>
            <div className="char-options">
              {list.map((opt, i) => {
                const isColour = String(opt).startsWith('#')
                return (
                  <label key={i} className={`char-opt${value[part] === i ? ' on' : ''}${isColour ? ' swatch' : ''}`} title={isColour ? undefined : opt}>
                    <input type="radio" name={`ch-${part}`} checked={value[part] === i} onChange={() => onChange({ ...value, [part]: i })} />
                    {isColour ? <span className="swatch-dot" style={{ background: opt }} aria-label={`${PART_LABELS[part]} ${i + 1}`} /> : <span>{opt}</span>}
                  </label>
                )
              })}
            </div>
          </fieldset>
        ))}
        <button type="button" className="btn-quiet" onClick={randomise}>Surprise me</button>
      </div>
    </div>
  )
}

function SkillInput({ skills, onChange }) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const parts = draft.split(',').map((s) => s.trim()).filter(Boolean)
    const next = [...skills]
    for (const p of parts) if (!next.some((s) => s.toLowerCase() === p.toLowerCase()) && next.length < 15) next.push(p.slice(0, 30))
    onChange(next); setDraft('')
  }
  return (
    <div className="skill-input">
      <ul className="skill-chips">
        {skills.map((s) => <li key={s}>{s}<button type="button" aria-label={`Remove ${s}`} onClick={() => onChange(skills.filter((x) => x !== s))}>×</button></li>)}
      </ul>
      <div className="skill-add">
        <input id="p-skill" value={draft} placeholder={skills.length >= 15 ? 'Up to 15 skills' : 'Type a skill and press Enter'} disabled={skills.length >= 15}
          onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() } }} />
        <button type="button" className="btn btn-ghost" onClick={add} disabled={!draft.trim()}>Add</button>
      </div>
    </div>
  )
}

export default function Profile() {
  const { user, updateUser } = useAuth()
  const [params] = useSearchParams()
  const welcome = params.get('welcome') === '1'
  const [form, setForm] = useState(() => fromUser(user))
  const [options, setOptions] = useState(null)
  const [pictureTab, setPictureTab] = useState(user.avatar?.kind || 'initials')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)

  useEffect(() => { api.get('/auth/profile-options').then(({ data }) => setOptions(data)).catch(() => setOptions(null)) }, [])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const update = set
  const roles = options?.targetRoles?.[form.track] || []

  // The preview uses the unsaved form, so students see changes as they type.
  const preview = useMemo(() => ({ ...user, ...form, avatar: { kind: pictureTab === 'photo' && !user.photoVersion ? 'initials' : pictureTab, character: form.avatar.character } }), [user, form, pictureTab])

  async function save(e) {
    e?.preventDefault()
    setBusy(true); setStatus('')
    try {
      const body = { ...form, avatar: { kind: pictureTab === 'photo' && !user.photoVersion ? 'initials' : pictureTab, character: form.avatar.character } }
      const { data } = await api.patch('/auth/me', body)
      updateUser(data); setForm(fromUser(data))
      setStatus('Profile saved.')
    } catch (err) { setStatus(errorMessage(err, 'Could not save your profile.')) } finally { setBusy(false) }
  }

  async function choosePhoto(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoBusy(true); setStatus('')
    try {
      const dataUrl = await squareJpeg(file)
      const { data } = await api.put('/auth/me/photo', { dataUrl })
      updateUser(data); setPictureTab('photo'); setStatus('Photo uploaded.')
    } catch (err) { setStatus(err.response ? errorMessage(err, 'Could not upload the photo.') : err.message) } finally { setPhotoBusy(false) }
  }
  async function removePhoto() {
    setPhotoBusy(true)
    try { const { data } = await api.delete('/auth/me/photo'); updateUser(data); setPictureTab('initials'); setStatus('Photo removed.') }
    catch (err) { setStatus(errorMessage(err, 'Could not remove the photo.')) } finally { setPhotoBusy(false) }
  }

  const c = user.completeness || { pct: 0, missing: [] }
  const toggleRole = (r) => setForm((f) => ({ ...f, targetRoles: f.targetRoles.includes(r) ? f.targetRoles.filter((x) => x !== r) : f.targetRoles.length >= 5 ? f.targetRoles : [...f.targetRoles, r] }))
  const academic = [form.degree && `${form.degree}${form.specialisation ? ` (${form.specialisation})` : ''}`, form.college, form.gradYear && `Class of ${form.gradYear}`].filter(Boolean).join(' · ')

  return (
    <main className="page profile-page">
      {welcome && (
        <div className="welcome-note">
          <b>Welcome, {user.name.split(' ')[0]}.</b> Set up your profile so your home page, mock interviews and the drives you see fit what you&apos;re aiming for.
          You can skip this and <Link to="/">go to your home page</Link>; it&apos;s always here under Your profile.
        </div>
      )}

      <section className="profile-card" aria-label="Profile preview">
        <Avatar person={preview} size={104} animate className="profile-pic" />
        <div className="profile-id">
          <h1>{form.name || user.name}</h1>
          <p className="profile-headline">{form.headline || <span className="muted">Add a headline, such as “MCA student aiming for data analyst roles”</span>}</p>
          {academic && <p className="small muted">{academic}</p>}
          <ul className="role-chips small">
            <li className="track">{form.track === 'non_technical' ? 'Non-technical roles' : 'Technical roles'}</li>
            {form.targetRoles.map((r) => <li key={r}>{r}</li>)}
          </ul>
          <p className="profile-links small">
            {form.links.linkedin && <a href={form.links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>}
            {form.links.github && <a href={form.links.github} target="_blank" rel="noopener noreferrer">GitHub</a>}
            {form.links.portfolio && <a href={form.links.portfolio} target="_blank" rel="noopener noreferrer">Portfolio</a>}
          </p>
        </div>
        <div className="strength">
          <span className="small"><b>Profile strength</b> {c.pct}%</span>
          <span className="meter" aria-hidden="true"><span style={{ width: `${c.pct}%` }} /></span>
          {c.missing.length > 0 ? <ul className="small muted">{c.missing.slice(0, 4).map((m) => <li key={m.key}>Add {m.label}</li>)}</ul> : <p className="small">Your profile is complete.</p>}
        </div>
      </section>

      <form className="profile-form" onSubmit={save}>
        <section className="form-card">
          <h2>Picture</h2>
          <div className="tabs link-tabs" role="tablist" aria-label="Picture type">
            {[['photo', 'Photo'], ['character', 'Character'], ['initials', 'Initials']].map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={pictureTab === k} onClick={() => setPictureTab(k)}>{label}</button>
            ))}
          </div>
          {pictureTab === 'photo' && (
            <div className="photo-pick">
              <Avatar person={{ ...user, avatar: { kind: user.photoVersion ? 'photo' : 'initials' } }} size={96} />
              <div>
                <label className="btn btn-ghost file-btn">{photoBusy ? 'Uploading…' : user.photoVersion ? 'Change photo' : 'Upload a photo'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} disabled={photoBusy} />
                </label>
                {user.photoVersion && <button type="button" className="btn-quiet danger" onClick={removePhoto} disabled={photoBusy}>Remove photo</button>}
                <p className="small muted">A clear, front-facing photo works best. It&apos;s cropped to a square and only you and your placement cell can see it.</p>
              </div>
            </div>
          )}
          {pictureTab === 'character' && <CharacterMaker value={form.avatar.character} onChange={(ch) => setForm((f) => ({ ...f, avatar: { ...f.avatar, character: ch } }))} />}
          {pictureTab === 'initials' && <p className="small muted">Your initials are shown in a circle. You can switch to a photo or character any time.</p>}
        </section>

        <section className="form-card">
          <h2>About you</h2>
          <div className="field"><label htmlFor="p-name">Name</label><input id="p-name" value={form.name} onChange={set('name')} required maxLength={80} /></div>
          <div className="field"><label htmlFor="p-headline">Headline</label>
            <input id="p-headline" value={form.headline} onChange={set('headline')} maxLength={120} placeholder="MCA student · aspiring data analyst · Power BI and SQL" />
            <span className="hint">{form.headline.length}/120</span></div>
          <div className="field"><label htmlFor="p-email">Email</label><input id="p-email" value={user.email} disabled /></div>
        </section>

        <section className="form-card">
          <h2>Academic details</h2>
          <div className="field-row">
            <div className="field"><label htmlFor="p-degree">Degree</label>
              <select id="p-degree" value={form.degree} onChange={set('degree')}><option value="">Choose…</option>{(options?.degrees || []).map((d) => <option key={d}>{d}</option>)}</select></div>
            <div className="field"><label htmlFor="p-spec">Specialisation</label><input id="p-spec" value={form.specialisation} onChange={set('specialisation')} maxLength={80} placeholder="Data Science, Finance…" /></div>
          </div>
          <div className="field"><label htmlFor="p-college">College</label><input id="p-college" value={form.college} onChange={set('college')} maxLength={120} /></div>
          <div className="field-row">
            <div className="field"><label htmlFor="p-year">Year of passing</label><input id="p-year" type="number" min="2000" max="2040" value={form.gradYear} onChange={set('gradYear')} placeholder="2027" /></div>
            <div className="field"><label htmlFor="p-cgpa">CGPA (out of 10)</label><input id="p-cgpa" type="number" min="0" max="10" step="0.01" value={form.cgpa} onChange={set('cgpa')} placeholder="Optional" />
              <span className="hint">Shared with your placement cell to check drive eligibility.</span></div>
          </div>
          <div className="field-row">
            <div className="field"><label htmlFor="p-batch">Batch</label><input id="p-batch" placeholder="MCA 2025-27" value={form.batch} onChange={set('batch')} /></div>
            <div className="field"><label htmlFor="p-id">Register number</label><input id="p-id" value={form.collegeId} onChange={set('collegeId')} /></div>
          </div>
        </section>

        <section className="form-card">
          <h2>What you&apos;re aiming for</h2>
          <fieldset className="track-pick">
            <legend>I&apos;m preparing for</legend>
            <label className={form.track === 'technical' ? 'on' : ''}><input type="radio" name="track" value="technical" checked={form.track === 'technical'} onChange={update('track')} /><b>Technical roles</b><small>Software, testing, data and IT services</small></label>
            <label className={form.track === 'non_technical' ? 'on' : ''}><input type="radio" name="track" value="non_technical" checked={form.track === 'non_technical'} onChange={update('track')} /><b>Non-technical roles</b><small>Operations, sales, analyst and support</small></label>
          </fieldset>
          <fieldset className="role-pick">
            <legend>Target roles <span className="muted small">(up to 5)</span></legend>
            <div className="char-options">
              {roles.map((r) => (
                <label key={r} className={`char-opt${form.targetRoles.includes(r) ? ' on' : ''}`}>
                  <input type="checkbox" checked={form.targetRoles.includes(r)} onChange={() => toggleRole(r)} disabled={!form.targetRoles.includes(r) && form.targetRoles.length >= 5} />
                  <span>{r}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="field"><label htmlFor="p-skill">Skills</label><SkillInput skills={form.skills} onChange={(skills) => setForm((f) => ({ ...f, skills }))} /></div>
        </section>

        <section className="form-card">
          <h2>Links</h2>
          <div className="field"><label htmlFor="p-li">LinkedIn</label><input id="p-li" value={form.links.linkedin} onChange={(e) => setForm((f) => ({ ...f, links: { ...f.links, linkedin: e.target.value } }))} placeholder="linkedin.com/in/your-name" /></div>
          <div className="field"><label htmlFor="p-gh">GitHub</label><input id="p-gh" value={form.links.github} onChange={(e) => setForm((f) => ({ ...f, links: { ...f.links, github: e.target.value } }))} placeholder="github.com/your-name" /></div>
          <div className="field"><label htmlFor="p-pf">Portfolio</label><input id="p-pf" value={form.links.portfolio} onChange={(e) => setForm((f) => ({ ...f, links: { ...f.links, portfolio: e.target.value } }))} placeholder="https://" /></div>
        </section>

        <div className="form-actions profile-save">
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
          {status && <span className="small" role="status">{status}</span>}
        </div>
      </form>

      <p className="small muted privacy-note">
        Your college&apos;s placement cell can see your profile, practice progress, and mock test and interview scores, to plan training and check drive eligibility.
        Your answers to interview questions, your communication practice and your resume stay private to you.
      </p>
    </main>
  )
}
