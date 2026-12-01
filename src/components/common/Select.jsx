const Select = ({ label, error, options = [], className = '', ...props }) => {
  return (
    <div className={className}>
      {label && (
        <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
          {label}
        </label>
      )}
      <select
        className={`w-full rounded-md border border-stone-300 bg-white px-4 py-2.5 text-stone-900 transition-all duration-200 outline-none hover:border-stone-300 dark:bg-stone-900 dark:text-white dark:border-stone-700 dark:hover:border-stone-500 focus:ring-1 focus:ring-primary dark:focus:ring-amber-400 focus:border-transparent ${
          error ? 'border-red-500 focus:ring-red-500' : ''
        }`}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
  )
}

export default Select
