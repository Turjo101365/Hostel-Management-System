import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import Sidebar from './Sidebar'
import Navbar from './Navbar'

const pageTitles = {
  '/admin': 'Dashboard',
  '/admin/students': 'Students',
  '/admin/rooms': 'Rooms',
  '/admin/blocks': 'Hostel Blocks',
  '/admin/bookings': 'Bookings',
  '/admin/room-changes': 'Room Changes',
  '/admin/payments': 'Payments',
  '/admin/fees': 'Fee Structure',
  '/admin/mess': 'Mess Menu',
  '/admin/maintenance': 'Maintenance',
  '/admin/leaves': 'Leave Requests',
  '/admin/admins': 'Admins',
  '/admin/profile': 'Profile',
  '/student': 'Dashboard',
  '/student/payment': 'Room Payment',
  '/student/room-change': 'Room Change',
  '/student/repairs': 'Repairs',
  '/student/leaves': 'Leave',
  '/student/profile': 'Profile',
}

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const { user } = useAuth()
  const isStudent = user?.role === 'Student'
  const title = pageTitles[location.pathname] || 'Hostel Management System'

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-paper text-ink dark:bg-stone-950 dark:text-stone-100">
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <div className="relative z-10 flex min-h-screen flex-col lg:pl-64">
        <Navbar 
          onMenuClick={() => setSidebarOpen(true)}
          title={title}
        />
        
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>

        <footer className="border-t border-stone-200 px-4 py-5 text-xs text-stone-500 dark:border-stone-800 lg:px-8">
          © {new Date().getFullYear()} HostelMS · {isStudent ? 'Student portal' : 'Admin dashboard'}
        </footer>
      </div>
    </div>
  )
}

export default Layout
