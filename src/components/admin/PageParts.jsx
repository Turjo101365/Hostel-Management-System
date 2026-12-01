import { AlertTriangle, RefreshCcw } from 'lucide-react'

export const PageHeader = ({ description, onRefresh, children }) => (
  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <p className="max-w-xl text-base text-stone-600 dark:text-stone-400">{description}</p>

    <div className="flex shrink-0 items-center gap-2">
      {onRefresh ? (
        <button
          type="button"
          onClick={onRefresh}
          aria-label="Refresh"
          title="Refresh"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-stone-300 text-stone-600 transition hover:border-stone-400 hover:text-ink dark:border-stone-700 dark:text-stone-300 dark:hover:border-stone-500 dark:hover:text-white"
        >
          <RefreshCcw className="h-4 w-4" />
        </button>
      ) : null}
      {children}
    </div>
  </div>
)

export const StatStrip = ({ items = [] }) => {
  if (items.length === 0) return null

  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-stone-200 bg-stone-200 dark:border-stone-800 dark:bg-stone-800 sm:flex">
      {items.map((item) => (
        <div
          key={item.label}
          className="bg-white px-5 py-4 dark:bg-stone-900 sm:flex-1 [&:last-child:nth-child(odd)]:col-span-2"
        >
          <p className="text-sm text-stone-500 dark:text-stone-400">{item.label}</p>
          <p className="mt-1 font-serif text-3xl font-medium text-ink dark:text-stone-50">{item.value}</p>
        </div>
      ))}
    </div>
  )
}

export const ErrorNotice = ({ title, message }) => (
  <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-5 py-4 text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.8} />
    <div>
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm opacity-90">{message}</p>
    </div>
  </div>
)
