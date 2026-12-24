import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import { Field, RequestList } from '../components/common/RequestParts'
import { ErrorNotice, PageHeader } from '../components/admin/PageParts'
import { useStudentRequests } from '../hooks/useStudentRequests'
import studentPortalService from '../services/studentPortalService'
import { formatDate } from '../utils/helpers'

const MIN_ISSUE_LENGTH = 3
const MAX_ISSUE_LENGTH = 100

const badgeVariants = { Completed: 'success', 'In Progress': 'info' }

const StudentRepairs = () => {
  const { data, error, busy, load, act } = useStudentRequests(studentPortalService.getRepairs)
  const [issue, setIssue] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    const sent = await act(
      () => studentPortalService.reportRepair({ issue_type: issue.trim() }),
      'Reported. The office will take care of it.',
      'Unable to report this right now.'
    )
    if (sent) setIssue('')
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader description="Tell the office what is broken in your room and follow it until it is fixed." onRefresh={load} />

      {error ? <ErrorNotice title="Couldn’t load your repairs" message={error} /> : null}

      {!data && !error ? <div className="h-64 animate-pulse rounded-lg bg-stone-200 dark:bg-stone-700" /> : null}

      {data && !data.room ? (
        <Card title="You do not have a room yet">
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Repairs are reported for a room.{' '}
            <Link to="/rooms" className="text-primary underline dark:text-amber-400">
              Browse rooms
            </Link>
          </p>
        </Card>
      ) : null}

      {data?.room ? (
        <>
          <Card title={`Report a repair for Room ${data.room.room_number}`}>
            <form onSubmit={handleSubmit} className="space-y-5">
              <Field
                id="issue"
                label="What is broken?"
                placeholder="For example: the tap in the bathroom leaks"
                required
                minLength={MIN_ISSUE_LENGTH}
                maxLength={MAX_ISSUE_LENGTH}
                value={issue}
                onChange={(event) => setIssue(event.target.value)}
              />
              <Button type="submit" loading={busy} disabled={issue.trim().length < MIN_ISSUE_LENGTH}>
                Report repair
              </Button>
            </form>
          </Card>

          <RequestList
            title="Repairs in your room"
            emptyMessage="Nothing reported for this room."
            items={data.repairs.map((repair) => ({
              id: repair.id,
              title: repair.issue_type,
              detail: `Reported ${formatDate(repair.date_reported)}`,
              status: repair.status,
              variant: badgeVariants[repair.status] || 'warning',
            }))}
          />
        </>
      ) : null}
    </div>
  )
}

export default StudentRepairs
