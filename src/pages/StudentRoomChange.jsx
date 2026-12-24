import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import Badge from '../components/common/Badge'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import { ErrorNotice, PageHeader } from '../components/admin/PageParts'
import { getApiErrorMessage } from '../services/api'
import studentPortalService from '../services/studentPortalService'
import { formatDateTime } from '../utils/helpers'
import { ROOM_CATEGORY_LABELS, getRoomChangeBadgeVariant } from '../utils/roomChanges'

const MIN_REASON_LENGTH = 5
const MAX_REASON_LENGTH = 300

const RequestForm = ({ categories, onSent }) => {
  const [category, setCategory] = useState('')
  const [reason, setReason] = useState('')
  const [sending, setSending] = useState(false)
  const isReady = category && reason.trim().length >= MIN_REASON_LENGTH

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSending(true)

    try {
      await studentPortalService.requestRoomChange({ category, reason: reason.trim() })
      toast.success('Request sent. An admin will answer it.')
      onSent()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to send your request right now.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-stone-700 dark:text-stone-300">Room you want</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {categories.map((item) => (
            <label
              key={item.category}
              className={`cursor-pointer rounded-md border px-4 py-3 transition focus-within:ring-2 focus-within:ring-primary dark:focus-within:ring-amber-400 ${
                category === item.category
                  ? 'border-primary bg-stone-50 dark:border-amber-400 dark:bg-stone-800'
                  : 'border-stone-300 hover:border-stone-400 dark:border-stone-700 dark:hover:border-stone-500'
              }`}
            >
              <input
                type="radio"
                name="category"
                value={item.category}
                checked={category === item.category}
                onChange={() => setCategory(item.category)}
                className="sr-only"
              />
              <span className="block font-medium text-ink dark:text-stone-50">
                {ROOM_CATEGORY_LABELS[item.category]}
              </span>
              <span className="mt-0.5 block text-xs text-stone-500 dark:text-stone-400">
                {item.free_beds === 0 ? 'Full now' : `${item.free_beds} free ${item.free_beds === 1 ? 'bed' : 'beds'}`}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="reason" className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
          Why do you want to move?
        </label>
        <textarea
          id="reason"
          rows={3}
          required
          minLength={MIN_REASON_LENGTH}
          maxLength={MAX_REASON_LENGTH}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="w-full rounded-md border border-stone-300 bg-white px-4 py-2.5 text-stone-900 outline-none focus:border-transparent focus:ring-1 focus:ring-primary dark:border-stone-700 dark:bg-stone-900 dark:text-white dark:focus:ring-amber-400"
        />
        <p className="mt-1 text-right text-xs text-stone-500 dark:text-stone-400">
          {reason.length} / {MAX_REASON_LENGTH}
        </p>
      </div>

      <Button type="submit" loading={sending} disabled={!isReady}>
        Send request
      </Button>
    </form>
  )
}

const RequestItem = ({ request, onCancel, cancelling }) => (
  <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
    <div className="min-w-0">
      <p className="font-medium text-ink dark:text-stone-100">
        Room {request.from_room_number} →{' '}
        {request.given_room_number
          ? `Room ${request.given_room_number}`
          : `${ROOM_CATEGORY_LABELS[request.wanted_category]} room`}
      </p>
      <p className="mt-1 break-words text-sm text-stone-600 dark:text-stone-400">{request.reason}</p>
      {request.admin_note ? (
        <p className="mt-1 break-words text-sm text-ink dark:text-stone-200">Admin: {request.admin_note}</p>
      ) : null}
      <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">Sent {formatDateTime(request.created_at)}</p>
    </div>
    <div className="flex shrink-0 items-center gap-3">
      <Badge variant={getRoomChangeBadgeVariant(request.status)}>{request.status}</Badge>
      {request.status === 'Pending' ? (
        <Button type="button" size="sm" variant="ghost" loading={cancelling} onClick={() => onCancel(request.id)}>
          Cancel request
        </Button>
      ) : null}
    </div>
  </li>
)

const StudentRoomChange = () => {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(false)

  const load = useCallback(async () => {
    try {
      setData(await studentPortalService.getRoomChanges())
      setError('')
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Failed to load your room change requests.'))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleCancel = async (id) => {
    setCancelling(true)

    try {
      await studentPortalService.cancelRoomChange(id)
      toast.success('Request cancelled.')
    } catch (cancelError) {
      toast.error(getApiErrorMessage(cancelError, 'Unable to cancel this request right now.'))
    } finally {
      setCancelling(false)
      load()
    }
  }

  const requests = data?.requests || []
  const hasOpenRequest = requests.some((request) => request.status === 'Pending')

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader description="Ask for another room. An admin reads your reason and gives you a free bed." onRefresh={load} />

      {error ? <ErrorNotice title="Couldn’t load your requests" message={error} /> : null}

      {!data && !error ? <div className="h-64 animate-pulse rounded-lg bg-stone-200 dark:bg-stone-700" /> : null}

      {data ? (
        <>
          <Card
            title={data.room ? `You live in Room ${data.room.room_number}` : 'You do not have a room yet'}
            subtitle={
              data.room
                ? [data.room.block_name, ROOM_CATEGORY_LABELS[data.room.category]].filter(Boolean).join(' · ')
                : undefined
            }
          >
            {!data.room ? (
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Book a room first, then you can ask for another one.{' '}
                <Link to="/rooms" className="text-primary underline dark:text-amber-400">
                  Browse rooms
                </Link>
              </p>
            ) : hasOpenRequest ? (
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Your request is waiting for an answer. Cancel it below if you want to ask for something else.
              </p>
            ) : (
              <RequestForm categories={data.categories} onSent={load} />
            )}
          </Card>

          <Card title="Your requests">
            {requests.length === 0 ? (
              <p className="text-sm text-stone-500 dark:text-stone-400">No requests yet.</p>
            ) : (
              <ul className="divide-y divide-stone-200 dark:divide-stone-800">
                {requests.map((request) => (
                  <RequestItem key={request.id} request={request} onCancel={handleCancel} cancelling={cancelling} />
                ))}
              </ul>
            )}
          </Card>
        </>
      ) : null}
    </div>
  )
}

export default StudentRoomChange
