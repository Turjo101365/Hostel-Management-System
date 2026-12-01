import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BadgeCheck,
  BedDouble,
  ClipboardList,
  CreditCard,
  UserCircle2,
  CheckCircle2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import Badge from '../components/common/Badge'
import Card from '../components/common/Card'
import { formatCurrency, formatDate, formatDateTime } from '../utils/helpers'
import studentPortalService from '../services/studentPortalService'

const getBookingBadgeVariant = (status) => {
  if (status === 'Approved') return 'success'
  if (status === 'Rejected') return 'danger'
  return 'warning'
}

const getPaymentBadgeVariant = (status) => {
  if (status === 'Approved' || status === 'Verified') return 'success'
  if (status === 'Rejected') return 'danger'
  return 'warning'
}

const getPaymentStatusLabel = (status) => {
  if (status === 'Approved' || status === 'Verified') return 'Approved'
  return status || 'Pending'
}

// Determine combined status: both payment AND booking must be approved
const getCombinedRequestStatus = (bookingStatus, paymentStatus) => {
  if (bookingStatus === 'Rejected' || paymentStatus === 'Rejected') {
    return 'rejected'
  }
  if (bookingStatus === 'Approved' && (paymentStatus === 'Approved' || paymentStatus === 'Verified')) {
    return 'fully_approved'
  }
  return 'pending'
}

const StudentDashboard = () => {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    const loadDashboard = async () => {
      setLoading(true)

      try {
        const data = await studentPortalService.getDashboard()
        if (active) {
          setDashboard(data)
          const workflowNotifications = Array.isArray(data?.workflowNotifications)
            ? data.workflowNotifications
            : []

          if (workflowNotifications.length > 0) {
            const latest = workflowNotifications[0]
            const notificationCount = Number(data?.summary?.completedApprovals || workflowNotifications.length)

            toast.success(
              notificationCount > 1
                ? `Great news! ${notificationCount} of your room bookings are fully approved.`
                : `Great news! Your ${latest?.title || 'room'} booking is fully approved.`,
              { duration: 5000 }
            )
          }
        }
      } catch (error) {
        if (active) {
          const message = error.response?.data?.message || 'Failed to load your student dashboard.'
          toast.error(message)
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadDashboard()

    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-40 rounded-lg bg-stone-200 dark:bg-stone-700" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[...Array(4)].map((_, index) => (
            <div key={index} className="h-28 rounded-lg bg-stone-200 dark:bg-stone-700" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-80 rounded-lg bg-stone-200 dark:bg-stone-700" />
          <div className="h-80 rounded-lg bg-stone-200 dark:bg-stone-700" />
        </div>
      </div>
    )
  }

  const profile = dashboard?.profile || {}
  const summary = dashboard?.summary || {}
  const recentPayments = dashboard?.recentPayments || []
  const roommateProfiles = dashboard?.roommateProfiles || []
  const bookings = dashboard?.bookings || []
  const recentRoomBookings = dashboard?.recentRoomBookings || []
  const hasAssignedRoom = Boolean(profile.room_id)
  const pendingBookingCount = recentRoomBookings.filter(
    (booking) => (booking.booking_status || booking.status) === 'Pending'
  ).length
  const pendingPaymentCount = summary.pendingPaymentVerifications
    || recentRoomBookings.filter((booking) => booking.payment_status === 'Pending').length

  // Find requests where both booking and payment are approved.
  const approvedBookingsWithApprovedPayments = recentRoomBookings.filter(
    (booking) =>
      (booking.booking_status || booking.status) === 'Approved'
      && (booking.payment_status === 'Approved' || booking.payment_status === 'Verified')
  )

  const summaryCards = [
    { label: 'Payments', value: summary.paymentRecords || 0, note: 'Payments on your account', icon: CreditCard },
    { label: 'Total paid', value: formatCurrency(summary.totalPaid), note: 'Paid so far', icon: BadgeCheck },
    {
      label: 'Booking requests',
      value: summary.bookingRequests || recentRoomBookings.length,
      note: (summary.pendingBookings || pendingBookingCount)
        ? `${summary.pendingBookings || pendingBookingCount} booking + ${pendingPaymentCount} payment pending`
        : 'Sent so far',
      icon: ClipboardList,
    },
  ]

  return (
    <div className="space-y-6 animate-fadeIn">
      <section className="rounded-lg bg-primary-dark p-6 text-white dark:bg-stone-900 lg:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm text-amber-300">Student portal</p>
            <h1 className="mt-3 font-serif text-3xl font-medium lg:text-4xl">
              Welcome back, {(profile.name || 'Student').split(' ')[0]}.
            </h1>
            <p className="mt-3 max-w-xl text-sm text-white/80 lg:text-base">
              Your room, payments and bookings, all on one page.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-3">
              <Badge className="border border-white/10 bg-white/15 text-white">
                {hasAssignedRoom
                  ? `Room ${profile.room_number} - ${profile.block_name || 'Block pending'}`
                  : 'Room assignment pending'}
              </Badge>
              <Badge className="border border-white/10 bg-white/15 text-white">
                Last login: {profile.last_login ? formatDateTime(profile.last_login) : 'Not available'}
              </Badge>
            </div>
            <Link
              to="/rooms"
              className="inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-primary-dark transition hover:bg-amber-100"
            >
              Browse rooms
            </Link>
          </div>
        </div>
      </section>

      {approvedBookingsWithApprovedPayments.length > 0 && (
        <div className="rounded-lg border-l-4 border-emerald-500 bg-emerald-50 p-4 dark:border-emerald-600 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="font-semibold text-emerald-900 dark:text-emerald-100">
                Room Booking Approved!
              </h3>
              <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-200">
                Your booking request and payment have both been approved by an admin.
              </p>
              {approvedBookingsWithApprovedPayments.map((booking) => (
                <p key={booking.booking_id} className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">
                  - {booking.room_name || 'Room'} - {booking.room_category || 'Category unknown'}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {summaryCards.map((card) => (
          <Card key={card.label}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">
                  {card.label}
                </p>
                <p className="mt-2 font-serif text-4xl font-medium text-ink dark:text-stone-50">{card.value}</p>
                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">{card.note}</p>
              </div>
              <card.icon className="h-5 w-5 text-stone-400" strokeWidth={1.6} />
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr,0.95fr]">
        <Card title="Your details" action={<Link to="/student/profile" className="text-sm text-primary hover:underline dark:text-amber-400">Edit</Link>}>
          <dl className="divide-y divide-stone-200 text-sm dark:divide-stone-800">
            {[
              ['Email', profile.email || '—'],
              ['Phone', profile.phone_number || 'Not added yet'],
              ['Guardian', profile.guardian_contact || 'Not added yet'],
              ['Room', hasAssignedRoom ? `Room ${profile.room_number} · ${profile.block_name || 'Block pending'}` : 'Not assigned yet'],
            ].map(([term, detail]) => (
              <div key={term} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <dt className="text-stone-500 dark:text-stone-400">{term}</dt>
                <dd className="text-right font-medium text-ink dark:text-stone-100">{detail}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card title="Your room">
          {hasAssignedRoom ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-md bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                    <BedDouble className="h-5 w-5" strokeWidth={1.6} />
                  </div>
                  <div>
                    <p className="font-semibold text-stone-900 dark:text-white">Room {profile.room_number}</p>
                    <p className="text-sm text-stone-500 dark:text-stone-400">
                      {profile.block_name || 'Block pending'} - {profile.room_type || 'Type pending'}
                    </p>
                  </div>
                </div>
              </div>

              <p className="text-sm text-stone-600 dark:text-stone-400">
                {profile.current_occupancy || 0} of {profile.room_capacity || 0} beds taken
              </p>

              <div className="border-t border-stone-200 pt-4 dark:border-stone-800">
                <p className="text-xs text-stone-500 dark:text-stone-400">Roommates</p>
                {roommateProfiles.length === 0 ? (
                  <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                    {Number(profile.room_capacity || 0) <= 1
                      ? 'Single room selected, so no roommates are assigned.'
                      : 'Roommate allocation is pending.'}
                  </p>
                ) : (
                  <div className="mt-3 grid gap-2 md:grid-cols-2">
                    {roommateProfiles.map((roommate) => (
                      <div key={roommate.id} className="rounded-lg bg-stone-100 px-3 py-2 text-sm font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-200">
                        {roommate.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-stone-200 p-6 text-center dark:border-stone-700">
              <UserCircle2 className="mx-auto h-10 w-10 text-stone-400" />
              <p className="mt-4 font-semibold text-stone-900 dark:text-white">No room assigned yet</p>
              <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                Your student account is active, but an admin still needs to allocate a room.
              </p>
            </div>
          )}
        </Card>
      </div>

      <Card title="Your bookings">
        {bookings.length === 0 ? (
          <div className="rounded-lg border border-dashed border-stone-200 p-6 text-center dark:border-stone-700">
            <p className="font-serif text-lg text-ink dark:text-stone-100">No bookings yet.</p>
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">Pick a room and pay the first month to send a request.</p>
            <Link
              to="/rooms"
              className="mt-4 inline-flex items-center justify-center rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark dark:bg-amber-400 dark:text-stone-950"
            >
              Find a room
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-stone-200 dark:divide-stone-800">
            {bookings.slice(0, 5).map((booking) => (
              <div key={booking.booking_transaction_id} className="py-4 first:pt-0">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-stone-900 dark:text-white">{booking.requested_room_name || 'Booked room'}</p>
                    <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                      {booking.allocated_room_number ? `Room ${booking.allocated_room_number} · ${booking.allocated_block_name || 'Block pending'}` : 'Room not assigned yet'}
                      {' · '}{formatCurrency(booking.amount)} · {formatDateTime(booking.booked_at)}
                    </p>
                  </div>
                  <Badge variant={getBookingBadgeVariant(booking.status)}>
                    {booking.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card title="Requests in progress">
        <div className="space-y-3">
          {recentRoomBookings.length === 0 ? (
            <p className="text-sm text-stone-500 dark:text-stone-400">
              Nothing waiting for approval.
            </p>
          ) : (
            recentRoomBookings.map((booking) => (
              <div key={booking.booking_id} className="border-b border-stone-200 pb-3 last:border-0 last:pb-0 dark:border-stone-800">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="flex-1">
                    <p className="font-semibold text-stone-900 dark:text-white">{booking.room_name || booking.room_title}</p>
                    <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                      {booking.room_category} room
                      {booking.amount ? ` - ${formatCurrency(booking.amount)}` : ''}
                    </p>
                    <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                      Requested on {formatDateTime(booking.requested_at || booking.booked_at)}
                    </p>
                    {/* Show payment and booking status */}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <div>
                        <p className="text-xs text-stone-600 dark:text-stone-400">Booking:</p>
                        <Badge variant={getBookingBadgeVariant(booking.booking_status)}>
                          {booking.booking_status || 'Pending'}
                        </Badge>
                      </div>
                      {booking.payment_status && (
                        <div>
                          <p className="text-xs text-stone-600 dark:text-stone-400">Payment:</p>
                          <Badge variant={getPaymentBadgeVariant(booking.payment_status)}>
                            {getPaymentStatusLabel(booking.payment_status)}
                          </Badge>
                        </div>
                      )}
                    </div>
                  </div>
                  {/* Combined status indicator */}
                  {getCombinedRequestStatus(booking.booking_status, booking.payment_status) === 'fully_approved' && (
                    <div className="flex items-center gap-2 rounded-lg bg-emerald-100 px-3 py-2 dark:bg-emerald-900/40">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Approved</span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card title="Payments">
        <div className="space-y-3">
          {recentPayments.length === 0 ? (
            <p className="text-sm text-stone-500 dark:text-stone-400">No payments yet.</p>
          ) : (
            recentPayments.map((payment) => (
              <div key={payment.payment_id} className="flex items-center justify-between border-b border-stone-200 pb-3 last:border-0 last:pb-0 dark:border-stone-800">
                <div>
                  <p className="font-semibold text-stone-900 dark:text-white">{payment.month}</p>
                  <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    Paid on {formatDate(payment.payment_date)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-stone-900 dark:text-white">{formatCurrency(payment.amount)}</p>
                  <Badge variant={getPaymentBadgeVariant(payment.status)} className="mt-2">
                    {getPaymentStatusLabel(payment.status)}
                  </Badge>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
      </div>
    </div>
  )
}

export default StudentDashboard
