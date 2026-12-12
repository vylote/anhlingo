import { useId } from "react";

export default function AdminPanel({ title, id, action, children }) {
  const generatedId = useId();
  const headingId = id || generatedId;
  return <section aria-labelledby={headingId} className="min-w-0 rounded-2xl border border-study-border bg-study-surface p-3 dark:border-gray-700 dark:bg-[#18232c] sm:p-4">
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-data-divider pb-2">
      <h2 id={headingId} className="text-sm font-semibold text-gray-950 dark:text-gray-100">{title}</h2>
      {action}
    </div>
    {children}
  </section>;
}
