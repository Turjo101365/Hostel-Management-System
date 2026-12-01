import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, BedDouble, Building2, Users } from 'lucide-react'
import PublicNavbar from '../components/layout/PublicNavbar'
import Footer from '../components/layout/Footer'
import { getApiErrorMessage } from '../services/api'
import publicRoomsService from '../services/publicRoomsService'
import { handleRoomImageError } from '../utils/roomImageFallback'

const roomTypes = [
  {
    name: 'Single Room',
    subtitle: 'Quiet private living',
    description: 'A focused setup for students who want privacy, calm study time, and simple day-to-day comfort.',
    capacity: '1 Student',
    highlight: 'Best for quiet study',
    accent: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/20',
    icon: BedDouble,
  },
  {
    name: 'Double Room',
    subtitle: 'Balanced shared space',
    description: 'A practical option for students who want shared living with enough space for daily routines.',
    capacity: '2 Students',
    highlight: 'Popular shared option',
    accent: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/20',
    icon: Users,
  },
  {
    name: 'Triple Room',
    subtitle: 'Community-friendly stay',
    description: 'A more social room arrangement designed for students who prefer an active shared environment.',
    capacity: '3 Students',
    highlight: 'Good for groups',
    accent: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/20',
    icon: Building2,
  },
]

const features = [
  'Live room availability can be managed from the admin dashboard',
  'Student room assignments stay connected to hostel records',
  'Blocks, occupancy, and room details can be updated by admins',
]

const defaultCategories = [
  { value: 'single', label: 'Single Room' },
  { value: 'double', label: 'Double Room' },
  { value: 'triple', label: 'Triple Room' },
  { value: 'shared', label: 'Shared Room' },
]

const PublicRooms = () => {
  const navigate = useNavigate()
  const [selectedCategory, setSelectedCategory] = useState('single')
  const [roomCategories, setRoomCategories] = useState(defaultCategories)
  const [rooms, setRooms] = useState([])
  const [loadingRooms, setLoadingRooms] = useState(true)
  const [roomsError, setRoomsError] = useState('')

  useEffect(() => {
    let active = true

    const fetchRooms = async () => {
      setLoadingRooms(true)
      setRoomsError('')

      try {
        const response = await publicRoomsService.getByCategory(selectedCategory)

        if (!active) {
          return
        }

        if (Array.isArray(response.categories) && response.categories.length > 0) {
          setRoomCategories(response.categories)
        }

        setRooms(Array.isArray(response.rooms) ? response.rooms : [])
      } catch (error) {
        if (!active) {
          return
        }

        setRooms([])
        setRoomsError(getApiErrorMessage(error, 'Unable to load room options right now.'))
      } finally {
        if (active) {
          setLoadingRooms(false)
        }
      }
    }

    fetchRooms()

    return () => {
      active = false
    }
  }, [selectedCategory])

  const selectedCategoryLabel =
    roomCategories.find((category) => category.value === selectedCategory)?.label || 'Single Room'

  return (
    <div className="min-h-screen bg-paper text-ink transition-colors dark:bg-stone-950 dark:text-stone-100">
      <PublicNavbar />

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-14 sm:px-6 lg:px-8 lg:pt-20">
          <p className="text-sm font-medium text-amber-700 dark:text-amber-400">Rooms</p>
          <h2 className="mt-5 max-w-3xl font-serif text-[2.4rem] font-medium leading-[1.1] tracking-tight text-ink dark:text-stone-50 sm:text-6xl">
            Find a room that suits how you live.
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-stone-600 dark:text-stone-400">
            Pick a room type below to see what’s free right now. Open any room for photos, rent and booking.
          </p>
        </section>

        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 border-y border-stone-200 py-8 dark:border-stone-800 md:grid-cols-3 md:gap-0 md:divide-x md:divide-stone-200 dark:md:divide-stone-800">
            {roomTypes.map(({ name, description, capacity, highlight, icon: Icon }, index) => (
              <div key={name} className={index === 0 ? 'md:pr-8' : 'md:px-8'}>
                <div className="flex items-center gap-3">
                  <Icon className="h-5 w-5 text-amber-700 dark:text-amber-400" strokeWidth={1.6} />
                  <h3 className="text-lg font-semibold text-ink dark:text-stone-100">{name}</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{description}</p>
                <p className="mt-3 text-sm text-stone-500 dark:text-stone-500">
                  {capacity} · {highlight}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h3 className="font-serif text-3xl font-medium leading-tight text-ink dark:text-stone-50">
              {selectedCategoryLabel}s available
            </h3>

            <div role="tablist" aria-label="Room category" className="flex flex-wrap gap-2">
              {roomCategories.map((category) => {
                const active = category.value === selectedCategory
                return (
                  <button
                    key={category.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(category.value)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                      active
                        ? 'border-ink bg-ink text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-950'
                        : 'border-stone-300 text-stone-700 hover:border-ink dark:border-stone-700 dark:text-stone-300 dark:hover:border-stone-400'
                    }`}
                  >
                    {category.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-10">
            {loadingRooms && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((key) => (
                  <div key={key} className="animate-pulse">
                    <div className="h-56 rounded-lg bg-stone-200 dark:bg-stone-800" />
                    <div className="mt-4 h-4 w-2/3 rounded bg-stone-200 dark:bg-stone-800" />
                    <div className="mt-2 h-4 w-1/3 rounded bg-stone-200 dark:bg-stone-800" />
                  </div>
                ))}
              </div>
            )}

            {!loadingRooms && roomsError && (
              <div className="rounded-lg border border-stone-200 bg-white p-8 dark:border-stone-800 dark:bg-stone-900/60">
                <p className="font-serif text-xl text-ink dark:text-stone-100">We couldn’t load the rooms just now.</p>
                <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                  Please try again in a little while, or{' '}
                  <Link to="/contact" className="font-medium text-primary underline underline-offset-2 dark:text-amber-400">
                    ask the office
                  </Link>{' '}
                  what’s free.
                </p>
              </div>
            )}

            {!loadingRooms && !roomsError && rooms.length === 0 && (
              <div className="rounded-lg border border-stone-200 bg-white p-8 dark:border-stone-800 dark:bg-stone-900/60">
                <p className="font-serif text-xl text-ink dark:text-stone-100">Nothing free in this category right now.</p>
                <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">Try another room type, or check back soon.</p>
              </div>
            )}

            {!loadingRooms && !roomsError && rooms.length > 0 && (
              <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {rooms.map((room) => {
                  const isAvailable = Boolean(room.is_available)
                  const availabilityLabel = room.availability_status || (isAvailable ? 'Available' : 'Unavailable')

                  return (
                    <article key={room.id} className="group">
                      <button type="button" onClick={() => navigate(`/rooms/${room.id}`)} className="block w-full text-left">
                        <div className="relative overflow-hidden rounded-lg">
                          <img
                            src={room.image}
                            alt={room.title}
                            loading="lazy"
                            onError={handleRoomImageError}
                            className="h-60 w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                          />
                          <span
                            className={`absolute left-3 top-3 rounded px-2.5 py-1 text-xs font-medium ${
                              isAvailable
                                ? 'bg-white/95 text-emerald-700 dark:bg-stone-950/90 dark:text-emerald-400'
                                : 'bg-white/95 text-rose-700 dark:bg-stone-950/90 dark:text-rose-400'
                            }`}
                          >
                            {availabilityLabel}
                          </span>
                        </div>
                        <div className="mt-4 flex items-start justify-between gap-4">
                          <div>
                            <h4 className="text-lg font-semibold text-ink group-hover:underline group-hover:underline-offset-4 dark:text-stone-100">
                              {room.title}
                            </h4>
                            <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400">{room.capacity}</p>
                          </div>
                          <p className="shrink-0 text-sm font-semibold text-ink dark:text-stone-100">{room.price_range}</p>
                        </div>
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{room.description}</p>
                      </button>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        <section className="bg-primary-dark text-stone-100 dark:bg-stone-900">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
            <div>
              <h3 className="font-serif text-3xl font-medium text-white">Found one you like?</h3>
              <p className="mt-2 text-stone-300">Create a student account and send a booking request in a couple of minutes.</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                to="/student/register"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-primary-dark transition hover:bg-amber-100"
              >
                Create student account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/contact" className="text-sm font-semibold text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
                Ask a question
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer variant="public" />
    </div>
  )
}

export default PublicRooms
