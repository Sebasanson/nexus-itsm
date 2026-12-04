import { useState } from 'react'
import './Login.css'

function Login({ onLogin, loading, error, notice }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    await onLogin(email.trim(), password)
    setPassword('')
  }

  return (
    <main className="login-page">
      <section className="login-panel">
        <div className="login-brand">
          <span className="brand-icon">N</span>
          <span>Nexus<span className="brand-light">ITSM</span></span>
        </div>

        <div className="login-content">
          <span className="login-eyebrow">SECURE SERVICE DESK</span>
          <h1>Welcome back</h1>
          <p className="login-intro">Sign in to manage your IT support workspace.</p>

          {notice && <div className="login-notice" role="status">{notice}</div>}
          {error && <div className="login-error" role="alert">{error}</div>}

          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="login-email">Work email</label>
            <input
              id="login-email"
              type="email"
              name="email"
              autoComplete="username"
              placeholder="you@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={loading}
            />

            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              disabled={loading}
            />

            <button className="primary-button login-submit" type="submit" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="login-help">Need access? Contact your IT administrator.</p>
        </div>

        <div className="login-footer">Nexus ITSM <span>·</span> IT operations workspace</div>
      </section>

      <aside className="login-showcase" aria-hidden="true">
        <div className="showcase-copy">
          <span>SUPPORT, IN ONE PLACE</span>
          <h2>Keep every request moving.</h2>
          <p>Track service requests, coordinate work, and keep your team connected.</p>
        </div>

        <div className="showcase-window">
          <div className="showcase-window-top">
            <div className="showcase-dots"><i /><i /><i /></div>
            <span>NEXUS WORKSPACE</span>
            <span className="showcase-avatar">IT</span>
          </div>
          <div className="showcase-window-body">
            <p className="showcase-label">TODAY AT A GLANCE</p>
            <div className="showcase-stats">
              <div><small>Open requests</small><strong>08</strong></div>
              <div><small>In progress</small><strong>12</strong></div>
              <div><small>Resolved</small><strong>34</strong></div>
            </div>
            <div className="showcase-ticket">
              <span className="showcase-ticket-icon">↗</span>
              <div><strong>Network access request</strong><small>INC-1043 · Updated just now</small></div>
              <span className="showcase-status">IN PROGRESS</span>
            </div>
            <div className="showcase-ticket muted">
              <span className="showcase-ticket-icon">✓</span>
              <div><strong>Device setup assistance</strong><small>INC-1042 · Updated 18 min ago</small></div>
              <span className="showcase-status resolved">RESOLVED</span>
            </div>
          </div>
        </div>
        <p className="showcase-caption">A clearer view of the work that keeps your business running.</p>
      </aside>
    </main>
  )
}

export default Login
