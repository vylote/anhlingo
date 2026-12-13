import SearchIcon from "./SearchIcon";

const controlClass = "filter-control h-9 rounded-lg border border-study-border bg-study-surface px-3 text-sm text-gray-900 focus-visible:outline-2 focus-visible:outline-study-secondary dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:focus-visible:outline-violet-400";

export default function FilterBar({
  search,
  filters = [],
  onSubmit,
  submitLabel = "Tìm",
  actions,
  className = "",
}) {
  return (
    <form
      role="search"
      aria-label="Tìm kiếm và lọc"
      className={`filter-bar flex flex-wrap items-center gap-2 ${className}`}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
    >
      {search && (
        <div className="relative min-w-0 basis-full sm:basis-auto flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
          <input
            type="search"
            maxLength={search.maxLength}
            aria-label={search.label}
            placeholder={search.placeholder}
            value={search.value}
            onChange={(event) => search.onChange(event.target.value)}
            className={`${controlClass} w-full pl-9`}
          />
        </div>
      )}
      {filters.map(({ id, label, value, onChange, options }) => (
        <select
          key={id}
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${controlClass} min-w-0 max-w-full flex-1 cursor-pointer sm:flex-none`}
        >
          {options.map(({ value: optionValue, label: optionLabel }) => (
            <option key={optionValue} value={optionValue}>{optionLabel}</option>
          ))}
        </select>
      ))}
      {onSubmit && (
        <button type="submit" className="h-9 rounded-lg bg-study-secondary px-3 text-sm font-semibold text-white hover:bg-study-feature dark:bg-violet-700 dark:hover:bg-violet-800">
          {submitLabel}
        </button>
      )}
      {actions}
    </form>
  );
}
