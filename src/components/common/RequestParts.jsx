import Badge from './Badge'
import Button from './Button'
import Card from './Card'

const inputClass =
  'w-full rounded-md border border-stone-300 bg-white px-4 py-2.5 text-stone-900 outline-none focus:border-transparent focus:ring-1 focus:ring-primary dark:border-stone-700 dark:bg-stone-900 dark:text-white dark:[color-scheme:dark] dark:focus:ring-amber-400'

/** A labelled input, or a textarea when it gets rows. */
export const Field = ({ id, label, rows, ...props }) => {
  const Input = rows ? 'textarea' : 'input'

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
        {label}
      </label>
      <Input id={id} rows={rows} className={inputClass} {...props} />
    </div>
  )
}

/** The requests of a student: [{ id, title, detail, status, variant, onWithdraw }]. */
export const RequestList = ({ title, items, emptyMessage, busy }) => (
  <Card title={title}>
    {items.length === 0 ? (
      <p className="text-sm text-stone-500 dark:text-stone-400">{emptyMessage}</p>
    ) : (
      <ul className="divide-y divide-stone-200 dark:divide-stone-800">
        {items.map((item) => (
          <li key={item.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="break-words font-medium text-ink dark:text-stone-100">{item.title}</p>
              <p className="mt-1 break-words text-sm text-stone-600 dark:text-stone-400">{item.detail}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Badge variant={item.variant}>{item.status}</Badge>
              {item.onWithdraw ? (
                <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={item.onWithdraw}>
                  Withdraw
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    )}
  </Card>
)
