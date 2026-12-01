const Input = ({ label, error, className = '', multiline, rows = 3, icon, ...props }) => {
  const inputClasses = `w-full rounded-md border border-stone-300 bg-white px-4 py-2.5 text-stone-900 transition-all duration-200 outline-none placeholder:text-stone-400 hover:border-stone-300 dark:bg-stone-900 dark:text-white dark:border-stone-700 dark:hover:border-stone-500 focus:ring-1 focus:ring-primary dark:focus:ring-amber-400 focus:border-transparent ${
    error ? 'border-red-500 focus:ring-red-500' : ''
  } ${icon ? (multiline ? 'pl-11' : 'pl-11') : ''}`

  return (
    <div className={className}>
      {label && (
        <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
            {icon}
          </div>
        )}
        {multiline ? (
          <textarea
            className={`${inputClasses} resize-none`}
            rows={rows}
            {...props}
          />
        ) : (
          <input
            className={inputClasses}
            {...props}
          />
        )}
      </div>
      {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
  )
}

export default Input
