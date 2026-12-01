import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Badge from '../components/common/Badge'
import Button from '../components/common/Button'
import Table from '../components/common/Table'
import { ErrorNotice, PageHeader, StatStrip } from '../components/admin/PageParts'
import { bookingRequestsService } from '../services/adminService'
import { formatDateTime } from '../utils/helpers'

const getBookingBadgeVariant = (status) => {
  if (status === 'Approved') return 'success'
  if (status === 'Rejected') return 'danger'
  return 'warning'
}

const summaryItems = (rows) => [
  { label: 'Requests', value: rows.length },
  { label: 'Waiting', value: rows.filter((row) => row.status === 'Pending').length },
  { label: 'Approved', value: rows.filter((row) => row.status === 'Approved').length },
  { label: 'Rejected', value: rows.filter((row) => row.status === 'Rejected').length },
]

const Bookings = () => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [approvingBookingId, setApprovingBookingId] = useState(null)

  const loadRows = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await bookingRequestsService.getAll()
      setRows(Array.isArray(data) ? data : [])
    } catch (fetchError) {
      const message = fetchError.response?.data?.message || 'Failed to load booking requests from the server.'
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRows()
  }, [loadRows])

  const handleApproveBooking = async (bookingId) => {
    setApprovingBookingId(bookingId)

    try {
      await bookingRequestsService.updateStatus(bookingId, { status: 'Approved' })
      toast.success('Booking approved successfully.')
      await loadRows()
    } catch (saveError) {
      const message = saveError.response?.data?.message || 'Unable to approve this booking right now.'
      toast.error(message)
    } finally {
      setApprovingBookingId(null)
    }
  }

  const columns = [
    {
      header: 'Student',
      key: 'student_name',
      sortable: true,
      render: (row) => (
        <div className="min-w-[12rem]">
          <p className="font-medium text-ink dark:text-stone-100">{row.student_name}</p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {row.student_email || 'No email'}{row.student_phone ? ` · ${row.student_phone}` : ''}
          </p>
        </div>
      ),
    },
    {
      header: 'Asked for',
      key: 'room_title',
      render: (row) => (
        <div className="min-w-[9rem]">
          <p className="text-ink dark:text-stone-100">{row.room_title || '—'}</p>
          <p className="text-xs capitalize text-stone-500 dark:text-stone-400">{row.room_category || '—'}</p>
        </div>
      ),
    },
    {
      header: 'Given',
      key: 'allocated_room_number',
      render: (row) => (
        row.allocated_room_number ? (
          <div className="min-w-[7rem]">
            <p className="text-ink dark:text-stone-100">Room {row.allocated_room_number}</p>
            <p className="text-xs text-stone-500 dark:text-stone-400">{row.allocated_block_name || '—'}</p>
          </div>
        ) : (
          <span className="text-stone-400">Not yet</span>
        )
      ),
    },
    {
      header: 'Requested',
      key: 'requested_at',
      sortable: true,
      render: (row) => <span className="whitespace-nowrap text-stone-600 dark:text-stone-400">{formatDateTime(row.requested_at)}</span>,
    },
    {
      header: 'Status',
      key: 'status',
      render: (row) => <Badge variant={getBookingBadgeVariant(row.status)}>{row.status || 'Pending'}</Badge>,
    },
    {
      header: '',
      key: 'action',
      render: (row) => (
        row.status === 'Pending' ? (
          <Button
            type="button"
            size="sm"
            loading={approvingBookingId === row.booking_id}
            onClick={() => handleApproveBooking(row.booking_id)}
          >
            Approve
          </Button>
        ) : null
      ),
    },
  ]

  const metrics = summaryItems(rows)

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        description="Students asking for a room. Approve a request here; the payment is checked on the Payments page."
        onRefresh={loadRows}
      />

      <StatStrip items={metrics} />

      {error && <ErrorNotice title="Couldn’t load bookings" message={error} />}

      <Table
        columns={columns}
        data={rows}
        loading={loading}
        emptyMessage="No booking requests yet."
        searchPlaceholder="Search by student, room or status"
      />
    </div>
  )
}

export default Bookings
