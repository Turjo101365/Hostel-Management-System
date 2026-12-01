import { useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '../common/Button'
import Input from '../common/Input'
import Modal from '../common/Modal'
import Select from '../common/Select'
import Table from '../common/Table'
import { ErrorNotice, PageHeader, StatStrip } from './PageParts'
import { getApiErrorMessage } from '../../services/api'

const CrudResourcePage = ({
  title,
  description,
  service,
  columns,
  fields,
  summaryItems,
  loadDependencies,
  getInitialValues = () => ({}),
  getEditValues = (row) => ({ ...row }),
  buildCreatePayload = (values) => values,
  buildUpdatePayload = (values) => values,
  validate,
  getDeleteMessage,
  createLabel = 'Add Record',
  createTitle = 'Add Record',
  editTitle = 'Edit Record',
  emptyMessage = 'No records available yet.',
  searchPlaceholder = 'Search records...',
  formNote,
  modalSize = 'lg',
}) => {
  const [rows, setRows] = useState([])
  const [dependencies, setDependencies] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRow, setEditingRow] = useState(null)
  const [formValues, setFormValues] = useState({})
  const [formErrors, setFormErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const loadPageData = async (includeDependencies = true) => {
    setLoading(true)
    setError('')

    try {
      const tasks = [service.getAll()]

      if (includeDependencies && loadDependencies) {
        tasks.push(loadDependencies())
      }

      const [data, dependencyData] = await Promise.all(tasks)

      setRows(Array.isArray(data) ? data : [])

      if (includeDependencies && loadDependencies) {
        setDependencies(dependencyData || {})
      }
    } catch (fetchError) {
      const message = getApiErrorMessage(fetchError, `Failed to load ${title.toLowerCase()}.`)
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPageData(true)
  }, [])

  const metrics = summaryItems ? summaryItems(rows) : []

  const resetForm = () => {
    setFormErrors({})
    setFormValues(getInitialValues({ dependencies, rows }))
  }

  const openCreateModal = () => {
    setEditingRow(null)
    resetForm()
    setIsModalOpen(true)
  }

  const openEditModal = (row) => {
    setEditingRow(row)
    setFormErrors({})
    setFormValues(getEditValues(row, { dependencies, rows }))
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingRow(null)
    setFormErrors({})
  }

  const handleChange = (name, value) => {
    setFormValues((currentValues) => ({
      ...currentValues,
      [name]: value,
    }))

    setFormErrors((currentErrors) => {
      if (!currentErrors[name]) {
        return currentErrors
      }

      return {
        ...currentErrors,
        [name]: '',
      }
    })
  }

  const runValidation = () => {
    const nextErrors = {}

    fields.forEach((field) => {
      const rawValue = formValues[field.name]
      const hasValue =
        rawValue !== null &&
        rawValue !== undefined &&
        String(rawValue).trim() !== ''

      if (field.required && !hasValue) {
        nextErrors[field.name] = `${field.label} is required.`
      }
    })

    if (validate) {
      const customErrors = validate(formValues, { dependencies, rows, editingRow }) || {}
      Object.assign(nextErrors, customErrors)
    }

    setFormErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!runValidation()) {
      return
    }

    setSaving(true)

    try {
      if (editingRow) {
        const payload = buildUpdatePayload(formValues, { dependencies, rows, editingRow })
        await service.update(editingRow.id, payload)
        toast.success(`${title} record updated successfully.`)
      } else {
        const payload = buildCreatePayload(formValues, { dependencies, rows })
        await service.create(payload)
        toast.success(`${title} record added successfully.`)
      }

      closeModal()
      await loadPageData(true)
    } catch (saveError) {
      const message = getApiErrorMessage(saveError, 'Unable to save changes right now.')
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (row) => {
    const fallbackLabel = row.name || row.block_name || row.room_number || row.student_name || row.id
    const confirmationMessage =
      getDeleteMessage?.(row) || `Delete ${fallbackLabel}? This action cannot be undone.`

    if (!window.confirm(confirmationMessage)) {
      return
    }

    setDeletingId(row.id)

    try {
      await service.remove(row.id)
      toast.success('Record deleted successfully.')
      await loadPageData(true)
    } catch (deleteError) {
      const message = getApiErrorMessage(deleteError, 'Unable to delete this record right now.')
      toast.error(message)
    } finally {
      setDeletingId(null)
    }
  }

  const actionColumn = {
    header: '',
    key: 'actions',
    render: (row) => (
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => openEditModal(row)}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </button>
        <button
          type="button"
          disabled={deletingId === row.id}
          onClick={() => handleDelete(row)}
          aria-label="Delete"
          className="inline-flex items-center rounded-md p-2 text-stone-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-950/30 dark:hover:text-red-400"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    ),
  }

  const tableColumns = [...columns, actionColumn]
  const activeFormNote =
    typeof formNote === 'function' ? formNote({ editingRow, values: formValues }) : formNote
  const modalSubtitle = editingRow
    ? 'Update the details below and save.'
    : 'Fill in the details below to add a new record.'

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader description={description} onRefresh={() => loadPageData(true)}>
        <Button type="button" onClick={openCreateModal} className="h-10">
          <Plus className="mr-1.5 h-4 w-4" />
          {createLabel}
        </Button>
      </PageHeader>

      <StatStrip items={metrics} />

      {error && <ErrorNotice title={`Couldn’t load ${title.toLowerCase()}`} message={error} />}

      <Table
        columns={tableColumns}
        data={rows}
        loading={loading}
        emptyMessage={emptyMessage}
        searchPlaceholder={searchPlaceholder}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingRow ? editTitle : createTitle}
        subtitle={modalSubtitle}
        badge={editingRow ? 'Editing' : 'New'}
        size={modalSize}
      >
        <form className="space-y-6" onSubmit={handleSubmit}>
          {activeFormNote && (
            <div className="rounded-md border-l-2 border-amber-500 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
              {activeFormNote}
            </div>
          )}

          <div>
            <div className="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2">
              {fields.map((field) => {
                const value = formValues[field.name] ?? ''
                const fieldKey = `${field.name}-${editingRow ? 'edit' : 'create'}`
                const resolvedOptions =
                  typeof field.getOptions === 'function'
                    ? field.getOptions({ dependencies, rows, editingRow, values: formValues })
                    : field.options || []

                const options = field.type === 'select' && field.placeholder
                  ? [{ value: '', label: field.placeholder }, ...resolvedOptions]
                  : resolvedOptions

                return (
                  <div
                    key={fieldKey}
                    className={field.fullWidth ? 'md:col-span-2' : ''}
                  >
                    <div>
                      {field.type === 'select' ? (
                        <Select
                          label={field.label}
                          value={value}
                          error={formErrors[field.name]}
                          options={options}
                          disabled={saving || field.disabled}
                          onChange={(event) => handleChange(field.name, event.target.value)}
                        />
                      ) : (
                        <Input
                          label={field.label}
                          type={field.type === 'textarea' ? undefined : field.type || 'text'}
                          value={value}
                          error={formErrors[field.name]}
                          placeholder={field.placeholder}
                          disabled={saving || field.disabled}
                          multiline={field.type === 'textarea'}
                          rows={field.rows || 4}
                          min={field.min}
                          step={field.step}
                          onChange={(event) => handleChange(field.name, event.target.value)}
                        />
                      )}

                      {field.helpText && (
                        <p className="mt-2 text-xs leading-5 text-stone-500 dark:text-stone-400">
                          {field.helpText}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="flex justify-end border-t border-stone-200 pt-5 dark:border-stone-800">
            <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingRow ? 'Save changes' : 'Save'}
            </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default CrudResourcePage
