import { useEffect, useState } from 'react'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'

// Admins give people their role: contributors add questions, placement
// officers see class progress and post drives.
const ROLES = [
  ['student', 'Student'], ['contributor', 'Contributor'], ['placement_officer', 'Placement officer'], ['admin', 'Admin'],
]

export default function People() {
  const { user } = useAuth()
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  const load = () => api.get('/admin/users', { params: { q, role } }).then(({ data }) => setRows(data)).catch((err) => setError(errorMessage(err, 'Could not load people.')))
  useEffect(() => { load() }, [role]) // eslint-disable-line react-hooks/exhaustive-deps

  async function change(u, next) {
    setError(''); setSaved('')
    try {
      const { data } = await api.patch(`/admin/users/${u.id}/role`, { role: next })
      setRows((rs) => rs.map((r) => (r.id === u.id ? data : r)))
      setSaved(`${data.name} is now ${ROLES.find(([k]) => k === next)[1].toLowerCase()}.`)
    } catch (err) { setError(errorMessage(err, 'Could not change the role.')) }
  }

  return (
    <main className="page">
      <div className="page-head">
        <h1>People</h1>
        <p>Give classmates a role. Placement officers can see every student&apos;s progress, so choose faculty or trusted placement volunteers.</p>
      </div>
      <form className="pc-filters" onSubmit={(e) => { e.preventDefault(); load() }}>
        <div className="field"><label htmlFor="pp-q">Search</label><input id="pp-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or register number" /></div>
        <div className="field"><label htmlFor="pp-role">Role</label>
          <select id="pp-role" value={role} onChange={(e) => setRole(e.target.value)}><option value="">Everyone</option>{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <button className="btn btn-ghost" type="submit">Search</button>
      </form>
      {error && <div className="alert" role="alert">{error}</div>}
      {saved && <p className="small" role="status">{saved}</p>}
      {rows && (
        <div className="table-wrap">
          <table className="pc-table">
            <thead><tr><th>Name</th><th>Batch</th><th>Role</th></tr></thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <th>{u.name}<small>{u.email}</small></th>
                  <td>{u.batch || '–'}</td>
                  <td>
                    <label className="visually-hidden" htmlFor={`role-${u.id}`}>Role for {u.name}</label>
                    <select id={`role-${u.id}`} value={u.role} disabled={u.id === user.id} onChange={(e) => change(u, e.target.value)}>
                      {ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
