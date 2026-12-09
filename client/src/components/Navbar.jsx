import { useEffect, useRef, useState } from 'react'
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Simple line icons for the phone tab bar, drawn to match the bubble style.
const icon = (paths) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {paths}
  </svg>
)
const ICONS = {
  home: icon(<><path d="M4 11.5 12 5l8 6.5" /><path d="M6.5 10v9h11v-9" /></>),
  practice: icon(<><circle cx="7" cy="8" r="2.5" /><circle cx="7" cy="16" r="2.5" /><path d="M12 8h7M12 16h7" /></>),
  mock: icon(<><circle cx="12" cy="13" r="7" /><path d="M12 9.5V13l2.5 1.5M10 3h4" /></>),
  companies: icon(<><path d="M4 20V8l6-3v15M10 20V10l10 3v7M3 20h18" /></>),
  interview: icon(<><path d="M4 5h16v10H9l-5 4z" /><path d="M8 9h8M8 12h5" /></>),
  resume: icon(<><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4M10 12h5M10 16h5" /></>),
}

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
}

function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { pathname } = useLocation()
  const canContribute = user.role === 'contributor' || user.role === 'admin'
  const canPlace = user.role === 'placement_officer' || user.role === 'admin'

  // Close on navigation, outside click and Escape.
  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  return (
    <div className="user-menu" ref={ref}>
      <button type="button" className="avatar-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
        <span className="avatar-name">{user.name.split(' ')[0]}</span>
        <span className="visually-hidden">Account menu</span>
      </button>
      {open && (
        <div className="user-pop" role="menu">
          <div className="who">
            <strong>{user.name}</strong>
            <span className="small muted">{user.email}</span>
          </div>
          <Link role="menuitem" to="/companies" className="menu-phone-only">Company test patterns</Link>
          <Link role="menuitem" to="/communication" className="menu-phone-only">Communication practice</Link>
          <Link role="menuitem" to="/profile">Your details</Link>
          {canPlace && <Link role="menuitem" to="/placement" className="menu-phone-only">Placement cell</Link>}
          {canContribute && <Link role="menuitem" to="/contribute">Contribute questions</Link>}
          {user.role === 'admin' && <Link role="menuitem" to="/review">Review queue</Link>}
          {user.role === 'admin' && <Link role="menuitem" to="/admin/people">People and roles</Link>}
          <button role="menuitem" type="button" onClick={onLogout}>Log out</button>
        </div>
      )}
    </div>
  )
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true" />
            All In One Prep
          </Link>
          <nav className="nav" aria-label="Main">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/practice/aptitude" className={() => (pathname.startsWith('/practice') ? 'active' : '')}>Practice</NavLink>
            <NavLink to="/mock">Mock tests</NavLink>
            <NavLink to="/interview">Interviews</NavLink>
            <NavLink to="/communication">Communication</NavLink>
            <NavLink to="/companies">Companies</NavLink>
            <NavLink to="/resume">Resume</NavLink>
            {(user.role === 'placement_officer' || user.role === 'admin') && <NavLink to="/placement">Placement cell</NavLink>}
          </nav>
          <UserMenu user={user} onLogout={handleLogout} />
        </div>
      </header>

      <nav className="tabbar" aria-label="Main">
        <NavLink to="/" end>{ICONS.home}Home</NavLink>
        <NavLink to="/practice/aptitude" className={() => (pathname.startsWith('/practice') ? 'active' : '')}>{ICONS.practice}Practice</NavLink>
        <NavLink to="/mock">{ICONS.mock}Mock tests</NavLink>
        <NavLink to="/interview">{ICONS.interview}Interview</NavLink>
        <NavLink to="/resume">{ICONS.resume}Resume</NavLink>
      </nav>
    </>
  )
}
