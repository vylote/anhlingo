import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({
  page,
  totalPages,
  onChange,
  maxButtons = 5,
  summary,
  disabled = false,
  className = "",
}) {
  const pageCount = Math.max(1, totalPages || 0);

  const windowSize = Math.max(1, Math.min(maxButtons, pageCount));
  const start = Math.max(1, Math.min(page - Math.floor(windowSize / 2), pageCount - windowSize + 1));
  const end = start + windowSize - 1;
  const pages = Array.from({ length: windowSize }, (_, index) => start + index);
  const base = "inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-40";
  const idle = `${base} border-study-border bg-study-surface text-gray-700 enabled:hover:bg-study-hover dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:enabled:hover:bg-gray-700`;

  const pageButton = (number) => (
    <button
      key={number}
      type="button"
      aria-label={`Trang ${number}`}
      aria-current={number === page ? "page" : undefined}
      disabled={disabled}
      onClick={() => { if (number !== page) onChange(number); }}
      className={number === page ? `${base} border-violet-700 bg-violet-700 text-white` : idle}
    >
      {number}
    </button>
  );

  return (
    <nav className={`flex flex-wrap items-center gap-2 ${summary ? "justify-between" : "justify-center"} ${className}`} aria-label="Phân trang">
      {summary && <span className="text-xs text-gray-600 dark:text-gray-400">{summary}</span>}
      {(
        <div className="flex flex-wrap items-center gap-1">
          <button type="button" aria-label="Trang trước" onClick={() => onChange(page - 1)} disabled={disabled || page <= 1} className={idle}>
            <ChevronLeft aria-hidden="true" size={16} />
          </button>
          {start > 1 && pageButton(1)}
          {start > 2 && <span aria-hidden="true" className="px-1 text-gray-500">…</span>}
          {pages.map(pageButton)}
          {end < pageCount - 1 && <span aria-hidden="true" className="px-1 text-gray-500">…</span>}
          {end < pageCount && pageButton(pageCount)}
          <button type="button" aria-label="Trang sau" onClick={() => onChange(page + 1)} disabled={disabled || page >= pageCount} className={idle}>
            <ChevronRight aria-hidden="true" size={16} />
          </button>
        </div>
      )}
    </nav>
  );
}
