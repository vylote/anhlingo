import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { DialogContext } from "./dialogContext";

const actionStyles = {
  secondary: "border border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700",
  primary: "bg-blue-700 text-white hover:bg-blue-800",
  danger: "bg-red-700 text-white hover:bg-red-800",
};

function ActionDialog({ title, message, actions, settle }) {
  const ref = useRef(null);
  const titleId = useId();
  const messageId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={typeof message === "string" ? messageId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        settle(null);
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain [overflow-wrap:anywhere] w-[calc(100%-2rem)] max-w-md rounded-2xl border border-gray-200 bg-study-surface p-6 text-gray-900 shadow-xl backdrop:bg-gray-950/65 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
    >
      <h2 id={titleId} className="text-lg font-bold">{title}</h2>
      <div id={messageId} className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-600 dark:text-gray-300">
        {message}
      </div>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        {actions.map(({ value, label, variant = "secondary" }, index) => (
          <button
            key={value}
            type="button"
            autoFocus={index === 0}
            onClick={() => settle(value)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${actionStyles[variant]}`}
          >
            {label}
          </button>
        ))}
      </div>
    </dialog>
  );
}

export default function DialogProvider({ children }) {
  const pending = useRef(null);
  const [options, setOptions] = useState(null);

  const settle = useCallback((value) => {
    if (!pending.current) return;
    const { resolve } = pending.current;
    pending.current = null;
    setOptions(null);
    resolve(value);
  }, []);

  const open = useCallback((owner, configuration) => {
    if (pending.current) return Promise.resolve(null);
    return new Promise((resolve) => {
      pending.current = { owner, resolve };
      setOptions(configuration);
    });
  }, []);

  const dismiss = useCallback((owner) => {
    if (pending.current?.owner === owner) settle(null);
  }, [settle]);

  const context = useMemo(() => ({ open, dismiss }), [open, dismiss]);

  return (
    <DialogContext.Provider value={context}>
      {children}
      {options && <ActionDialog {...options} settle={settle} />}
    </DialogContext.Provider>
  );
}
