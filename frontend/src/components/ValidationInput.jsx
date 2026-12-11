import { useId, useState } from "react";
import { AlertCircle } from "lucide-react";

export default function ValidationInput({ error, className = "auth-input", ...inputProps }) {
  const id = useId();
  const errorId = `${id}-error`;
  const tooltipId = `${id}-tooltip`;
  const [dismissed, setDismissed] = useState(false);

  return (
    <div
      className="group relative"
      onFocusCapture={() => setDismissed(false)}
      onMouseEnter={() => setDismissed(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") setDismissed(true);
      }}
    >
      <input
        {...inputProps}
        className={`${className} pr-12 aria-invalid:border-rose-500 dark:aria-invalid:border-rose-400`}
        aria-invalid={Boolean(error)}
        aria-describedby={[inputProps["aria-describedby"], error ? errorId : null].filter(Boolean).join(" ") || undefined}
      />
      {error && (
        <>
          <span id={errorId} className="sr-only" aria-live="polite">{error}</span>
          <button
            type="button"
            aria-label="Xem lỗi nhập liệu"
            aria-describedby={errorId}
            onClick={() => setDismissed(false)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-rose-600 dark:text-rose-400 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </button>
          <p
            id={tooltipId}
            role="tooltip"
            className={`absolute top-full inset-x-0 z-20 mt-2 lg:top-1/2 lg:left-full lg:right-auto lg:mt-0 lg:ml-3 lg:w-64 lg:-translate-y-1/2 break-words rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-900 shadow-lg dark:border-rose-800 dark:bg-[#302027] dark:text-rose-200 ${dismissed ? "invisible" : "invisible group-hover:visible group-focus-within:visible"}`}
          >
            {error}
          </p>
        </>
      )}
    </div>
  );
}
