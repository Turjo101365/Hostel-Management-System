import { useState } from 'react'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import { Field, RequestList } from '../components/common/RequestParts'
import { ErrorNotice, PageHeader } from '../components/admin/PageParts'
import { useStudentRequests } from '../hooks/useStudentRequests'
import studentPortalService from '../services/studentPortalService'
import { formatDate } from '../utils/helpers'

const MIN_REASON_LENGTH = 3
const MAX_REASON_LENGTH = 255
const EMPTY_FORM = { from_date: '', to_date: '', reason: '' }

const badgeVariants = { Approved: 'success', Rejected: 'danger' }

// The day on the clock of the student; toISOString would give the day in London
const getToday = () => {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

const StudentLeaves = () => {
  const { data, error, busy, load, act } = useStudentRequests(studentPortalService.getLeaves)
  const [form, setForm] = useState(EMPTY_FORM)
  const today = getToday()
  const isReady =
    form.from_date && form.to_date >= form.from_date && form.reason.trim().length >= MIN_REASON_LENGTH

  const handleChange = (event) => setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    const sent = await act(
      () => studentPortalService.requestLeave({ ...form, reason: form.reason.trim() }),
      'Request sent. An admin will answer it.',
      'Unable to send your request right now.'
    )
    if (sent) setForm(EMPTY_FORM)
  }

  const withdraw = (id) =>
    act(() => studentPortalService.withdrawLeave(id), 'Request withdrawn.', 'Unable to withdraw this request right now.')

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader description="Tell the office when you will be away, and see the answer here." onRefresh={load} />

      {error ? <ErrorNotice title="Couldn’t load your leave requests" message={error} /> : null}

      <Card title="Ask for leave">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id="from_date"
              name="from_date"
              label="First day away"
              type="date"
              required
              min={today}
              value={form.from_date}
              onChange={handleChange}
            />
            <Field
              id="to_date"
              name="to_date"
              label="Last day away"
              type="date"
              required
              min={form.from_date || today}
              value={form.to_date}
              onChange={handleChange}
            />
          </div>
          <Field
            id="reason"
            name="reason"
            label="Reason"
            rows={3}
            required
            minLength={MIN_REASON_LENGTH}
            maxLength={MAX_REASON_LENGTH}
            value={form.reason}
            onChange={handleChange}
          />
          <Button type="submit" loading={busy} disabled={!isReady}>
            Send request
          </Button>
        </form>
      </Card>

      {!data && !error ? <div className="h-40 animate-pulse rounded-lg bg-stone-200 dark:bg-stone-700" /> : null}

      {data ? (
        <RequestList
          title="Your leave requests"
          emptyMessage="No requests yet."
          busy={busy}
          items={data.leaves.map((leave) => ({
            id: leave.id,
            title: `${formatDate(leave.from_date)} – ${formatDate(leave.to_date)}`,
            detail: leave.reason,
            status: leave.status,
            variant: badgeVariants[leave.status] || 'warning',
            onWithdraw: leave.status === 'Pending' ? () => withdraw(leave.id) : null,
          }))}
        />
      ) : null}
    </div>
  )
}

export default StudentLeaves
