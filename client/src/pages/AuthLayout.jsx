// Shared two-panel layout for the login and register pages. The left panel
// is a small answer sheet: each row is something the app offers, with one
// bubble per row pencilled in as the page opens.
const ROWS = [
  { pick: 1, text: 'Aptitude and pseudocode at the level each company tests' },
  { pick: 3, text: 'Nearly a thousand coding problems with a built-in code runner' },
  { pick: 0, text: 'Timed mock tests that follow real company patterns' },
  { pick: 2, text: 'Prep, a study assistant, and a resume check' },
]

export default function AuthLayout({ children }) {
  return (
    <div className="auth-wrap">
      <section className="auth-side">
        <div className="brand" style={{ color: '#fff' }}>
          <span className="brand-mark" aria-hidden="true" />
          All In One Prep
        </div>
        <div>
          <h1>Practise every placement round in one place.</h1>
          <ol className="auth-sheet">
            {ROWS.map((r, i) => (
              <li key={i} style={{ '--row': i }}>
                <span className="auth-qn" aria-hidden="true">{i + 1}</span>
                <span className="auth-bubbles" aria-hidden="true">
                  {'ABCD'.split('').map((l, j) => <i key={l} className={j === r.pick ? 'fill' : ''}>{l}</i>)}
                </span>
                <span>{r.text}</span>
              </li>
            ))}
          </ol>
        </div>
        <p className="small">Built for our college&apos;s placement season.</p>
      </section>
      <section className="auth-form-side">
        <div className="auth-form">{children}</div>
      </section>
    </div>
  )
}
