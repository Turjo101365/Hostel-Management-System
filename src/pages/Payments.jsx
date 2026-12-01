import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Badge from '../components/common/Badge'
import Button from '../components/common/Button'
import Table from '../components/common/Table'
import { ErrorNotice, PageHeader, StatStrip } from '../components/admin/PageParts'
import { paymentsService } from '../services/adminService'
import { formatCurrency, formatDate } from '../utils/helpers'

const getNormalizedStatus = (value) => {
  const normalized = String(value || '').trim().toLowerCase()
  if (normalized === 'approved' || normalized === 'verified') return 'Approved'
  if (normalized === 'rejected') return 'Rejected'
  return 'Pending'
}

const getVerifierRoleLabel = (role) => {
  const normalizedRole = String(role || '').trim().toLowerCase()
  if (normalizedRole === 'superadmin' || normalizedRole === 'super admin') {
    return 'super admin'
  }
  return 'admin'
}

const getStatusVariant = (status) => {
  const normalizedStatus = getNormalizedStatus(status)
  if (normalizedStatus === 'Approved') return 'success'
  if (normalizedStatus === 'Rejected') return 'danger'
  return 'warning'
}

const summaryItems = (rows) => [
  { label: 'Payments', value: rows.length },
  { label: 'To check', value: rows.filter((row) => getNormalizedStatus(row.payment_status) === 'Pending').length },
  { label: 'Approved', value: rows.filter((row) => getNormalizedStatus(row.payment_status) === 'Approved').length },
  { label: 'Rejected', value: rows.filter((row) => getNormalizedStatus(row.payment_status) === 'Rejected').length },
]

const Payments = () => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [processingPaymentId, setProcessingPaymentId] = useState(null)

  const loadRows = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await paymentsService.getAll()
      setRows(Array.isArray(data) ? data : [])
    } catch (fetchError) {
      const message = fetchError.response?.data?.message || 'Failed to load payment requests from the server.'
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRows()
  }, [loadRows])

  const handleVerify = async (paymentId) => {
    setProcessingPaymentId(paymentId)
    try {
      const response = await paymentsService.verify(paymentId)
      toast.success(response?.message || 'Payment approved successfully.')
      await loadRows()
    } catch (error) {
      const message = error.response?.data?.message || 'Unable to approve this payment right now.'
      toast.error(message)
    } finally {
      setProcessingPaymentId(null)
    }
  }

  const handleReject = async (paymentId) => {
    const reason = window.prompt('Optional: add a short rejection reason')
    if (reason === null) {
      return
    }
    setProcessingPaymentId(paymentId)

    try {
      const response = await paymentsService.reject(paymentId, { reason })
      toast.success(response?.message || 'Payment rejected successfully.')
      await loadRows()
    } catch (error) {
      const message = error.response?.data?.message || 'Unable to reject this payment right now.'
      toast.error(message)
    } finally {
      setProcessingPaymentId(null)
    }
  }

  const columns = [
    {
      header: 'Student',
      key: 'student_name',
      sortable: true,
      render: (row) => (
        <div className="min-w-[11rem]">
          <p className="font-medium text-ink dark:text-stone-100">{row.student_name}</p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {row.room_title || 'Room'}{row.room_category ? ` · ${row.room_category}` : ''}
          </p>
        </div>
      ),
    },
    {
      header: 'Amount',
      key: 'amount',
      sortable: true,
      render: (row) => (
        <div className="min-w-[8rem]">
          <p className="font-medium tabular-nums text-ink dark:text-stone-100">{formatCurrency(row.amount)}</p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {row.card_brand || 'Card'}{row.card_last4 ? ` ···· ${row.card_last4}` : ''}
          </p>
        </div>
      ),
    },
    {
      header: 'Paid on',
      key: 'payment_date',
      sortable: true,
      render: (row) => <span className="whitespace-nowrap text-stone-600 dark:text-stone-400">{formatDate(row.payment_date)}</span>,
    },
    {
      header: 'Booking',
      key: 'booking_status',
      sortable: true,
      render: (row) => (
        <div className="min-w-[7rem]">
          <p className="text-stone-700 dark:text-stone-300">{row.booking_status || 'Pending'}</p>
          <p className="text-xs text-stone-500 dark:text-stone-400">#{row.booking_id || '—'}</p>
        </div>
      ),
    },
    {
      header: 'Payment',
      key: 'payment_status',
      render: (row) => {
        const normalizedStatus = getNormalizedStatus(row.payment_status || row.status || row.PaymentStatus)
        const verifiedName = String(row.verified_by_name || '').trim()
        return (
          <div className="min-w-[8rem]">
            <Badge variant={getStatusVariant(normalizedStatus)}>{normalizedStatus}</Badge>
            {normalizedStatus !== 'Pending' ? (
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                by {verifiedName || getVerifierRoleLabel(row.verified_by_role)}
                {row.verified_at ? `, ${formatDate(row.verified_at)}` : ''}
              </p>
            ) : null}
          </div>
        )
      },
    },
    {
      header: '',
      key: 'action',
      render: (row) => {
        const currentStatus = getNormalizedStatus(row.payment_status || row.status || row.PaymentStatus)
        if (currentStatus !== 'Pending') return null

        return (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              loading={processingPaymentId === row.payment_id}
              onClick={() => handleVerify(row.payment_id)}
            >
              Approve
            </Button>
            <button
              type="button"
              disabled={processingPaymentId === row.payment_id}
              onClick={() => handleReject(row.payment_id)}
              className="rounded-md px-2.5 py-1.5 text-sm font-medium text-stone-600 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:text-stone-400 dark:hover:bg-red-950/30 dark:hover:text-red-400"
            >
              Reject
            </button>
          </div>
        )
      },
    },
  ]

  const metrics = summaryItems(rows)

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        description="Check each payment against the bank, then approve it. A booking is complete once both the booking and its payment are approved."
        onRefresh={loadRows}
      />

      <StatStrip items={metrics} />

      {error && <ErrorNotice title="Couldn’t load payments" message={error} />}

      <Table
        columns={columns}
        data={rows}
        loading={loading}
        emptyMessage="No payments yet."
        searchPlaceholder="Search by student, room or status"
      />
    </div>
  )
}

export default Payments
