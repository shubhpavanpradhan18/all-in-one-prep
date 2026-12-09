import { useState } from 'react'
import api, { errorMessage } from '../api/client'
import { TIERS } from '../constants'

export default function ResumeCheck() {
  const [file, setFile] = useState(null)
  const [targetRole, setTargetRole] = useState('Software Engineer')
  const [companyTier, setCompanyTier] = useState('A')
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!file) {
      setError('Choose your resume PDF first.')
      return
    }
    setError('')
    setBusy(true)
    setReport(null)
    try {
      const body = new FormData()
      body.append('resume', file)
      body.append('targetRole', targetRole)
      body.append('companyTier', companyTier)
      const { data } = await api.post('/resume/check', body, { slowOk: true })
      setReport(data)
    } catch (err) {
      setError(errorMessage(err, 'Could not check your resume.'))
    } finally {
      setBusy(false)
    }
  }

  const ai = report?.aiFeedback

  return (
    <main className="page">
      <div className="page-head">
        <h1>Resume check</h1>
        <p>
          Upload your resume as a PDF. You'll get a checklist of the basics recruiters look for, plus
          AI feedback for the role and companies you're targeting. Your file isn't stored.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="side-panel" style={{ position: 'static', paddingBottom: '1.1rem' }}>
        <div className="field">
          <label htmlFor="resume">Resume (PDF, up to 2 MB)</label>
          <input id="resume" type="file" accept="application/pdf"
            onChange={(e) => setFile(e.target.files[0] || null)} />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="role">Role you're applying for</label>
            <input id="role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="tier">Companies you're targeting</label>
            <select id="tier" value={companyTier} onChange={(e) => setCompanyTier(e.target.value)}>
              {Object.entries(TIERS).map(([k, t]) => (
                <option key={k} value={k}>{t.name}: {t.detail}</option>
              ))}
            </select>
          </div>
        </div>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Checking your resume…' : 'Check my resume'}
        </button>
      </form>

      {error && <div className="alert" role="alert" style={{ marginTop: '1rem' }}>{error}</div>}

      {report && (
        <div className="section two-col">
          <div>
            {ai ? (
              <>
                <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', marginBottom: '1rem' }}>
                  <div className="score-big" aria-label={`Score ${ai.overallScore} out of 100`}>{ai.overallScore}</div>
                  <div>
                    <h2 style={{ marginBottom: '0.25rem' }}>Overall</h2>
                    <div className="muted">{ai.summary}</div>
                  </div>
                </div>

                {ai.roleFit && (
                  <div className="feedback-block">
                    <h3>Fit for this role</h3>
                    <p>{ai.roleFit}</p>
                  </div>
                )}

                {ai.strengths?.length > 0 && (
                  <div className="feedback-block">
                    <h3>What's working</h3>
                    <ul>{ai.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  </div>
                )}

                {ai.improvements?.length > 0 && (
                  <div className="feedback-block">
                    <h3>What to improve</h3>
                    <ul>
                      {ai.improvements.map((imp, i) => (
                        <li key={i}>
                          <strong>{imp.section}:</strong> {imp.issue} <span className="muted">{imp.suggestion}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {ai.missingKeywords?.length > 0 && (
                  <div className="feedback-block">
                    <h3>Keywords to consider</h3>
                    <p className="small muted">Add these only if they're true for you.</p>
                    <ul className="keyword-list">
                      {ai.missingKeywords.map((k) => <li className="tag" key={k}>{k}</li>)}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <div className="notice">
                AI feedback isn't available right now. The checklist still applies, so start there.
              </div>
            )}
          </div>

          <aside className="side-panel">
            <h3>Basics checklist</h3>
            <p className="small muted">
              {report.rules.checks.filter((c) => c.passed).length} of {report.rules.checks.length} passed,
              {' '}{report.rules.wordCount} words.
            </p>
            <ul className="checklist">
              {report.rules.checks.map((c) => (
                <li key={c.id}>
                  <span className={`check-dot${c.passed ? ' pass' : ''}`}
                    role="img" aria-label={c.passed ? 'Passed' : 'Needs work'} />
                  <span>
                    <strong>{c.label}</strong>
                    {!c.passed && <div className="small muted">{c.tip}</div>}
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </main>
  )
}
