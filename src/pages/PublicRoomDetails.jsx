import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, BadgeCheck, BedDouble, CalendarClock } from 'lucide-react'
import toast from 'react-hot-toast'
import PublicNavbar from '../components/layout/PublicNavbar'
import Footer from '../components/layout/Footer'
import { useAuth } from '../auth/AuthContext'
import { getApiErrorMessage } from '../services/api'
import publicRoomsService from '../services/publicRoomsService'
import { handleRoomImageError } from '../utils/roomImageFallback'
import { buildStudentPaymentPath, saveBookingIntent } from '../utils/bookingIntent'

const categoryLabels = {
  single: 'Single Room',
  double: 'Double Room',
  triple: 'Triple Room',
  shared: 'Shared Room',
}

const PublicRoomDetails = () => {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, user } = useAuth()

  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true

    const fetchRoom = async () => {
      setLoading(true)
      setError('')

      try {
        const response = await publicRoomsService.getById(roomId)
        if (active) {
          setRoom(response)
        }
      } catch (err) {
        if (active) {
          setRoom(null)
          setError(getApiErrorMessage(err, 'Unable to load room details right now.'))
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchRoom()

    return () => {
      active = false
    }
  }, [roomId])

  const handleBook = () => {
    if (!room) {
      return
    }

    if (!room.is_available) {
      toast.error('This room is currently unavailable.')
      return
    }

    saveBookingIntent({
      roomId: room.id,
      roomTitle: room.title,
      priceRange: room.price_range,
    })

    const paymentPath = buildStudentPaymentPath(room.id)

    if (!isAuthenticated || user?.role !== 'Student') {
      navigate('/student/login', {
        state: {
          from: {
            pathname: '/student/payment',
            search: `?roomId=${room.id}`,
          },
          bookingIntent: {
            roomId: room.id,
            roomTitle: room.title,
            priceRange: room.price_range,
          },
          sourcePath: location.pathname,
        },
      })
      return
    }

    navigate(paymentPath)
  }

  const isAvailable = Boolean(room?.is_available)
  const availabilityLabel = room?.availability_status || (isAvailable ? 'Available' : 'Unavailable')
  const categoryLabel = categoryLabels[room?.category] || room?.category || 'Room'

  return (
    <div className="min-h-screen bg-paper text-ink transition-colors dark:bg-stone-950 dark:text-stone-100">
      <PublicNavbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <Link
          to="/rooms"
          className="inline-flex items-center gap-1.5 text-sm text-stone-500 transition hover:text-ink dark:text-stone-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          All rooms
        </Link>

        {loading && (
          <div className="mt-8 grid animate-pulse gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="h-[420px] rounded-lg bg-stone-200 dark:bg-stone-800" />
            <div className="space-y-4">
              <div className="h-8 w-3/4 rounded bg-stone-200 dark:bg-stone-800" />
              <div className="h-4 w-1/3 rounded bg-stone-200 dark:bg-stone-800" />
              <div className="h-24 rounded bg-stone-200 dark:bg-stone-800" />
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="mt-8 rounded-lg border border-stone-200 bg-white p-8 dark:border-stone-800 dark:bg-stone-900/60">
            <p className="font-serif text-xl text-ink dark:text-stone-100">We couldn’t load this room.</p>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">{error}</p>
          </div>
        )}

        {!loading && !error && room && (
          <section className="mt-8 grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-14">
            <img
              src={room.image}
              alt={room.title}
              onError={handleRoomImageError}
              className="h-72 w-full rounded-lg object-cover sm:h-[460px]"
            />

            <div>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="inline-flex items-center gap-1.5 text-stone-600 dark:text-stone-400">
                  <BedDouble className="h-4 w-4" strokeWidth={1.6} />
                  {categoryLabel}
                </span>
                <span className="text-stone-300 dark:text-stone-700">·</span>
                <span className={isAvailable ? 'font-medium text-emerald-700 dark:text-emerald-400' : 'font-medium text-rose-700 dark:text-rose-400'}>
                  {availabilityLabel}
                </span>
              </div>

              <h1 className="mt-4 font-serif text-4xl font-medium leading-tight tracking-tight text-ink dark:text-stone-50">
                {room.title}
              </h1>
              <p className="mt-2 text-stone-600 dark:text-stone-400">{room.capacity}</p>

              <p className="mt-6 text-2xl font-semibold text-ink dark:text-stone-100">{room.price_range}</p>
              <p className="mt-5 text-base leading-relaxed text-stone-600 dark:text-stone-400">{room.description}</p>

              <ul className="mt-8 divide-y divide-stone-200 border-y border-stone-200 text-sm dark:divide-stone-800 dark:border-stone-800">
                <li className="flex items-center gap-3 py-3 text-stone-700 dark:text-stone-300">
                  <CalendarClock className="h-4 w-4 text-stone-500" strokeWidth={1.6} />
                  Billed monthly
                </li>
                <li className="flex items-center gap-3 py-3 text-stone-700 dark:text-stone-300">
                  {isAvailable ? (
                    <>
                      <BadgeCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.6} />
                      Open for booking requests
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" strokeWidth={1.6} />
                      Not taking new bookings right now
                    </>
                  )}
                </li>
              </ul>

              <button
                type="button"
                onClick={handleBook}
                disabled={!isAvailable}
                className="mt-8 w-full rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50 dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
              >
                {isAvailable ? 'Book this room' : 'Unavailable'}
              </button>
              {!isAuthenticated && isAvailable && (
                <p className="mt-3 text-center text-xs text-stone-500 dark:text-stone-400">
                  You’ll be asked to log in as a student first.
                </p>
              )}
            </div>
          </section>
        )}
      </main>

      <Footer variant="public" />
    </div>
  )
}

export default PublicRoomDetails
