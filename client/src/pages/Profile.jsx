import { useState } from 'react'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'

// Your details. The batch decides which drives and announcements you see,
// and how the placement cell groups you.
export default function Profile() {
  const { user, updateUser } = useAuth()
  const [form, setForm] = useState({ name: user.name, batch: user.batch || '', collegeId: user.collegeId || '', track: user.track || 'technical' })
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const update = set

  async function save(e) {
    e.preventDefault()
    setBusy(true); setStatus('')
    try {
      const { data } = await api.patch('/auth/me', form)
      updateUser(data)
      setStatus('Details saved.')
    } catch (err) {
      setStatus(errorMessage(err, 'Could not save your details.'))
    } finally { setBusy(false) }
  }

  return (
    <main className="page narrow">
      <div className="page-head">
        <h1>Your details</h1>
        <p>Your track shapes your home page; your batch decides which placement drives and announcements you see.</p>
      </div>
      <form className="form-card" onSubmit={save}>
        <div className="field"><label htmlFor="p-name">Name</label><input id="p-name" value={form.name} onChange={set('name')} required /></div>
        <div className="field"><label htmlFor="p-email">Email</label><input id="p-email" value={user.email} disabled /></div>
        <div className="field"><label htmlFor="p-batch">Batch</label><input id="p-batch" placeholder="MCA 2025-27" value={form.batch} onChange={set('batch')} /></div>
        <div className="field"><label htmlFor="p-id">Register number</label><input id="p-id" value={form.collegeId} onChange={set('collegeId')} /></div>
        <fieldset className="track-pick">
          <legend>I&apos;m preparing for</legend>
          <label className={form.track === 'technical' ? 'on' : ''}><input type="radio" name="track" value="technical" checked={form.track === 'technical'} onChange={update('track')} /><b>Technical roles</b><small>Software, testing, data and IT services</small></label>
          <label className={form.track === 'non_technical' ? 'on' : ''}><input type="radio" name="track" value="non_technical" checked={form.track === 'non_technical'} onChange={update('track')} /><b>Non-technical roles</b><small>Operations, sales, analyst and support</small></label>
        </fieldset>
        <div className="form-actions">
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save details'}</button>
          {status && <span className="small" role="status">{status}</span>}
        </div>
      </form>
      <p className="small muted privacy-note">
        Your college&apos;s placement cell can see your practice progress, mock test scores and mock interview scores, to help plan training and drives.
        Your answers to interview questions and your resume stay private to you.
      </p>
    </main>
  )
}
