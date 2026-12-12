import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import Button from './Button'

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
    isActive
      ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
        <Link
          to="/events"
          className="flex items-center gap-2 rounded-lg text-xl font-bold tracking-tight text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
          onClick={closeMenu}
        >
          <span className="grid size-9 place-items-center rounded-xl bg-indigo-600 text-sm text-white">
            E
          </span>
          Evently
        </Link>

        <button
          type="button"
          className="inline-flex size-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 md:hidden"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true" className="text-xl leading-none">
            {menuOpen ? '×' : '☰'}
          </span>
        </button>

        <div
          id="primary-navigation"
          className={`${menuOpen ? 'flex' : 'hidden'} w-full flex-col gap-3 border-t border-slate-100 pt-4 md:flex md:w-auto md:flex-row md:items-center md:border-0 md:pt-0`}
        >
          <nav aria-label="Main navigation" className="flex flex-col gap-1 md:flex-row">
            <NavLink to="/events" className={linkClass} onClick={closeMenu}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={linkClass} onClick={closeMenu}>
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={linkClass} onClick={closeMenu}>
                Admin
              </NavLink>
            )}
          </nav>
          <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 md:flex-row md:items-center md:border-0 md:pt-0">
            <span className="px-3 text-sm font-medium text-slate-600">
              {user?.name}
            </span>
            <Button
              variant="secondary"
              onClick={() => {
                closeMenu()
                logout()
              }}
            >
              Log out
            </Button>
          </div>
        </div>
      </div>
    </header>
  )
}
