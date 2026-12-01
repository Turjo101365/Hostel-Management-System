import Badge from '../components/common/Badge'
import CrudResourcePage from '../components/admin/CrudResourcePage'
import { blocksService, roomsService } from '../services/adminService'

const columns = [
  {
    header: 'Room',
    key: 'room_number',
    sortable: true,
    render: (row) => (
      <div>
        <p className="font-medium text-ink dark:text-stone-100">Room {row.room_number}</p>
        <p className="text-xs text-stone-500 dark:text-stone-400">{row.hostel_block || 'No block'}</p>
      </div>
    ),
  },
  { header: 'Type', key: 'type', sortable: true },
  {
    header: 'Beds taken',
    key: 'current_occupancy',
    sortable: true,
    render: (row) => {
      const capacity = Number(row.capacity || 0)
      const used = Number(row.current_occupancy || 0)
      const percent = capacity ? Math.min(100, Math.round((used / capacity) * 100)) : 0
      return (
        <div className="flex min-w-[9rem] items-center gap-3">
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
            <div
              className={`h-full rounded-full ${percent >= 100 ? 'bg-stone-500' : 'bg-emerald-500'}`}
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="tabular-nums text-stone-600 dark:text-stone-400">
            {used}/{capacity}
          </span>
        </div>
      )
    },
  },
  {
    header: 'Status',
    key: 'status',
    render: (row) => (
      <Badge variant={row.status === 'Full' ? 'default' : row.status === 'Available' ? 'success' : 'warning'}>
        {row.status}
      </Badge>
    ),
  },
]

const fields = [
  {
    name: 'room_number',
    label: 'Room Number',
    type: 'text',
    required: true,
    placeholder: 'Enter room number'
  },
  {
    name: 'hostel_block_id',
    label: 'Block',
    type: 'select',
    required: true,
    placeholder: 'Select a block',
    getOptions: ({ dependencies }) =>
      (dependencies.blocks || []).map((block) => ({
        value: String(block.block_id),
        label: `${block.block_name} (${block.total_rooms} rooms)`,
      }))
  },
  {
    name: 'capacity',
    label: 'Capacity',
    type: 'number',
    required: true,
    min: 1,
    placeholder: 'Enter room capacity'
  },
  {
    name: 'type',
    label: 'Room Type',
    type: 'select',
    required: true,
    placeholder: 'Select room type',
    options: [
      { value: 'Single', label: 'Single' },
      { value: 'Double', label: 'Double' },
      { value: 'Triple', label: 'Triple' },
      { value: 'Shared', label: 'Shared' },
    ]
  }
]

const summaryItems = (rows) => {
  const totalCapacity = rows.reduce((sum, row) => sum + Number(row.capacity || 0), 0)
  const occupiedBeds = rows.reduce((sum, row) => sum + Number(row.current_occupancy || 0), 0)

  return [
    { label: 'Rooms', value: rows.length, tone: 'blue' },
    { label: 'With free beds', value: rows.filter((row) => row.status === 'Available').length, tone: 'emerald' },
    { label: 'Full', value: rows.filter((row) => row.status === 'Full').length, tone: 'rose' },
    { label: 'Beds taken', value: `${occupiedBeds}/${totalCapacity}`, tone: 'amber' },
  ]
}

const loadDependencies = async () => {
  const blocks = await blocksService.getAll()
  return { blocks }
}

const getInitialValues = () => ({
  room_number: '',
  hostel_block_id: '',
  capacity: '',
  type: '',
})

const getEditValues = (row) => ({
  room_number: row.room_number || '',
  hostel_block_id: row.hostel_block_id ? String(row.hostel_block_id) : '',
  capacity: row.capacity ? String(row.capacity) : '',
  type: row.type || '',
})

const buildRoomPayload = (values) => ({
  room_number: values.room_number.trim(),
  hostel_block_id: Number(values.hostel_block_id),
  capacity: Number(values.capacity),
  type: values.type.trim(),
})

const Rooms = () => (
  <CrudResourcePage
    title="Room Directory"
    description="Every room, which block it’s in, and how many beds it has."
    service={roomsService}
    columns={columns}
    fields={fields}
    summaryItems={summaryItems}
    loadDependencies={loadDependencies}
    getInitialValues={getInitialValues}
    getEditValues={getEditValues}
    buildCreatePayload={buildRoomPayload}
    buildUpdatePayload={buildRoomPayload}
    createLabel="Add Room"
    createTitle="Add Room"
    editTitle="Edit Room"
    searchPlaceholder="Search rooms by number, block, type, or status..."
    emptyMessage="No rooms added yet."
    formNote="Current occupancy is updated automatically from the students assigned to each room."
    getDeleteMessage={(row) => `Delete Room ${row.room_number}? This will also remove its maintenance records.`}
  />
)

export default Rooms
