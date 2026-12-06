import { createContext, useCallback, useContext, useEffect, useRef } from "react";

export const DialogContext = createContext(null);

export function useDialog() {
  const { open, dismiss } = useContext(DialogContext);
  const owner = useRef(Symbol("dialog owner"));
  const openDialog = useCallback((options) => open(owner.current, options), [open]);
  const dismissDialog = useCallback(() => dismiss(owner.current), [dismiss]);

  useEffect(() => dismissDialog, [dismissDialog]);

  return { openDialog, dismissDialog };
}
