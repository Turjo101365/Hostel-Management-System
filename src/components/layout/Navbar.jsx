import { Menu, Sun, Moon, LogOut, Settings } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getLoginPathForRole, useAuth } from '../../auth/AuthContext'
import { useTheme } from '../../theme/ThemeContext'
import toast from 'react-hot-toast'

const Navbar = ({ onMenuClick, title }) => {
  const [showUserMenu, setShowUserMenu] = useState(false)
  const { user, logout } = useAuth()
  const { darkMode, toggleDarkMode } = useTheme()
  const navigate = useNavigate()

  const isStudent = user?.role === 'Student'
  const displayName = user?.name || (isStudent ? 'Student' : 'Administrator')
  const profilePath = isStudent ? '/student/profile' : '/admin/profile'
  const loginPath = getLoginPathForRole(user?.role)

  const handleLogout = () => {
    logout()
    toast.success('Logged out successfully')
    navigate(loginPath, { replace: true })
  }

  const handleProfileSettings = () => {
    setShowUserMenu(false)
    navigate(profilePath)
  }

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-stone-200 bg-paper/90 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90">
      <div className="flex items-center justify-between h-full px-4 lg:px-8">
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 hover:bg-stone-100 dark:hover:bg-stone-700 rounded-lg transition-colors"
          >
            <Menu className="w-5 h-5 text-stone-600 dark:text-stone-300" />
          </button>
          <h1 className="font-serif text-xl font-medium text-ink dark:text-stone-50 sm:text-2xl">
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {/* Dark Mode Toggle */}
          <button
            onClick={toggleDarkMode}
            className="p-2 hover:bg-stone-100 dark:hover:bg-stone-700 rounded-lg transition-colors"
          >
            {darkMode ? (
              <Sun className="w-5 h-5 text-stone-600 dark:text-stone-300" />
            ) : (
              <Moon className="w-5 h-5 text-stone-600 dark:text-stone-300" />
            )}
          </button>

          {/* User Menu */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 p-2 hover:bg-stone-100 dark:hover:bg-stone-700 rounded-lg transition-colors"
            >
              <div className="w-8 h-8 bg-primary dark:bg-amber-400 dark:text-stone-950 rounded-full flex items-center justify-center">
                <span className="text-sm font-semibold text-white dark:text-stone-950">{displayName.charAt(0).toUpperCase()}</span>
              </div>
              <span className="hidden md:block text-sm font-medium text-stone-700 dark:text-stone-300">
                {displayName}
              </span>
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-stone-900 rounded-lg shadow-lg border border-stone-200 dark:border-stone-800 py-1 animate-fadeIn">
                <div className="px-4 py-3 border-b border-stone-100 dark:border-stone-700">
                  <p className="text-sm font-medium text-stone-900 dark:text-white">
                    {displayName}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {user?.email || 'admin@hostelms.local'}
                  </p>
                  <span className="inline-block mt-1 px-2 py-0.5 text-xs font-medium bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 rounded capitalize">
                    {user?.role || 'Admin'}
                  </span>
                </div>
                <button
                  onClick={handleProfileSettings}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700"
                >
                  <Settings className="w-4 h-4" />
                  Profile Settings
                </button>
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-stone-100 dark:hover:bg-stone-700"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

export default Navbar
