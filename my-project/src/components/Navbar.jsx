import { NavLink } from 'react-router-dom'
import { getSession } from '../api/auth'
import ProfileMenu from './ProfileMenu'
import './Navbar.css'

const navItems = [{ to: '/', label: 'Dashboard', end: true }]

function Navbar() {
  const session = getSession()

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="navbar-brand" end>
          <span className="navbar-logo" aria-hidden="true">
            DT
          </span>
          <span className="navbar-title">Discipline Tracker</span>
        </NavLink>

        <nav className="navbar-links" aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `navbar-link${isActive ? ' active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <ProfileMenu user={session?.user} />
      </div>
    </header>
  )
}

export default Navbar
