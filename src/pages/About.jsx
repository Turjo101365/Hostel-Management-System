import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import PublicNavbar from '../components/layout/PublicNavbar'
import Footer from '../components/layout/Footer'

const photo = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`

const beliefs = [
  {
    title: 'A room should feel like yours',
    text: 'Clean beds, a proper desk, decent light and a door that locks. The basics, done well, every term.',
  },
  {
    title: 'Paperwork shouldn’t eat your week',
    text: 'Bookings, fees and requests happen online, so nobody has to chase a signature or a lost receipt.',
  },
  {
    title: 'Someone should always pick up',
    text: 'The office keeps track of every request, from a broken fan to a leave application, until it’s closed.',
  },
]

const coverage = [
  ['Students', 'Profiles, guardians and room assignments'],
  ['Rooms & blocks', 'Occupancy and availability at a glance'],
  ['Bookings', 'Requests from the website, approved by staff'],
  ['Fees & payments', 'Monthly rent with a record of every payment'],
  ['Maintenance', 'Repair requests tracked until they’re fixed'],
  ['Leave requests', 'Apply, approve and keep a history'],
  ['Mess menu', 'The week’s meals, posted where students look'],
]

const About = () => {
  return (
    <div className="min-h-screen bg-paper text-ink transition-colors dark:bg-stone-950 dark:text-stone-100">
      <PublicNavbar />

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 lg:px-8 lg:pb-20 lg:pt-20">
          <p className="text-sm font-medium text-amber-700 dark:text-amber-400">About us</p>
          <h2 className="mt-5 max-w-3xl font-serif text-[2.4rem] font-medium leading-[1.1] tracking-tight text-ink dark:text-stone-50 sm:text-6xl">
            We look after the place, so students can look after their studies.
          </h2>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-600 dark:text-stone-400">
            HostelMS started as a simple idea: running a student hostel shouldn’t depend on registers,
            spreadsheets and phone calls. Everything a resident or a warden needs now lives in one place.
          </p>
        </section>

        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr] sm:gap-4">
            <img
              src={photo('photo-1505693416388-ac5ce068fe85')}
              alt="A made bed in a warmly lit room"
              className="h-72 w-full rounded-lg object-cover sm:h-[26rem]"
            />
            <div className="grid gap-3 sm:gap-4">
              <img
                src={photo('photo-1522708323590-d24dbb6b0267')}
                alt="Shared living area"
                loading="lazy"
                className="h-48 w-full rounded-lg object-cover sm:h-full"
              />
              <img
                src={photo('photo-1494526585095-c41746248156')}
                alt="Hostel building from outside"
                loading="lazy"
                className="hidden h-full w-full rounded-lg object-cover sm:block"
              />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <h3 className="max-w-md font-serif text-3xl font-medium leading-tight text-ink dark:text-stone-50">
            What we care about.
          </h3>
          <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-stone-200 dark:md:divide-stone-800">
            {beliefs.map((item, index) => (
              <div key={item.title} className={index === 0 ? 'md:pr-8' : 'md:px-8'}>
                <span className="font-serif text-2xl text-amber-700 dark:text-amber-400">0{index + 1}</span>
                <h4 className="mt-3 text-lg font-semibold text-ink dark:text-stone-100">{item.title}</h4>
                <p className="mt-2 text-base leading-relaxed text-stone-600 dark:text-stone-400">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900/60">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8 lg:py-20">
            <div>
              <h3 className="font-serif text-3xl font-medium leading-tight text-ink dark:text-stone-50">
                What the system handles.
              </h3>
              <p className="mt-4 max-w-sm text-base leading-relaxed text-stone-600 dark:text-stone-400">
                Students use the portal. Staff use the admin dashboard. Both are looking at the same
                records, so nothing has to be copied twice.
              </p>
            </div>
            <dl className="divide-y divide-stone-200 border-y border-stone-200 dark:divide-stone-800 dark:border-stone-800">
              {coverage.map(([term, detail]) => (
                <div key={term} className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr] sm:gap-6">
                  <dt className="font-semibold text-ink dark:text-stone-100">{term}</dt>
                  <dd className="text-stone-600 dark:text-stone-400">{detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 border-b border-stone-200 pb-16 dark:border-stone-800 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="font-serif text-2xl font-medium text-ink dark:text-stone-50 sm:text-3xl">
                Want to see a room first?
              </h3>
              <p className="mt-2 text-base text-stone-600 dark:text-stone-400">
                Browse what’s available, or drop the office a line.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/contact"
                className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-ink dark:border-stone-700 dark:text-stone-100 dark:hover:border-stone-400"
              >
                Contact us
              </Link>
              <Link
                to="/rooms"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
              >
                See rooms
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer variant="public" />
    </div>
  )
}

export default About
