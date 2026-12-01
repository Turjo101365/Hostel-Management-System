import CrudResourcePage from '../components/admin/CrudResourcePage'
import { feesService } from '../services/adminService'
import { formatCurrency } from '../utils/helpers'

const columns = [
  {
    header: 'Fee',
    key: 'type',
    sortable: true,
    render: (row) => (
      <div>
        <p className="font-medium text-ink dark:text-stone-100">{row.type}</p>
        <p className="text-xs text-stone-500 dark:text-stone-400">#{row.fee_id}</p>
      </div>
    ),
  },
  {
    header: 'Amount',
    key: 'amount',
    sortable: true,
    render: (row) => <span className="font-medium tabular-nums text-ink dark:text-stone-100">{formatCurrency(row.amount)}</span>,
  },
]

const fields = [
  {
    name: 'type',
    label: 'Fee Type',
    type: 'text',
    required: true,
    placeholder: 'Enter fee type'
  },
  {
    name: 'amount',
    label: 'Amount',
    type: 'number',
    required: true,
    min: 1,
    placeholder: 'Enter fee amount'
  }
]

const summaryItems = (rows) => {
  const amounts = rows.map((row) => Number(row.amount || 0))
  const highestFee = amounts.length ? Math.max(...amounts) : 0
  const averageFee = amounts.length ? Math.round(amounts.reduce((sum, value) => sum + value, 0) / amounts.length) : 0

  return [
    { label: 'Fee types', value: rows.length, tone: 'blue' },
    { label: 'Highest', value: formatCurrency(highestFee), tone: 'amber' },
    { label: 'Average', value: formatCurrency(averageFee), tone: 'emerald' },
  ]
}

const getInitialValues = () => ({
  type: '',
  amount: '',
})

const getEditValues = (row) => ({
  type: row.type || '',
  amount: row.amount ? String(row.amount) : '',
})

const buildFeePayload = (values) => ({
  type: values.type.trim(),
  amount: Number(values.amount),
})

const FeeStructure = () => (
  <CrudResourcePage
    title="Fee Structure"
    description="The fees students pay, and how much each one is."
    service={feesService}
    columns={columns}
    fields={fields}
    summaryItems={summaryItems}
    getInitialValues={getInitialValues}
    getEditValues={getEditValues}
    buildCreatePayload={buildFeePayload}
    buildUpdatePayload={buildFeePayload}
    createLabel="Add Fee Type"
    createTitle="Add Fee Type"
    editTitle="Edit Fee Type"
    searchPlaceholder="Search fees by type, ID, or amount..."
    emptyMessage="No fees set up yet."
    getDeleteMessage={(row) => `Delete fee type "${row.type}"?`}
  />
)

export default FeeStructure
