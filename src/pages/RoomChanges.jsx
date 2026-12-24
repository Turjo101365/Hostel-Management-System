import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Badge from '../components/common/Badge'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import Select from '../components/common/Select'
import Table from '../components/common/Table'
import { ErrorNotice, PageHeader, StatStrip } from '../components/admin/PageParts'
import { roomChangesService } from '../services/adminService'
import { getApiErrorMessage } from '../services/api'
import { formatDateTime } from '../utils/helpers'
import { ROOM_CATEGORY_LABELS, getRoomChangeBadgeVariant } from '../utils/roomChanges'

const MAX_NOTE_LENGTH = 250

const countStatus = (requests, status) => requests.filter((request) => request.status === status).length

const roomLabel = (room) =>
  `Room ${room.room_number} · ${ROOM_CATEGORY_LABELS[room.category]} · ${room.free_beds} free${
    room.block_name ? ` · ${room.block_name}` : ''
  }`

const AnswerForm = ({ request, rooms, onDone }) => {
  const choices = rooms.filter((room) => room.room_id !== request.current_room_id)
  const wanted = choices.filter((room) => room.category === request.wanted_category)
  const others = choices.filter((room) => room.category !== request.wanted_category)
  const [roomId, setRoomId] = useState(wanted[0] ? String(wanted[0].room_id) : '')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState('')

  const answer = async (status) => {
    setSaving(status)

    try {
      await roomChangesService.answer(request.id, {
        status,
        note: note.trim(),
        ...(status === 'Approved' ? { room_id: Number(roomId) } : {}),
      })
      toast.success(status === 'Approved' ? 'Student moved to the new room.' : 'Request rejected.')
      onDone(true)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to save your answer right now.'))
      setSaving('')
      onDone(false)
    }
  }

  return (
    <div className="space-y-5">
      <p className="break-words text-sm text-stone-600 dark:text-stone-400">“{request.reason}”</p>

      <Select
        label="New room"
        aria-label="New room"
        value={roomId}
        onChange={(event) => setRoomId(event.target.value)}
        options={[
          {
            value: '',
            label: wanted.length ? 'Choose a room' : `No ${request.wanted_category} room is free. Choose another one`,
          },
          ...[...wanted, ...others].map((room) => ({ value: String(room.room_id), label: roomLabel(room) })),
        ]}
      />

      <div>
        <label htmlFor="note" className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
          Note for the student (optional)
        </label>
        <textarea
          id="note"
          rows={2}
          maxLength={MAX_NOTE_LENGTH}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="w-full rounded-md border border-stone-300 bg-white px-4 py-2.5 text-stone-900 outline-none focus:border-transparent focus:ring-1 focus:ring-primary dark:border-stone-700 dark:bg-stone-900 dark:text-white dark:focus:ring-amber-400"
        />
      </div>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="ghost" loading={saving === 'Rejected'} disabled={Boolean(saving)} onClick={() => answer('Rejected')}>
          Reject
        </Button>
        <Button type="button" loading={saving === 'Approved'} disabled={!roomId || Boolean(saving)} onClick={() => answer('Approved')}>
          Approve and move
        </Button>
      </div>
    </div>
  )
}

const RoomChanges = () => {
  const [data, setData] = useState({ requests: [], rooms: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)

  const load = useCallback(async () => {
    try {
      setData(await roomChangesService.getAll())
      setError('')
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Failed to load room change requests from the server.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const closeModal = useCallback(() => setSelected(null), [])

  // Reload after a refused answer too: a room may have filled up or the student may have cancelled.
  const handleDone = (saved) => {
    if (saved) closeModal()
    load()
  }

  const columns = [
    {
      header: 'Student',
      key: 'student_name',
      sortable: true,
      render: (row) => (
        <div className="min-w-[10rem]">
          <p className="font-medium text-ink dark:text-stone-100">{row.student_name}</p>
          <p className="text-xs text-stone-500 dark:text-stone-400">{row.student_email || 'No email'}</p>
        </div>
      ),
    },
    {
      header: 'Move',
      key: 'from_room_number',
      render: (row) => (
        <span className="whitespace-nowrap">
          {row.from_room_number} → {row.given_room_number || ROOM_CATEGORY_LABELS[row.wanted_category]}
        </span>
      ),
    },
    {
      header: 'Reason',
      key: 'reason',
      render: (row) => (
        <div className="min-w-[12rem] max-w-sm">
          <p className="line-clamp-2 break-words text-stone-600 dark:text-stone-400">{row.reason}</p>
          {row.admin_note ? <p className="mt-1 break-words text-xs text-stone-500">Note: {row.admin_note}</p> : null}
        </div>
      ),
    },
    {
      header: 'Requested',
      key: 'created_at',
      sortable: true,
      render: (row) => (
        <span className="whitespace-nowrap text-stone-600 dark:text-stone-400">{formatDateTime(row.created_at)}</span>
      ),
    },
    {
      header: 'Status',
      key: 'status',
      render: (row) => <Badge variant={getRoomChangeBadgeVariant(row.status)}>{row.status}</Badge>,
    },
    {
      header: '',
      key: 'action',
      render: (row) =>
        row.status === 'Pending' ? (
          <Button type="button" size="sm" onClick={() => setSelected(row)}>
            Answer
          </Button>
        ) : null,
    },
  ]

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        description="Students who want to move. Approving gives them the new room and frees the old bed."
        onRefresh={load}
      />

      <StatStrip
        items={[
          { label: 'Waiting', value: countStatus(data.requests, 'Pending') },
          { label: 'Approved', value: countStatus(data.requests, 'Approved') },
          { label: 'Rejected', value: countStatus(data.requests, 'Rejected') },
        ]}
      />

      {error ? <ErrorNotice title="Couldn’t load room changes" message={error} /> : null}

      <Table
        columns={columns}
        data={data.requests}
        loading={loading}
        emptyMessage="No room change requests yet."
        searchPlaceholder="Search by student, room or status"
      />

      <Modal
        isOpen={Boolean(selected)}
        onClose={closeModal}
        title={selected?.student_name}
        subtitle={
          selected
            ? `From Room ${selected.from_room_number} to a ${selected.wanted_category} room`
            : undefined
        }
      >
        {selected ? <AnswerForm key={selected.id} request={selected} rooms={data.rooms} onDone={handleDone} /> : null}
      </Modal>
    </div>
  )
}

export default RoomChanges
