import Badge from '../components/common/Badge'
import CrudResourcePage from '../components/admin/CrudResourcePage'
import { roomsService, studentsService } from '../services/adminService'
import { formatCurrency, formatDateTime } from '../utils/helpers'

const columns = [
  {
    header: 'Student',
    key: 'name',
    sortable: true,
    render: (row) => (
      <div className="min-w-[12rem]">
        <p className="font-medium text-ink dark:text-stone-100">{row.name}</p>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          {row.email || 'No email'} · #{row.student_id}
        </p>
      </div>
    ),
  },
  {
    header: 'Room',
    key: 'room_number',
    sortable: true,
    render: (row) => (
      <div className="min-w-[8rem]">
        <p className="text-ink dark:text-stone-100">
          {row.room_number ? `Room ${row.room_number}` : row.room_id ? `Room ${row.room_id}` : 'Unassigned'}
        </p>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          {[row.block_name, row.room_type].filter(Boolean).join(' · ') || '—'}
        </p>
      </div>
    ),
  },
  {
    header: 'Contact',
    key: 'phone_number',
    render: (row) => (
      <div className="min-w-[9rem]">
        <p>{row.phone_number || '—'}</p>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          Guardian: {row.guardian_contact || '—'}
        </p>
      </div>
    ),
  },
  {
    header: 'Paid',
    key: 'total_paid',
    sortable: true,
    render: (row) => (
      <div>
        <p className="font-medium text-ink dark:text-stone-100">{formatCurrency(row.total_paid)}</p>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          {Number(row.payment_records || 0)} payment{Number(row.payment_records) === 1 ? '' : 's'}
        </p>
      </div>
    ),
  },
  {
    header: 'Last seen',
    key: 'last_login',
    sortable: true,
    render: (row) => (
      <span className="whitespace-nowrap text-stone-600 dark:text-stone-400">
        {row.last_login ? formatDateTime(row.last_login) : 'Never'}
      </span>
    ),
  },
  {
    header: 'Status',
    key: 'status',
    render: (row) => (
      <Badge variant={row.status === 'Active' ? 'success' : 'warning'}>
        {row.status || 'Pending'}
      </Badge>
    ),
  },
]

const fields = [
  {
    name: 'name',
    label: 'Student Name',
    type: 'text',
    required: true,
    placeholder: 'Enter student name'
  },
  {
    name: 'room_id',
    label: 'Room',
    type: 'select',
    required: true,
    placeholder: 'Select a room',
    getOptions: ({ dependencies }) =>
      (dependencies.rooms || []).map((room) => ({
        value: String(room.room_id),
        label: `Room ${room.room_number} - ${room.hostel_block} - ${room.current_occupancy}/${room.capacity}`,
      }))
  },
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    placeholder: 'Enter student email'
  },
  {
    name: 'phone_number',
    label: 'Phone Number',
    type: 'text',
    placeholder: 'Enter phone number'
  },
  {
    name: 'guardian_contact',
    label: 'Guardian Contact',
    type: 'text',
    placeholder: 'Enter guardian phone number'
  }
]

const summaryItems = (rows) => [
  { label: 'Students', value: rows.length, tone: 'blue' },
  { label: 'Rooms in use', value: new Set(rows.map((row) => row.room_id)).size, tone: 'amber' },
  { label: 'With guardian info', value: rows.filter((row) => row.guardian_contact).length, tone: 'emerald' },
  { label: 'Collected', value: formatCurrency(rows.reduce((sum, row) => sum + Number(row.total_paid || 0), 0)), tone: 'violet' },
]

const loadDependencies = async () => {
  const rooms = await roomsService.getAll()
  return { rooms }
}

const getInitialValues = () => ({
  name: '',
  room_id: '',
  email: '',
  phone_number: '',
  guardian_contact: '',
})

const getEditValues = (row) => ({
  name: row.name || '',
  room_id: row.room_id ? String(row.room_id) : '',
  email: row.email || '',
  phone_number: row.phone_number || '',
  guardian_contact: row.guardian_contact || '',
})

const buildStudentPayload = (values) => ({
  name: values.name.trim(),
  room_id: Number(values.room_id),
  email: values.email.trim(),
  phone_number: values.phone_number.trim(),
  guardian_contact: values.guardian_contact.trim(),
})

const Students = () => (
  <CrudResourcePage
    title="Student Directory"
    description="Everyone living in the hostel, with their room and payment details."
    service={studentsService}
    columns={columns}
    fields={fields}
    summaryItems={summaryItems}
    loadDependencies={loadDependencies}
    getInitialValues={getInitialValues}
    getEditValues={getEditValues}
    buildCreatePayload={buildStudentPayload}
    buildUpdatePayload={buildStudentPayload}
    createLabel="Add Student"
    createTitle="Add Student"
    editTitle="Edit Student"
    searchPlaceholder="Search by name, email, phone or room"
    emptyMessage="No students yet."
    getDeleteMessage={(row) => `Delete ${row.name}? Related booking, payment, leave, and roommate records for this student will also be removed.`}
  />
)

export default Students
