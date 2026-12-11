import { useLayoutEffect, useRef } from "react";

export default function ModalDialog({ children, onClose, className = "", variant = "modal", ...props }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const previous = document.activeElement;
    const dialog = ref.current;
    dialog.showModal();
    return () => {
      dialog.close();
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return <dialog
    {...props}
    ref={ref}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onKeyDown={event => {
      if (event.key === "Escape") { event.preventDefault(); onClose(); }
    }}
    onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
    }}
    className={`${variant === "drawer" ? "fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-[85vw] max-w-[350px]" : "fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] rounded-2xl"} overflow-y-auto overscroll-contain border border-study-border bg-study-surface text-gray-900 shadow-2xl backdrop:bg-black/60 dark:border-gray-700 dark:bg-gray-900 dark:text-white ${className}`}
  >{children}</dialog>;
}
