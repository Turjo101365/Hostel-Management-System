import { useState } from 'react'
import { Mail, MapPin, Phone } from 'lucide-react'
import PublicNavbar from '../components/layout/PublicNavbar'
import Footer from '../components/layout/Footer'

const OFFICE_EMAIL = 'hello@hostelms.local'

const desks = [
  {
    name: 'Hostel office',
    description: 'Admissions, room availability and anything you’re not sure about.',
    email: 'admin@hostelms.local',
    phone: '+880 1700-000001',
  },
  {
    name: 'Resident support',
    description: 'Repairs, booking approvals and day-to-day problems once you’ve moved in.',
    email: 'support@hostelms.local',
    phone: '+880 1700-000002',
  },
  {
    name: 'Accounts',
    description: 'Fees, payment records and receipts.',
    email: 'accounts@hostelms.local',
    phone: '+880 1700-000003',
  },
]

const fieldClasses =
  'w-full rounded-md border border-stone-300 bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-stone-400 focus:border-primary focus:ring-1 focus:ring-primary dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-amber-400 dark:focus:ring-amber-400'

const Contact = () => {
  const [form, setForm] = useState({ name: '', email: '', message: '' })

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const subject = encodeURIComponent(`Message from ${form.name || 'the website'}`)
    const body = encodeURIComponent(`${form.message}\n\n— ${form.name}${form.email ? ` (${form.email})` : ''}`)
    window.location.href = `mailto:${OFFICE_EMAIL}?subject=${subject}&body=${body}`
  }

  return (
    <div className="min-h-screen bg-paper text-ink transition-colors dark:bg-stone-950 dark:text-stone-100">
      <PublicNavbar />

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-14 sm:px-6 lg:px-8 lg:pt-20">
          <p className="text-sm font-medium text-amber-700 dark:text-amber-400">Contact</p>
          <h2 className="mt-5 max-w-3xl font-serif text-[2.4rem] font-medium leading-[1.1] tracking-tight text-ink dark:text-stone-50 sm:text-6xl">
            Questions? We’re easy to reach.
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-stone-600 dark:text-stone-400">
            Call, email or drop by the office. If you write to us, we usually reply within a working day.
          </p>
        </section>

        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 border-y border-stone-200 py-8 dark:border-stone-800 sm:grid-cols-3">
            <div className="flex gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" strokeWidth={1.6} />
              <div>
                <p className="text-sm font-semibold">Visit</p>
                <p className="mt-1 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                  Ahsanullah University of Science and Technology, Tejgaon Industrial Area, Love Road, Dhaka 1208
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" strokeWidth={1.6} />
              <div>
                <p className="text-sm font-semibold">Call</p>
                <a href="tel:+88028870422" className="mt-1 block text-sm text-stone-600 hover:text-ink dark:text-stone-400 dark:hover:text-white">
                  +880 2-8870422
                </a>
              </div>
            </div>
            <div className="flex gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" strokeWidth={1.6} />
              <div>
                <p className="text-sm font-semibold">Email</p>
                <a href={`mailto:${OFFICE_EMAIL}`} className="mt-1 block text-sm text-stone-600 hover:text-ink dark:text-stone-400 dark:hover:text-white">
                  {OFFICE_EMAIL}
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-14 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div>
            <h3 className="font-serif text-3xl font-medium leading-tight text-ink dark:text-stone-50">
              Who to talk to.
            </h3>
            <ul className="mt-8 divide-y divide-stone-200 border-y border-stone-200 dark:divide-stone-800 dark:border-stone-800">
              {desks.map((desk) => (
                <li key={desk.name} className="py-6">
                  <p className="text-lg font-semibold text-ink dark:text-stone-100">{desk.name}</p>
                  <p className="mt-1 text-base leading-relaxed text-stone-600 dark:text-stone-400">{desk.description}</p>
                  <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                    <a href={`mailto:${desk.email}`} className="text-primary hover:underline dark:text-amber-400">
                      {desk.email}
                    </a>
                    <span className="text-stone-600 dark:text-stone-400">{desk.phone}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900/60 sm:p-8">
            <h3 className="font-serif text-2xl font-medium text-ink dark:text-stone-50">Send us a note</h3>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
              This opens your email app with the message ready to send.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">Your name</span>
                  <input name="name" value={form.name} onChange={handleChange} required className={fieldClasses} />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">Email</span>
                  <input name="email" type="email" value={form.email} onChange={handleChange} className={fieldClasses} />
                </label>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">Message</span>
                <textarea
                  name="message"
                  rows="5"
                  value={form.message}
                  onChange={handleChange}
                  required
                  className={`${fieldClasses} resize-none`}
                />
              </label>
              <button
                type="submit"
                className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark dark:bg-amber-400 dark:text-stone-950 dark:hover:bg-amber-300"
              >
                Send message
              </button>
            </form>
          </div>
        </section>
      </main>

      <Footer variant="public" />
    </div>
  )
}

export default Contact
