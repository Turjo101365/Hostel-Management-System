import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Building2, Menu, Moon, Sun, X } from 'lucide-react'
import { getDashboardPathForRole, useAuth } from '../../auth/AuthContext'
import { useTheme } from '../../theme/ThemeContext'

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Rooms', to: '/rooms' },
  { label: 'Contact', to: '/contact' },
]

const getNavClasses = ({ isActive }) => (
  `px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'text-ink underline decoration-amber-500 decoration-2 underline-offset-[10px] dark:text-white'
      : 'text-stone-600 hover:text-ink dark:text-stone-400 dark:hover:text-white'
  }`
)

const PublicNavbar = () => {
  const { isAuthenticated, user } = useAuth()
  const { darkMode, toggleDarkMode } = useTheme()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const dashboardPath = getDashboardPathForRole(user?.role)

  const closeMenu = () => {
    setIsMenuOpen(false)
  }

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-paper/90 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3" onClick={closeMenu}>
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-white dark:bg-amber-400 dark:text-stone-950">
            <Building2 className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <h1 className="font-serif text-xl font-semibold tracking-tight text-ink dark:text-white">HostelMS</h1>
        </Link>

        <nav className="hidden items-center gap-3 md:flex">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={getNavClasses}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-stone-600 transition hover:bg-stone-200/60 hover:text-ink dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white"
            aria-label="Toggle light and dark mode"
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          {isAuthenticated ? (
            <Link
              to={dashboardPath}
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
            >
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/student/login"
                className="px-2 py-2.5 text-sm font-medium text-stone-700 transition hover:text-ink dark:text-stone-300 dark:hover:text-white"
              >
                Student portal
              </Link>
              <Link
                to="/login"
                className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-medium text-ink transition hover:border-ink dark:border-stone-700 dark:text-stone-100 dark:hover:border-stone-400"
              >
                Staff login
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-stone-600 transition hover:bg-stone-200/60 hover:text-ink dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white"
            aria-label="Toggle light and dark mode"
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-stone-600 transition hover:bg-stone-200/60 hover:text-ink dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white"
            aria-label="Toggle navigation"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {isMenuOpen ? (
        <div className="border-t border-stone-200 bg-paper px-4 py-4 dark:border-stone-800 dark:bg-stone-950 md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-2">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={getNavClasses} onClick={closeMenu}>
                {item.label}
              </NavLink>
            ))}

            <div className="mt-3 flex flex-col gap-2 border-t border-stone-200 pt-3 dark:border-stone-800">
              {isAuthenticated ? (
                <Link
                  to={dashboardPath}
                  onClick={closeMenu}
                  className="rounded-full bg-primary px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-primary-dark dark:bg-amber-400 dark:text-stone-950"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/student/login"
                    onClick={closeMenu}
                    className="rounded-full border border-stone-300 px-5 py-3 text-center text-sm font-medium text-ink dark:border-stone-700 dark:text-stone-100"
                  >
                    Student Portal
                  </Link>
                  <Link
                    to="/login"
                    onClick={closeMenu}
                    className="rounded-full border border-stone-300 px-5 py-3 text-center text-sm font-medium text-ink dark:border-stone-700 dark:text-stone-100"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={closeMenu}
                    className="rounded-full bg-primary px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-primary-dark dark:bg-amber-400 dark:text-stone-950"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  )
}

export default PublicNavbar
