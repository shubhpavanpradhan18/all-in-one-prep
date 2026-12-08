import { NavLink, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { MODULES } from '../constants'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const canContribute = user.role === 'contributor' || user.role === 'admin'

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true" />
          All In One Prep
        </Link>
        <nav className="nav" aria-label="Main">
          <NavLink to="/" end>Dashboard</NavLink>
          {Object.entries(MODULES).map(([key, m]) => (
            <NavLink key={key} to={`/practice/${key}`}>{m.name}</NavLink>
          ))}
          <NavLink to="/companies">Companies</NavLink>
          <NavLink to="/resume">Resume check</NavLink>
          {canContribute && <NavLink to="/contribute">Contribute</NavLink>}
          {user.role === 'admin' && <NavLink to="/review">Review</NavLink>}
        </nav>
        <div className="topbar-user">
          <button className="btn-quiet" onClick={handleLogout} title={`Logged in as ${user.name}`}>Log out</button>
        </div>
      </div>
    </header>
  )
}
