// Shared two-panel layout for the login and register pages.
export default function AuthLayout({ children }) {
  return (
    <div className="auth-wrap">
      <section className="auth-side">
        <div>
          <div className="brand" style={{ color: '#fff' }}>
            <span className="brand-mark" aria-hidden="true" />
            All In One Prep
          </div>
        </div>
        <div>
          <div className="auth-bubbles" aria-hidden="true">
            <span /><span className="filled" /><span /><span />
          </div>
          <h1>Practise every placement round in one place.</h1>
          <p>
            Aptitude, DSA and CS fundamentals at the level each company actually tests,
            plus a resume checker and Prep, your study assistant.
          </p>
        </div>
        <p className="small">Built for our college's placement season.</p>
      </section>
      <section className="auth-form-side">
        <div className="auth-form">{children}</div>
      </section>
    </div>
  )
}
