const variants = {
  default: { box: 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300', dot: null },
  success: { box: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300', dot: 'bg-emerald-500' },
  warning: { box: 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300', dot: 'bg-amber-500' },
  danger: { box: 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300', dot: 'bg-red-500' },
  info: { box: 'bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300', dot: 'bg-sky-500' },
}

const Badge = ({ children, variant = 'default', className = '' }) => {
  const style = variants[variant] || variants.default

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${style.box} ${className}`}
    >
      {style.dot ? <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} /> : null}
      {children}
    </span>
  )
}

export default Badge
