import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  CreditCard,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react'
import { getDashboardPathForRole, useAuth } from '../auth/AuthContext'
import PublicNavbar from '../components/layout/PublicNavbar'
import Footer from '../components/layout/Footer'

const photo = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`

const everydayItems = [
  {
    icon: BedDouble,
    title: 'Book a room online',
    text: 'See which rooms are free, compare seats and rent, and reserve one without queueing at the office.',
  },
  {
    icon: CreditCard,
    title: 'Pay fees from your phone',
    text: 'Monthly rent and hostel fees go through the student portal, with a receipt for every payment.',
  },
  {
    icon: UtensilsCrossed,
    title: 'Know what’s for dinner',
    text: 'The weekly mess menu is posted in the portal, so there are no surprises at the dining hall.',
  },
  {
    icon: Wrench,
    title: 'Get things fixed',
    text: 'Broken fan or leaking tap? Raise a maintenance request and follow it until it’s sorted.',
  },
]

const steps = [
  {
    title: 'Pick a room',
    text: 'Browse the rooms page, check the photos, seat count and monthly rent.',
  },
  {
    title: 'Create your account',
    text: 'Register as a student and send a booking request for the room you like.',
  },
  {
    title: 'Pay and move in',
    text: 'Once the booking is approved, pay the first month from the portal and collect your key.',
  },
]

const gallery = [
  { src: photo('photo-1505693416388-ac5ce068fe85'), alt: 'Bedroom with a made bed and soft light', caption: 'Single rooms' },
  { src: photo('photo-1522708323590-d24dbb6b0267'), alt: 'Bright shared living space', caption: 'Common room' },
  { src: photo('photo-1460317442991-0ec209397118'), alt: 'Hostel building exterior with balconies', caption: 'The building' },
  { src: photo('photo-1484154218962-a197022b5858'), alt: 'Kitchen and dining area', caption: 'Dining' },
  { src: photo('photo-1502672260266-1c1ef2d93688'), alt: 'Lounge with sofa and plants', caption: 'Lounge' },
]

const staffModules = [
  'Students & guardians',
  'Blocks and rooms',
  'Bookings',
  'Fees & payments',
  'Maintenance',
  'Leave requests',
  'Mess menu',
]

const Home = () => {
  const { isAuthenticated, user } = useAuth()
  const dashboardPath = getDashboardPathForRole(user?.role)

  return (
    <div className="min-h-screen bg-paper text-ink transition-colors dark:bg-stone-950 dark:text-stone-100">
      <PublicNavbar />

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:px-8 lg:pb-28 lg:pt-20">
          <div>
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
              Student housing, managed properly
            </p>

            <h2 className="mt-5 font-serif text-[2.6rem] font-medium leading-[1.08] tracking-tight text-ink dark:text-stone-50 sm:text-6xl">
              A calm room, a good desk, and people who look out for you.
            </h2>

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-stone-600 dark:text-stone-400">
              Find a room, book it, and pay your fees online. Once you’ve moved in, meals, repairs and
              leave requests are all handled from the same student portal.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              {isAuthenticated ? (
                <Link
                  to={dashboardPath}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
                >
                  Go to your dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/rooms"
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
                  >
                    See available rooms
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/student/login"
                    className="text-sm font-semibold text-ink underline decoration-stone-300 underline-offset-4 transition hover:decoration-ink dark:text-stone-100 dark:decoration-stone-600 dark:hover:decoration-stone-100"
                  >
                    I already live here — log in
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="relative">
            <img
              src={photo('photo-1522771739844-6a9f6d5f14af')}
              alt="Warm, tidy hostel bedroom"
              className="aspect-[4/5] w-full rounded-lg object-cover sm:aspect-[5/4] lg:aspect-[4/5]"
            />
            <div className="absolute -bottom-6 left-4 max-w-[15rem] rounded-md border border-stone-200 bg-white px-5 py-4 shadow-[0_12px_30px_-12px_rgba(28,27,25,0.25)] dark:border-stone-700 dark:bg-stone-900 sm:-left-6">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Front desk</p>
              <p className="mt-1 font-serif text-lg leading-snug text-ink dark:text-stone-50">
                Someone’s always around if you need a hand.
              </p>
            </div>
          </div>
        </section>

        {/* Everyday life */}
        <section className="border-y border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900/60">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <h3 className="max-w-lg font-serif text-3xl font-medium leading-tight text-ink dark:text-stone-50">
              The everyday stuff, without the paperwork.
            </h3>

            <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-stone-200 dark:lg:divide-stone-800">
              {everydayItems.map(({ icon: Icon, title, text }, index) => (
                <div key={title} className={index === 0 ? 'lg:pr-8' : 'lg:px-8'}>
                  <Icon className="h-6 w-6 text-amber-700 dark:text-amber-400" strokeWidth={1.6} />
                  <h4 className="mt-4 font-sans text-base font-semibold text-ink dark:text-stone-100">{title}</h4>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Moving in */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h3 className="font-serif text-3xl font-medium leading-tight text-ink dark:text-stone-50">
                Moving in takes three steps.
              </h3>
              <p className="mt-4 max-w-sm text-base leading-relaxed text-stone-600 dark:text-stone-400">
                No forms to print. If anything is unclear, the office is happy to walk you through it.
              </p>
              <Link
                to="/contact"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition hover:gap-2.5 dark:text-amber-400"
              >
                Talk to the office
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <ol className="space-y-0">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="grid grid-cols-[3.5rem_1fr] gap-4 border-t border-stone-300 py-7 last:border-b dark:border-stone-700"
                >
                  <span className="font-serif text-4xl leading-none text-stone-400 dark:text-stone-600">
                    {index + 1}
                  </span>
                  <div>
                    <h4 className="font-sans text-lg font-semibold text-ink dark:text-stone-100">{step.title}</h4>
                    <p className="mt-1.5 text-base leading-relaxed text-stone-600 dark:text-stone-400">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Gallery */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8 lg:pb-24">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h3 className="font-serif text-3xl font-medium leading-tight text-ink dark:text-stone-50">
              Have a look around.
            </h3>
            <Link
              to="/rooms"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary dark:text-amber-400"
            >
              All rooms
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:grid-rows-2">
            {gallery.map((item, index) => (
              <figure
                key={item.caption}
                className={`group relative overflow-hidden rounded-lg ${
                  index === 0 ? 'col-span-2 lg:row-span-2' : ''
                }`}
              >
                <img
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  className={`w-full object-cover transition duration-500 group-hover:scale-[1.03] ${
                    index === 0 ? 'h-72 sm:h-96 lg:h-full' : 'h-44 sm:h-56'
                  }`}
                />
                <figcaption className="absolute bottom-3 left-3 rounded bg-white/90 px-2.5 py-1 text-xs font-medium text-ink dark:bg-stone-950/85 dark:text-stone-100">
                  {item.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* For staff */}
        <section className="bg-primary-dark text-stone-100 dark:bg-stone-900">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-20">
            <div>
              <p className="text-sm font-medium text-amber-300">For hostel staff</p>
              <h3 className="mt-3 font-serif text-3xl font-medium leading-tight text-white sm:text-4xl">
                Run the whole hostel from one desk.
              </h3>
              <p className="mt-4 max-w-md text-base leading-relaxed text-stone-300">
                Admissions, room allocation, payments and day-to-day requests live in a single admin
                dashboard, so nothing slips through a register or a WhatsApp group.
              </p>
              {!isAuthenticated ? (
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-primary-dark transition hover:bg-amber-100"
                  >
                    Staff sign in
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/register"
                    className="text-sm font-semibold text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
                  >
                    Create an admin account
                  </Link>
                </div>
              ) : null}
            </div>

            <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              {staffModules.map((module) => (
                <li
                  key={module}
                  className="flex items-center gap-3 border-b border-white/10 py-3.5 text-[15px] text-stone-200"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                  {module}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Questions */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 border-b border-stone-200 pb-16 dark:border-stone-800 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="font-serif text-2xl font-medium text-ink dark:text-stone-50 sm:text-3xl">
                Still have questions?
              </h3>
              <p className="mt-2 text-base text-stone-600 dark:text-stone-400">
                Read a bit more about us, or just get in touch.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/about"
                className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-ink dark:border-stone-700 dark:text-stone-100 dark:hover:border-stone-400"
              >
                About the hostel
              </Link>
              <Link
                to="/contact"
                className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-700 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-white"
              >
                Contact us
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer variant="public" />
    </div>
  )
}

export default Home
