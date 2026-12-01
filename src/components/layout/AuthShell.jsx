import { Link } from 'react-router-dom'
import { ArrowLeft, Building2, Moon, Sun } from 'lucide-react'
import { useTheme } from '../../theme/ThemeContext'

const photo = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=80`

const panels = {
  student: {
    src: photo('photo-1522771739844-6a9f6d5f14af'),
    alt: 'A tidy hostel bedroom with warm light',
    quote: 'Your room, your rent, your requests — all in one place.',
    note: 'Student portal',
  },
  staff: {
    src: photo('photo-1497366754035-f200968a6e72'),
    alt: 'A quiet office with desks and plants',
    quote: 'Everything the front desk needs, without the registers.',
    note: 'Staff dashboard',
  },
}

const AuthShell = ({
  audience = 'student',
  eyebrow,
  title,
  subtitle,
  backTo = '/',
  backLabel = 'Back to home',
  wide = false,
  children,
}) => {
  const { darkMode, toggleDarkMode } = useTheme()
  const panel = panels[audience] || panels.student

  return (
    <div className="min-h-screen bg-paper text-ink transition-colors dark:bg-stone-950 dark:text-stone-100 lg:grid lg:grid-cols-[1fr_minmax(0,0.9fr)]">
      <div className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-14">
        <header className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-white dark:bg-amber-400 dark:text-stone-950">
              <Building2 className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight">HostelMS</span>
          </Link>
          <button
            type="button"
            onClick={toggleDarkMode}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-stone-600 transition hover:bg-stone-200/60 hover:text-ink dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white"
            aria-label="Toggle light and dark mode"
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </header>

        <main className="flex flex-1 items-center py-12">
          <div className={`mx-auto w-full ${wide ? 'max-w-xl' : 'max-w-sm'}`}>
            <Link
              to={backTo}
              className="inline-flex items-center gap-1.5 text-sm text-stone-500 transition hover:text-ink dark:text-stone-400 dark:hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              {backLabel}
            </Link>

            {eyebrow ? (
              <p className="mt-8 text-sm font-medium text-amber-700 dark:text-amber-400">{eyebrow}</p>
            ) : null}
            {title ? (
              <h1 className={`${eyebrow ? 'mt-2' : 'mt-8'} font-serif text-4xl font-medium leading-tight tracking-tight text-ink dark:text-stone-50`}>
                {title}
              </h1>
            ) : null}
            {subtitle ? (
              <p className="mt-3 text-base leading-relaxed text-stone-600 dark:text-stone-400">{subtitle}</p>
            ) : null}

            <div className={`auth-form ${title ? 'mt-8' : 'mt-6'}`}>{children}</div>
          </div>
        </main>

        <footer className="text-xs text-stone-500 dark:text-stone-500">
          © {new Date().getFullYear()} HostelMS ·{' '}
          <Link to="/contact" className="hover:text-ink hover:underline dark:hover:text-stone-300">
            Need help?
          </Link>
        </footer>
      </div>

      <aside className="relative hidden lg:block">
        <img src={panel.src} alt={panel.alt} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12">
          <p className="text-sm font-medium text-amber-300">{panel.note}</p>
          <p className="mt-3 max-w-md font-serif text-3xl leading-snug text-white">{panel.quote}</p>
        </div>
      </aside>
    </div>
  )
}

export default AuthShell
