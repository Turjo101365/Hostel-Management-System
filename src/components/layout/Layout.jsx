import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import Sidebar from './Sidebar'
import Navbar from './Navbar'

const pageTitles = {
  '/admin': 'Admin Dashboard',
  '/admin/students': 'Student Directory',
  '/admin/rooms': 'Room Directory',
  '/admin/blocks': 'Hostel Blocks',
  '/admin/bookings': 'Booking Transactions',
  '/admin/payments': 'Payment Requests',
  '/admin/fees': 'Fee Structure',
  '/admin/mess': 'Mess Menu',
  '/admin/maintenance': 'Maintenance Tracker',
  '/admin/leaves': 'Leave Requests',
  '/admin/profile': 'Profile Settings',
  '/student': 'Student Dashboard',
  '/student/payment': 'Room Payment',
  '/student/profile': 'Profile Settings',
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
