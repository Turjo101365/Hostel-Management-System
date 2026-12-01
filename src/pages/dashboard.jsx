import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  DoorOpen,
  Users,
  Wrench
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../auth/AuthContext'
import Card from '../components/common/Card'
import Badge from '../components/common/Badge'
import Button from '../components/common/Button'
import Input from '../components/common/Input'
import StatsChart from '../components/charts/StatsChart'
import {
  adminInviteService,
  bookingRequestsService,
  dashboardService,
  maintenanceService,
  paymentsService,
} from '../services/adminService'
import { formatCurrency, formatDate, formatDateTime } from '../utils/helpers'

const quickLinks = [
  { to: '/admin/students', label: 'Students', description: 'Review student allocations', icon: Users, tone: 'bg-sky-50 text-sky-700 dark:bg-sky-950/30 dark:text-sky-300' },
  { to: '/admin/rooms', label: 'Rooms', description: 'Track room occupancy', icon: DoorOpen, tone: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300' },
  { to: '/admin/blocks', label: 'Blocks', description: 'See block capacity and room groups', icon: Building2, tone: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300' },
  { to: '/admin/bookings', label: 'Bookings', description: 'Inspect student booking logs', icon: ClipboardCheck, tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300' },
  { to: '/admin/payments', label: 'Payments', description: 'Monitor recent collections', icon: CreditCard, tone: 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300' },
  { to: '/admin/maintenance', label: 'Maintenance', description: 'Handle pending work', icon: Wrench, tone: 'bg-orange-50 text-orange-700 dark:bg-orange-950/30 dark:text-orange-300' },
  { to: '/admin/leaves', label: 'Leaves', description: 'Watch leave approvals', icon: CalendarDays, tone: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300' },
]

const superAdminHiddenLinks = new Set([
  '/admin/fees',
  '/admin/mess',
  '/admin/maintenance',
  '/admin/leaves',
])

const getBookingBadgeVariant = (status) => {
  if (status === 'Approved') return 'success'
  if (status === 'Rejected') return 'danger'
  return 'warning'
}

const getPaymentBadgeVariant = (status) => {
  if (status === 'Approved') return 'success'
  if (status === 'Rejected') return 'danger'
  return 'warning'
}

const Dashboard = () => {
  const { user } = useAuth()
  const isSuperAdmin = user?.role === 'SuperAdmin'
  const [summary, setSummary] = useState(null)
  const [payments, setPayments] = useState([])
  const [maintenance, setMaintenance] = useState([])
  const [bookingRequests, setBookingRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteLoading, setInviteLoading] = useState(false)
  const [inviteRegistrationUrl, setInviteRegistrationUrl] = useState('')
  const [inviteDeliveryError, setInviteDeliveryError] = useState('')
  const [approvingBookingId, setApprovingBookingId] = useState(null)

  const loadDashboard = async () => {
    setLoading(true)

    try {
      const [summaryData, paymentsData, bookingRequestsData] = await Promise.all([
        dashboardService.getSummary(),
        paymentsService.getAll(),
        bookingRequestsService.getAll({ status: 'Pending' }),
      ])

      let maintenanceData = []
      if (!isSuperAdmin) {
        try {
          maintenanceData = await maintenanceService.getAll()
        } catch (maintenanceError) {
          console.warn('Maintenance endpoint unavailable. Showing dashboard without maintenance feed.', maintenanceError)
        }
      }

      setSummary(summaryData)
      setPayments(paymentsData.slice(0, 5))
      setBookingRequests(bookingRequestsData.slice(0, 4))
      setMaintenance(
        isSuperAdmin
          ? []
          : maintenanceData
              .filter((item) => item.status === 'Pending')
              .slice(0, 4)
      )
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to load dashboard data.'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [isSuperAdmin])

  const handleInviteSubmit = async (event) => {
    event.preventDefault()

    if (!inviteEmail.trim()) {
      toast.error('Email is required.')
      return
    }

    setInviteLoading(true)

    try {
      const response = await adminInviteService.create({ email: inviteEmail.trim() })
      if (response.registrationUrl) {
        setInviteRegistrationUrl(response.registrationUrl)
        setInviteDeliveryError(response.deliveryError || '')
        toast.success('Invitation created. Email failed, so use the fallback link shown below.')
      } else {
        setInviteRegistrationUrl('')
        setInviteDeliveryError('')
        toast.success(response.message || 'Admin invitation sent.')
      }
      setInviteEmail('')
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to send admin invitation.'
      toast.error(message)
    } finally {
      setInviteLoading(false)
    }
  }

  const handleApproveBooking = async (bookingId) => {
    setApprovingBookingId(bookingId)

    try {
      const response = await bookingRequestsService.updateStatus(bookingId, { status: 'Approved' })
      toast.success(response?.status === 'Approved' ? 'Booking approved successfully.' : 'Booking updated successfully.')
      await loadDashboard()
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to approve this booking request.'
      toast.error(message)
    } finally {
      setApprovingBookingId(null)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 rounded-3xl bg-stone-200 dark:bg-stone-700" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, index) => (
            <div key={index} className="h-32 rounded-lg bg-stone-200 dark:bg-stone-700" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 rounded-lg bg-stone-200 dark:bg-stone-700" />
          <div className="h-80 rounded-lg bg-stone-200 dark:bg-stone-700" />
        </div>
      </div>
    )
  }

  const metrics = [
    { label: 'Students', value: summary?.totalStudents || 0, note: 'Living in the hostel', to: '/admin/students' },
    { label: 'Rooms', value: summary?.totalRooms || 0, note: 'Across all blocks', to: '/admin/rooms' },
    { label: 'Occupied', value: summary?.occupiedRooms || 0, note: 'Rooms with residents', to: '/admin/rooms' },
    { label: 'Repairs', value: summary?.pendingMaintenance || 0, note: 'Waiting to be fixed', to: '/admin/maintenance' },
  ].filter((metric) => !isSuperAdmin || metric.to !== '/admin/maintenance')

  const chartData = {
    available: summary?.availableRooms || 0,
    occupied: summary?.occupiedRooms || 0,
    maintenance: summary?.pendingMaintenance || 0,
  }

  const visibleQuickLinks = quickLinks.filter(
    (item) => !isSuperAdmin || !superAdminHiddenLinks.has(item.to)
  )

  return (
    <div className="space-y-6 animate-fadeIn">
      <section className="rounded-lg bg-primary-dark p-6 text-white dark:bg-stone-900 lg:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm text-amber-300">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <h1 className="mt-3 font-serif text-3xl font-medium lg:text-4xl">
              Hello, {user?.name?.split(' ')[0] || 'there'}.
            </h1>
            <p className="mt-3 max-w-xl text-sm lg:text-base text-white/80">
              Here’s what needs your attention today: {summary?.pendingBookingRequests || 0} booking requests, {summary?.pendingPaymentRequests || 0} payments to check{isSuperAdmin ? '' : `, and ${summary?.pendingMaintenance || 0} repairs`}.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Badge className="bg-white/15 text-white border border-white/10">
              Last sync: {summary?.lastUpdatedAt ? new Date(summary.lastUpdatedAt).toLocaleTimeString() : 'Just now'}
            </Badge>
            <Button variant="outline" className="border-white/30 text-white hover:bg-white hover:text-stone-900" onClick={loadDashboard}>
              Refresh
            </Button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map((metric) => (
          <Link
            key={metric.label}
            to={metric.to}
            className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:focus-visible:ring-sky-500 rounded-lg"
          >
            <Card className="h-full transition-colors group-hover:border-stone-400 dark:group-hover:border-stone-600">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-stone-500 dark:text-stone-400">
                    {metric.label}
                  </p>
                  <p className="mt-2 font-serif text-4xl font-medium text-ink dark:text-stone-50">{metric.value}</p>
                  <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">{metric.note}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-ink dark:group-hover:text-white" />
              </div>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr,0.9fr] gap-6">
        <Card
          title="Room Occupancy"
          subtitle={
            isSuperAdmin
              ? 'Available rooms and occupied rooms across the hostel'
              : 'Available rooms, occupied rooms, and pending maintenance'
          }
        >
          <StatsChart data={chartData} includeMaintenance={!isSuperAdmin} />
          <div className={`mt-4 grid gap-3 text-center ${isSuperAdmin ? 'grid-cols-2' : 'grid-cols-3'}`}>
            <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 p-3">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">Available</p>
              <p className="mt-1 font-serif text-2xl text-emerald-900 dark:text-emerald-100">{summary?.availableRooms || 0}</p>
            </div>
            <div className="rounded-lg bg-stone-100 dark:bg-stone-800 p-3">
              <p className="text-xs font-medium text-primary dark:text-stone-300">Occupied</p>
              <p className="mt-1 font-serif text-2xl text-primary-dark dark:text-stone-100">{summary?.occupiedRooms || 0}</p>
            </div>
            {!isSuperAdmin && (
              <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 p-3">
                <p className="text-xs font-medium text-amber-700 dark:text-amber-300">Pending</p>
                <p className="mt-1 font-serif text-2xl text-amber-900 dark:text-amber-100">{summary?.pendingMaintenance || 0}</p>
              </div>
            )}
          </div>
        </Card>

        <Card
          title="Recent Payments"
          subtitle={`Total collection: ${formatCurrency(summary?.totalCollection)}`}
          action={<Link to="/admin/payments" className="text-sm text-primary dark:text-amber-400 hover:underline">Open requests</Link>}
        >
          <div className="space-y-3">
            {payments.length === 0 ? (
              <p className="text-sm text-stone-500 dark:text-stone-400">No payments available yet.</p>
            ) : (
              payments.map((payment) => (
                <div key={payment.payment_id} className="flex items-center justify-between rounded-lg bg-stone-50 dark:bg-stone-800/60 p-4">
                  <div>
                    <p className="font-semibold text-stone-900 dark:text-white">{payment.student_name}</p>
                    <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                      {payment.month} • {formatDate(payment.payment_date)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-stone-900 dark:text-white">{formatCurrency(payment.amount)}</p>
                    <Badge variant={getPaymentBadgeVariant(payment.status)} className="mt-2">{payment.status}</Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr,0.85fr] gap-6">
        <Card title="Admin Navigation" subtitle="Jump directly into the rest of the dashboard pages">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleQuickLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-lg border border-stone-200 dark:border-stone-800 p-4 transition-colors hover:border-stone-400 dark:hover:border-stone-600"
              >
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-lg ${item.tone}`}>
                  <item.icon className="w-5 h-5" />
                </div>
                <div className="mt-4">
                  <p className="font-semibold text-stone-900 dark:text-white">{item.label}</p>
                  <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">{item.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card
            title="Room Booking Requests"
            subtitle="Latest student room bookings waiting for review"
          >
            <div className="space-y-3">
              {bookingRequests.length === 0 ? (
                <p className="text-sm text-stone-500 dark:text-stone-400">No pending room booking requests right now.</p>
              ) : (
                bookingRequests.map((booking) => (
                  <div key={booking.booking_id} className="rounded-lg bg-stone-50 dark:bg-stone-800/60 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-stone-900 dark:text-white">{booking.student_name}</p>
                        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                          {booking.room_title} • {booking.room_category}
                        </p>
                        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                          {booking.student_email || 'Email not available'}
                        </p>
                        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                          Payment: {formatCurrency(booking.amount)} • {booking.card_brand || 'Card'}{booking.card_last4 ? ` ending ${booking.card_last4}` : ''}
                        </p>
                        <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                          Requested on {formatDateTime(booking.requested_at)}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge variant={getBookingBadgeVariant(booking.status)}>{booking.status}</Badge>
                        <Button
                          type="button"
                          size="sm"
                          loading={approvingBookingId === booking.booking_id}
                          onClick={() => handleApproveBooking(booking.booking_id)}
                        >
                          Accept
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          {!isSuperAdmin && (
            <Card
              title="Pending Maintenance"
              subtitle="Rooms needing attention first"
              action={<Link to="/admin/maintenance" className="text-sm text-primary dark:text-amber-400 hover:underline">Open tracker</Link>}
            >
              <div className="space-y-3">
                {maintenance.length === 0 ? (
                  <p className="text-sm text-stone-500 dark:text-stone-400">No pending issues at the moment.</p>
                ) : (
                  maintenance.map((request) => (
                    <div key={request.request_id} className="rounded-lg bg-stone-50 dark:bg-stone-800/60 p-4">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-stone-900 dark:text-white">Room {request.room_number}</p>
                        <Badge variant="warning">{request.status}</Badge>
                      </div>
                      <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">{request.issue_type}</p>
                      <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{formatDate(request.date_reported)}</p>
                    </div>
                  ))
                )}
              </div>
            </Card>
          )}
        </div>
      </div>

      {user?.role === 'SuperAdmin' && (
        <Card
          title="Invite Admin"
          subtitle="Create invite-only admin accounts without reopening public registration"
        >
          <form onSubmit={handleInviteSubmit} className="flex flex-col gap-4 md:flex-row md:items-end">
            <div className="flex-1">
              <Input
                label="Admin Email"
                name="inviteEmail"
                type="email"
                placeholder="newadmin@hostelms.com"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
              />
            </div>
            <Button type="submit" loading={inviteLoading} className="md:min-w-[180px]">
              Send Invite
            </Button>
          </form>
          <p className="mt-3 text-sm text-stone-500 dark:text-stone-400">
            The invited admin will receive a registration link based on the configured frontend origin.
          </p>
          {inviteRegistrationUrl && (
            <div className="mt-2 space-y-2">
              <p className="text-sm text-amber-600 dark:text-amber-300 break-all">
                Email delivery is currently failing. Use this registration link manually: {inviteRegistrationUrl}
              </p>
              {inviteDeliveryError && (
                <p className="text-xs text-amber-700 dark:text-amber-200 break-all">
                  Delivery issue: {inviteDeliveryError}
                </p>
              )}
            </div>
          )}
        </Card>
      )}
    </div>
  )
}

export default Dashboard
