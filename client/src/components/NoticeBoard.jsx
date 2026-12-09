import { useEffect, useState } from 'react'
import api from '../api/client'

// The placement cell's announcements and upcoming drives, on the student's
// home page. Shows nothing at all when there is nothing to show.

const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', weekday: 'short' })
function daysLeft(d) {
  const ms = new Date(d).setHours(23, 59, 59, 999) - Date.now()
  const n = Math.ceil(ms / 86400000)
  if (n < 0) return null
  return n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`
}

export default function NoticeBoard() {
  const [data, setData] = useState(null)
  useEffect(() => { api.get('/notices').then(({ data }) => setData(data)).catch(() => setData(null)) }, [])
  if (!data || (!data.announcements.length && !data.drives.length)) return null
  return (
    <section className="section notice-board" aria-labelledby="notice-title">
      <h2 id="notice-title">From the placement cell</h2>
      <div className="notice-grid">
        {data.announcements.length > 0 && (
          <ul className="notices">
            {data.announcements.map((a) => (
              <li key={a._id} className={a.pinned ? 'pinned' : ''}>
                <h3>{a.pinned && <span className="pin">Pinned</span>}{a.title}</h3>
                <p>{a.body}</p>
                <small className="muted">{day(a.createdAt)}{a.batch ? ` · for ${a.batch}` : ''}</small>
              </li>
            ))}
          </ul>
        )}
        {data.drives.length > 0 && (
          <ul className="drives">
            {data.drives.map((d) => {
              const left = d.applyBy ? daysLeft(d.applyBy) : null
              return (
                <li key={d._id} className="drive">
                  <div className="drive-date" aria-hidden="true">
                    <b>{new Date(d.driveDate).getDate()}</b>
                    <span>{new Date(d.driveDate).toLocaleDateString('en-IN', { month: 'short' })}</span>
                  </div>
                  <div className="drive-body">
                    <h3>{d.company} <span>{d.role}</span></h3>
                    <p className="small">
                      Drive on {day(d.driveDate)}{d.package ? ` · ${d.package}` : ''}
                      {left && <> · <b className="apply-by">Apply {left}</b></>}
                    </p>
                    {d.eligibility && <p className="small muted">Eligibility: {d.eligibility}</p>}
                    {d.details && <p className="small">{d.details}</p>}
                    {d.link && <a className="small" href={d.link} target="_blank" rel="noopener noreferrer">Registration link</a>}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
