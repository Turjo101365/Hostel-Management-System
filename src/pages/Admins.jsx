import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import Badge from '../components/common/Badge'
import Table from '../components/common/Table'
import { ErrorNotice, PageHeader, StatStrip } from '../components/admin/PageParts'
import { adminsService } from '../services/adminService'
import { getApiErrorMessage } from '../services/api'
import { formatDateTime } from '../utils/helpers'

const columns = (deletingId, onDelete) => [
  {
    header: 'Admin',
    key: 'name',
    sortable: true,
    render: (row) => (
      <div className="flex min-w-[14rem] items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-200 text-sm font-semibold text-stone-700 dark:bg-stone-800 dark:text-stone-300">
          {String(row.name || row.email || '?').charAt(0).toUpperCase()}
        </span>
        <div>
          <p className="font-medium text-ink dark:text-stone-100">{row.name || 'No name'}</p>
          <p className="text-xs text-stone-500 dark:text-stone-400">{row.email}</p>
        </div>
      </div>
    ),
  },
  {
    header: 'Role',
    key: 'role',
    sortable: true,
    render: (row) => <Badge>{row.role}</Badge>,
  },
  {
    header: 'Last seen',
    key: 'lastLogin',
    sortable: true,
    render: (row) => (
      <span className="whitespace-nowrap text-stone-600 dark:text-stone-400">
        {row.lastLogin ? formatDateTime(row.lastLogin) : 'Never'}
      </span>
    ),
  },
  {
    header: 'Joined',
    key: 'createdAt',
    sortable: true,
    render: (row) => <span className="whitespace-nowrap text-stone-600 dark:text-stone-400">{formatDateTime(row.createdAt)}</span>,
  },
  {
    header: '',
    key: 'actions',
    render: (row) => (
      <button
        type="button"
        disabled={deletingId === row.id}
        onClick={() => onDelete(row)}
        className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-stone-500 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:text-stone-400 dark:hover:bg-red-950/30 dark:hover:text-red-400"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Remove
      </button>
    ),
  },
]

const summaryItems = (rows) => [
  { label: 'Admins', value: rows.length },
  { label: 'Have logged in', value: rows.filter((row) => row.lastLogin).length },
]

const Admins = () => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')

  const loadAdmins = async () => {
    setLoading(true)
    setError('')

    try {
      const data = await adminsService.getAll()
      setRows(Array.isArray(data) ? data : [])
    } catch (fetchError) {
      const message = getApiErrorMessage(fetchError, 'Failed to load admin accounts.')
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAdmins()
  }, [])

  const handleDelete = async (row) => {
    if (!window.confirm(`Remove admin account for ${row.email}? This action cannot be undone.`)) {
      return
    }

    setDeletingId(row.id)

    try {
      const response = await adminsService.remove(row.id)
      toast.success(response.message || 'Admin removed successfully.')
      await loadAdmins()
    } catch (deleteError) {
      toast.error(getApiErrorMessage(deleteError, 'Failed to remove admin account.'))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        description="Everyone with admin access. Invite new admins from the dashboard; remove access here."
        onRefresh={loadAdmins}
      />

      <StatStrip items={summaryItems(rows)} />

      {error && <ErrorNotice title="Couldn’t load admins" message={error} />}

      <Table
        columns={columns(deletingId, handleDelete)}
        data={rows}
        loading={loading}
        emptyMessage="No other admins yet."
        searchPlaceholder="Search by name or email"
      />
    </div>
  )
}

export default Admins
