import { useEffect, useState } from 'react'
import api, { errorMessage } from '../api/client'

// Posting drives and announcements for students. Each panel is a form on
// top (for a new item, or the one being edited) and the list below it.

const dateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '')
const nice = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const isPast = (d) => new Date(d).setHours(23, 59, 59, 999) < Date.now()

function useList(url) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const load = () => api.get(url).then(({ data }) => setItems(data)).catch((err) => setError(errorMessage(err, 'Could not load the list.')))
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return { items, error, setError, load }
}

function BatchPicker({ batches, value, onChange, multiple }) {
  if (multiple) {
    return (
      <fieldset className="batch-picker">
        <legend>Batches</legend>
        <p className="small muted">Leave all unticked to show it to every student.</p>
        {batches.map((b) => (
          <label key={b.name} className="check-field">
            <input type="checkbox" checked={value.includes(b.name)} onChange={(e) => onChange(e.target.checked ? [...value, b.name] : value.filter((x) => x !== b.name))} />
            {b.name}
          </label>
        ))}
        {!batches.length && <p className="small muted">No batches yet: students haven&apos;t entered one.</p>}
      </fieldset>
    )
  }
  return (
    <div className="field"><label htmlFor="ann-batch">Who sees it</label>
      <select id="ann-batch" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All students</option>
        {batches.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
      </select>
    </div>
  )
}

const EMPTY_DRIVE = { company: '', role: '', package: '', driveDate: '', applyBy: '', eligibility: '', batches: [], link: '', details: '' }

export function DrivesPanel({ batches }) {
  const { items, error, setError, load } = useList('/placement/drives')
  const [form, setForm] = useState(EMPTY_DRIVE)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function save(e) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      if (editing) await api.put(`/placement/drives/${editing}`, form)
      else await api.post('/placement/drives', form)
      setForm(EMPTY_DRIVE); setEditing(null); await load()
    } catch (err) { setError(errorMessage(err, 'Could not save the drive.')) } finally { setBusy(false) }
  }
  function edit(d) {
    setEditing(d._id)
    setForm({ ...EMPTY_DRIVE, ...d, driveDate: dateInput(d.driveDate), applyBy: dateInput(d.applyBy), batches: d.batches || [] })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  async function remove(d) {
    if (!window.confirm(`Delete the ${d.company} drive? Students will stop seeing it.`)) return
    try { await api.delete(`/placement/drives/${d._id}`); await load() } catch (err) { setError(errorMessage(err, 'Could not delete the drive.')) }
  }

  const upcoming = (items || []).filter((d) => !isPast(d.driveDate)).sort((a, b) => new Date(a.driveDate) - new Date(b.driveDate))
  const past = (items || []).filter((d) => isPast(d.driveDate))

  return (
    <div className="pc-notices">
      <form className="form-card" onSubmit={save}>
        <h2>{editing ? 'Edit drive' : 'Post a drive'}</h2>
        <div className="field-row">
          <div className="field"><label htmlFor="d-company">Company</label><input id="d-company" value={form.company} onChange={set('company')} required maxLength={80} /></div>
          <div className="field"><label htmlFor="d-role">Role</label><input id="d-role" value={form.role} onChange={set('role')} placeholder="Graduate Engineer Trainee" required maxLength={120} /></div>
          <div className="field"><label htmlFor="d-package">Package</label><input id="d-package" value={form.package} onChange={set('package')} placeholder="4.5 LPA" maxLength={60} /></div>
        </div>
        <div className="field-row">
          <div className="field"><label htmlFor="d-date">Drive date</label><input id="d-date" type="date" value={form.driveDate} onChange={set('driveDate')} required /></div>
          <div className="field"><label htmlFor="d-apply">Apply by</label><input id="d-apply" type="date" value={form.applyBy} onChange={set('applyBy')} /></div>
          <div className="field"><label htmlFor="d-link">Registration link</label><input id="d-link" type="url" value={form.link} onChange={set('link')} placeholder="https://" /></div>
        </div>
        <div className="field"><label htmlFor="d-elig">Eligibility</label><input id="d-elig" value={form.eligibility} onChange={set('eligibility')} placeholder="60% throughout, no active backlogs" maxLength={400} /></div>
        <div className="field"><label htmlFor="d-details">Details</label><textarea id="d-details" rows={3} value={form.details} onChange={set('details')} maxLength={1500} placeholder="Rounds, venue, documents to carry" /></div>
        <BatchPicker multiple batches={batches} value={form.batches} onChange={(v) => setForm((f) => ({ ...f, batches: v }))} />
        {error && <div className="alert" role="alert">{error}</div>}
        <div className="form-actions">
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Post drive'}</button>
          {editing && <button type="button" className="btn-quiet" onClick={() => { setEditing(null); setForm(EMPTY_DRIVE) }}>Cancel</button>}
        </div>
      </form>

      <section>
        <h2>Upcoming drives</h2>
        {items && !upcoming.length && <p className="muted small">No upcoming drives. Posted drives show on students&apos; home pages until the drive date.</p>}
        <ul className="admin-list">
          {upcoming.map((d) => (
            <li key={d._id}>
              <div>
                <b>{d.company}</b> · {d.role}{d.package ? ` · ${d.package}` : ''}
                <small>Drive {nice(d.driveDate)}{d.applyBy ? ` · apply by ${nice(d.applyBy)}` : ''} · {d.batches?.length ? d.batches.join(', ') : 'All students'}</small>
              </div>
              <span className="row-actions"><button type="button" className="btn-quiet" onClick={() => edit(d)}>Edit</button><button type="button" className="btn-quiet danger" onClick={() => remove(d)}>Delete</button></span>
            </li>
          ))}
        </ul>
        {past.length > 0 && (
          <details className="past-list"><summary>Past drives ({past.length})</summary>
            <ul className="admin-list">{past.map((d) => <li key={d._id}><div><b>{d.company}</b> · {d.role}<small>{nice(d.driveDate)}</small></div>
              <span className="row-actions"><button type="button" className="btn-quiet danger" onClick={() => remove(d)}>Delete</button></span></li>)}</ul>
          </details>
        )}
      </section>
    </div>
  )
}

const EMPTY_NOTE = { title: '', body: '', batch: '', pinned: false, expiresAt: '' }

export function AnnouncementsPanel({ batches }) {
  const { items, error, setError, load } = useList('/placement/announcements')
  const [form, setForm] = useState(EMPTY_NOTE)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  async function save(e) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      if (editing) await api.put(`/placement/announcements/${editing}`, form)
      else await api.post('/placement/announcements', form)
      setForm(EMPTY_NOTE); setEditing(null); await load()
    } catch (err) { setError(errorMessage(err, 'Could not save the announcement.')) } finally { setBusy(false) }
  }
  async function remove(a) {
    if (!window.confirm(`Delete "${a.title}"?`)) return
    try { await api.delete(`/placement/announcements/${a._id}`); await load() } catch (err) { setError(errorMessage(err, 'Could not delete it.')) }
  }
  const expired = (a) => a.expiresAt && isPast(a.expiresAt)

  return (
    <div className="pc-notices">
      <form className="form-card" onSubmit={save}>
        <h2>{editing ? 'Edit announcement' : 'New announcement'}</h2>
        <div className="field"><label htmlFor="a-title">Title</label><input id="a-title" value={form.title} onChange={set('title')} required maxLength={120} /></div>
        <div className="field"><label htmlFor="a-body">Message</label><textarea id="a-body" rows={4} value={form.body} onChange={set('body')} required maxLength={1500} /></div>
        <div className="field-row">
          <BatchPicker batches={batches} value={form.batch} onChange={(v) => setForm((f) => ({ ...f, batch: v }))} />
          <div className="field"><label htmlFor="a-exp">Show until</label><input id="a-exp" type="date" value={form.expiresAt} onChange={set('expiresAt')} /></div>
        </div>
        <label className="check-field"><input type="checkbox" checked={form.pinned} onChange={set('pinned')} /> Pin to the top</label>
        {error && <div className="alert" role="alert">{error}</div>}
        <div className="form-actions">
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Post announcement'}</button>
          {editing && <button type="button" className="btn-quiet" onClick={() => { setEditing(null); setForm(EMPTY_NOTE) }}>Cancel</button>}
        </div>
      </form>

      <section>
        <h2>Posted</h2>
        {items && !items.length && <p className="muted small">Nothing posted yet. Announcements show on students&apos; home pages.</p>}
        <ul className="admin-list">
          {(items || []).map((a) => (
            <li key={a._id} className={expired(a) ? 'is-past' : ''}>
              <div>
                <b>{a.pinned && <span className="pin">Pinned</span>}{a.title}</b>
                <small>{a.batch || 'All students'} · posted {nice(a.createdAt)}{a.expiresAt ? ` · ${expired(a) ? 'ended' : 'until'} ${nice(a.expiresAt)}` : ''}</small>
              </div>
              <span className="row-actions">
                <button type="button" className="btn-quiet" onClick={() => { setEditing(a._id); setForm({ ...EMPTY_NOTE, ...a, expiresAt: dateInput(a.expiresAt) }); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Edit</button>
                <button type="button" className="btn-quiet danger" onClick={() => remove(a)}>Delete</button>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
