import { NavLink } from 'react-router-dom'
import {
  ArrowLeftRight,
  LayoutDashboard,
  Users,
  DoorOpen,
  Building2,
  ClipboardCheck,
  CreditCard,
  Receipt,
  Utensils,
  Wrench,
  CalendarDays,
  ShieldCheck,
  UserCog,
  X,
  Home
} from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'

const adminNavItems = [
  { path: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { path: '/admin/students', label: 'Students', icon: Users },
  { path: '/admin/rooms', label: 'Rooms', icon: DoorOpen },
  { path: '/admin/blocks', label: 'Hostel Blocks', icon: Building2 },
  { path: '/admin/bookings', label: 'Bookings', icon: ClipboardCheck },
  { path: '/admin/room-changes', label: 'Room Changes', icon: ArrowLeftRight },
  { path: '/admin/payments', label: 'Payments', icon: CreditCard },
  { path: '/admin/fees', label: 'Fee Structure', icon: Receipt },
  { path: '/admin/mess', label: 'Mess Menu', icon: Utensils },
  { path: '/admin/maintenance', label: 'Maintenance', icon: Wrench },
  { path: '/admin/leaves', label: 'Leave Requests', icon: CalendarDays },
]

const superAdminHiddenPaths = new Set([
  '/admin/fees',
  '/admin/mess',
  '/admin/maintenance',
  '/admin/leaves',
])

const superAdminNavItems = [
  ...adminNavItems.filter((item) => !superAdminHiddenPaths.has(item.path)),
  { path: '/admin/admins', label: 'Admins', icon: ShieldCheck },
]

const studentNavItems = [
  { path: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { path: '/student/payment', label: 'Room Payment', icon: CreditCard },
  { path: '/student/room-change', label: 'Room Change', icon: ArrowLeftRight },
  { path: '/student/repairs', label: 'Repairs', icon: Wrench },
  { path: '/student/leaves', label: 'Leave', icon: CalendarDays },
  { path: '/student/profile', label: 'Profile', icon: UserCog },
]

const Sidebar = ({ isOpen, setIsOpen }) => {
  const { user } = useAuth()
  const isStudent = user?.role === 'Student'
  const navItems = isStudent
    ? studentNavItems
    : user?.role === 'SuperAdmin'
      ? superAdminNavItems
      : adminNavItems

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-stone-950/40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 z-50 flex h-full w-64 flex-col border-r border-stone-200 bg-white transform transition-transform duration-300 dark:border-stone-800 dark:bg-stone-900 lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between border-b border-stone-200 px-5 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-white dark:bg-amber-400 dark:text-stone-950">
              <Home className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div className="leading-tight">
              <span className="font-serif text-lg font-semibold text-ink dark:text-stone-50">HostelMS</span>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {isStudent ? 'Student portal' : user?.role === 'SuperAdmin' ? 'Super admin' : 'Admin'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="rounded-md p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-stone-100 text-ink before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-amber-500 dark:bg-stone-800 dark:text-white dark:before:bg-amber-400'
                    : 'text-stone-600 hover:bg-stone-50 hover:text-ink dark:text-stone-400 dark:hover:bg-stone-800/60 dark:hover:text-white'
                }`
              }
            >
              <item.icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}

export default Sidebar
