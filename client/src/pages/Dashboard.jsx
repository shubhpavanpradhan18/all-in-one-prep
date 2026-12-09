import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { MODULES } from '../constants'
import NoticeBoard from '../components/NoticeBoard'

const WEEKDAYS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun']

// Monday-first weekday (0 = Monday) for a YYYY-MM-DD key.
const weekday = (key) => (new Date(`${key}T12:00:00Z`).getUTCDay() + 6) % 7
const longDate = (key) => new Date(`${key}T12:00:00Z`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const shortDate = (key) => new Date(`${key}T12:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const monthName = (key) => new Date(`${key}T12:00:00Z`).toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' })

function level(count, goal) {
  if (!count) return 0
  if (count >= goal) return 3
  return count >= goal / 2 ? 2 : 1
}

// Today's goal as a row of answer bubbles that get pencilled in.
function GoalBubbles({ done, goal }) {
  return (
    <ol className="goal" aria-label={`${Math.min(done, goal)} of ${goal} questions done today`}>
      {Array.from({ length: goal }, (_, i) => (
        <li key={i} className={i < done ? 'filled' : ''} style={{ '--i': i }} aria-hidden="true" />
      ))}
    </ol>
  )
}

// The last 12 weeks as an answer sheet: one column per week, one row per
// weekday, each day a bubble shaded by how much was practised.
function PracticeCalendar({ days, goal, today }) {
  const scroller = useRef(null)
  // On narrow screens the sheet scrolls sideways; start at the latest week.
  useEffect(() => { if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth }, [days])
  if (!days.length) return null
  const lead = weekday(days[0].date)
  const cells = [...Array(lead).fill(null), ...days]
  while (cells.length % 7) cells.push(null)
  const weeks = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  const active = days.filter((d) => d.count).length
  const total = days.reduce((s, d) => s + d.count, 0)

  return (
    <figure className="calendar">
      <div className="calendar-scroll" ref={scroller}>
        <div className="calendar-grid" style={{ '--weeks': weeks.length }} role="img"
          aria-label={`Practice calendar: ${total} questions on ${active} of the last ${days.length} days.`}>
          <div className="cal-corner" />
          {weeks.map((w, c) => {
            const first = w.find(Boolean)
            const prev = c > 0 ? weeks[c - 1].find(Boolean) : null
            const label = first && (!prev || monthName(prev.date) !== monthName(first.date)) ? monthName(first.date) : ''
            return <div key={`m${c}`} className="cal-month" style={{ gridColumn: c + 2 }}>{label}</div>
          })}
          {WEEKDAYS.map((d, r) => <div key={`d${r}`} className="cal-day" style={{ gridRow: r + 2 }}>{d}</div>)}
          {weeks.map((w, c) => w.map((d, r) => (
            <span
              key={`${c}-${r}`}
              className={d ? `cal-bubble lvl-${level(d.count, goal)}${d.date === today ? ' is-today' : ''}` : 'cal-empty'}
              style={{ gridColumn: c + 2, gridRow: r + 2 }}
              title={d ? `${shortDate(d.date)}: ${d.count ? `${d.count} question${d.count === 1 ? '' : 's'}, ${d.correct} correct` : 'no practice'}` : undefined}
            />
          )))}
        </div>
      </div>
      <figcaption className="calendar-key">
        <span>{active ? `${total} questions on ${active} days` : 'Your practice days will fill in here'}</span>
        <span className="key-scale" aria-hidden="true">
          Less <i className="cal-bubble lvl-0" /><i className="cal-bubble lvl-1" /><i className="cal-bubble lvl-2" /><i className="cal-bubble lvl-3" /> Goal met
        </span>
      </figcaption>
    </figure>
  )
}

// This week against last week, from the calendar data.
function WeekStats({ days }) {
  const sum = (list, k) => list.reduce((s, d) => s + d[k], 0)
  const week = days.slice(-7), prev = days.slice(-14, -7)
  const n = sum(week, 'count'), pn = sum(prev, 'count')
  const acc = n ? Math.round((sum(week, 'correct') / n) * 100) : null
  const best = days.reduce((b, d) => (d.count > (b?.count || 0) ? d : b), null)
  const change = n - pn
  return (
    <dl className="week-stats">
      <div><dt>Last 7 days</dt><dd><b>{n}</b> questions</dd>
        <dd className={`trend ${change >= 0 ? 'up' : 'down'}`}>{!pn && !n ? 'Nothing yet this week' : change === 0 ? 'Same as the week before' : `${change > 0 ? '+' : '−'}${Math.abs(change)} on the week before`}</dd></div>
      <div><dt>Accuracy this week</dt><dd><b>{acc == null ? '–' : `${acc}%`}</b></dd></div>
      <div><dt>Busiest day</dt><dd><b>{best ? best.count : '–'}</b>{best ? ` on ${shortDate(best.date)}` : ''}</dd></div>
    </dl>
  )
}

function todayMessage(a) {
  const left = a.goal - a.today.count
  if (left <= 0) return `Today's ${a.goal} are done. Anything more is a bonus.`
  if (a.today.count > 0) return `${left} more to reach today's goal of ${a.goal}.`
  if (a.streak > 0) return `Answer a question today to keep your ${a.streak}-day streak going.`
  return `Ten questions a day adds up fast. Pick any module to start.`
}

function topicLevel(pct) {
  if (pct >= 75) return 'good'
  if (pct >= 50) return 'ok'
  return 'low'
}

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      api.get('/attempts/progress'), api.get('/attempts/weak-topics'),
      api.get('/attempts/activity'), api.get('/attempts/topics'),
    ])
      .then(([p, w, a, t]) => setData({ progress: p.data, weak: w.data, activity: a.data, topics: t.data }))
      .catch((err) => setError(errorMessage(err, 'Could not load your progress.')))
  }, [])

  const firstName = user.name.split(' ')[0]
  const nonTech = user.track === 'non_technical'
  // Non-technical students see the modules their rounds use; everyone can still open the rest from Practice.
  const moduleKeys = nonTech ? ['aptitude', 'business'] : Object.keys(MODULES).filter((k) => k !== 'business')
  // Suggestions stay within the student's track.
  const weak = (data?.weak || []).filter((w) => moduleKeys.includes(w.module))
  const a = data?.activity
  const byModule = Object.fromEntries((data?.progress || []).map((p) => [p.module, p]))
  const nextTopic = weak[0]
  const startLink = nextTopic ? `/practice/${nextTopic.module}?topic=${encodeURIComponent(nextTopic.topic)}` : '/practice/aptitude'

  return (
    <main className="page dashboard" aria-busy={!data && !error}>
      {error && <div className="alert" role="alert">{error}</div>}

      <section className="today">
        <div className="today-main">
          <p className="today-date">{a ? longDate(a.today.date) : ' '}</p>
          <h1>Hi, {firstName}</h1>
          <p className="today-msg">{a ? todayMessage(a) : 'Loading your day…'}</p>
          <GoalBubbles done={a?.today.count || 0} goal={a?.goal || 10} />
          <div className="today-actions">
            <Link className="btn" to={startLink}>
              {a?.today.count ? 'Keep going' : `Start today's ${a?.goal || 10}`}
            </Link>
            {nextTopic && <span className="small muted">Picked for you: {nextTopic.topic}, your weakest topic</span>}
          </div>
        </div>
        <div className="streak-card">
          <span className="streak-num">{a ? a.streak : '–'}</span>
          <span className="streak-label">day streak</span>
          <span className="small muted">{a?.bestStreak ? `Best: ${a.bestStreak} day${a.bestStreak === 1 ? '' : 's'}` : 'Practise on consecutive days to build one'}</span>
          {a && (
            <ol className="week-dots" aria-label="Practice on each of the last 7 days">
              {a.days.slice(-7).map((d) => (
                <li key={d.date} className={d.count ? 'on' : ''}>
                  <span className="visually-hidden">{shortDate(d.date)}: {d.count ? 'practised' : 'no practice'}</span>
                  <i aria-hidden="true" />
                  <small aria-hidden="true">{new Date(`${d.date}T12:00:00Z`).toLocaleDateString('en-IN', { weekday: 'narrow', timeZone: 'UTC' })}</small>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      <NoticeBoard />

      <section className="section">
        <h2>Your practice sheet</h2>
        {a && (
          <div className="sheet-row">
            <PracticeCalendar days={a.days} goal={a.goal} today={a.today.date} />
            <WeekStats days={a.days} />
          </div>
        )}
      </section>

      <section className="section">
        <h2>Modules</h2>
        <div className="module-cards">
          {moduleKeys.map((key) => {
            const m = MODULES[key]
            const s = byModule[key]
            return (
              <Link className="module-card" to={`/practice/${key}`} key={key}>
                <span className="module-name">{m.name}</span>
                <span className="module-blurb">{m.blurb}</span>
                <span className="module-score">
                  {s ? <><b>{Math.round(s.accuracyPct)}</b>%</> : <span className="module-new">Not started</span>}
                </span>
                <span className="meter" aria-hidden="true"><span style={{ width: `${s ? s.accuracyPct : 0}%` }} /></span>
                <span className="module-foot">
                  <span>{s ? `${s.correctAttempts} of ${s.totalAttempts} correct` : 'Your score appears after the first answer'}</span>
                  <span className="module-go">{s ? 'Practise' : 'Start'}</span>
                </span>
              </Link>
            )
          })}
          {nonTech && (
            <Link className="module-card" to="/communication">
              <span className="module-name">Communication</span>
              <span className="module-blurb">Just a Minute, email writing and group discussions, with feedback on each attempt.</span>
              <span className="module-foot"><span>Spoken and written rounds</span><span className="module-go">Practise</span></span>
            </Link>
          )}
        </div>
      </section>

      <section className="section two-col">
        <div>
          <h2>Topic map</h2>
          {data && !data.topics.length && (
            <p className="muted">Every topic you practise shows up here, coloured by how often you get it right.</p>
          )}
          {data && data.topics.length > 0 && (
            <>
              <ul className="topic-map">
                {data.topics.slice(0, 24).map((t) => (
                  <li key={`${t.module}-${t.topic}`}>
                    <Link className={`topic-chip ${topicLevel(t.accuracyPct)}`} to={`/practice/${t.module}?topic=${encodeURIComponent(t.topic)}`}
                      title={`${t.total} answered in ${MODULES[t.module]?.name || t.module}`}>
                      <span>{t.topic}</span><b>{Math.round(t.accuracyPct)}%</b>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="topic-legend small muted">
                <span className="dot good" /> 75% or more <span className="dot ok" /> 50 to 74% <span className="dot low" /> under 50%
              </p>
            </>
          )}
        </div>

        <aside className="next-up">
          <h2>Next up</h2>
          <ul>
            {weak.slice(0, 3).map((w) => (
              <li key={`${w.module}-${w.topic}`}>
                <Link to={`/practice/${w.module}?topic=${encodeURIComponent(w.topic)}`}>
                  <span>Revise {w.topic}</span>
                  <small>{Math.round(w.accuracyPct)}% so far in {MODULES[w.module]?.name}</small>
                </Link>
              </li>
            ))}
            <li>
              <Link to="/mock">
                <span>Take a timed mock test</span>
                <small>Sections and timings that match each company&apos;s test</small>
              </Link>
            </li>
            <li>
              <Link to="/interview">
                <span>Practise a mock interview</span>
                <small>{nonTech ? 'Non-technical role, HR or managerial, with feedback' : 'Technical, HR or managerial, with feedback'}</small>
              </Link>
            </li>
            <li>
              <Link to="/communication">
                <span>{nonTech ? 'Practise a group discussion' : 'Practise communication'}</span>
                <small>JAM, email writing and group discussions</small>
              </Link>
            </li>
            <li>
              <Link to="/resume">
                <span>Check your resume</span>
                <small>A quick review against your target role</small>
              </Link>
            </li>
          </ul>
        </aside>
      </section>

      <p className="small muted privacy-note">
        Your college&apos;s placement cell can see your practice progress and your mock test and interview scores. <Link to="/profile">Keep your batch up to date</Link> so you see the right drives.
      </p>
    </main>
  )
}
