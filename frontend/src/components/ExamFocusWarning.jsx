import focusPolicy from "../../../shared/exam-focus-policy.json";
import { createContext, useContext, useEffect, useRef, useState } from "react";

const FocusContext = createContext(null);
const STORAGE_PREFIX = "exam_focus_departures:";
const FOCUS_SETTLE_MS = focusPolicy.focusSettleMs;

function readCount(key) {
  try {
    const value = Number(sessionStorage.getItem(key));
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function ExamFocusProvider({ sessionId, onLimitReached, children }) {
  const submittedSession = useRef(null);
  const storageKey = `${STORAGE_PREFIX}${sessionId}`;
  const [state, setState] = useState(() => ({ key: storageKey, count: readCount(storageKey) }));
  const count = state.key === storageKey ? state.count : readCount(storageKey);
  useEffect(() => {
    if (!sessionId) return;
    let away = false;
    let resumeTimer = null;
    const cancelResume = () => {
      clearTimeout(resumeTimer);
      resumeTimer = null;
    };
    const leave = () => {
      cancelResume();
      if (away) return;
      away = true;
      setState(previous => ({ key: storageKey, count: (previous.key === storageKey ? previous.count : readCount(storageKey)) + 1 }));
    };
    const resume = () => {
      cancelResume();
      if (!away || document.visibilityState !== "visible" || !document.hasFocus()) return;
      resumeTimer = setTimeout(() => {
        resumeTimer = null;
        if (!away || document.visibilityState !== "visible" || !document.hasFocus()) return;
        away = false;
      }, FOCUS_SETTLE_MS);
    };
    const visibility = () => {
      if (document.visibilityState === "hidden") leave();
      else resume();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", leave);
    window.addEventListener("focus", resume);
    return () => {
      cancelResume();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", leave);
      window.removeEventListener("focus", resume);
    };
  }, [sessionId, storageKey]);

  useEffect(() => {
    if (!sessionId) return;
    try { sessionStorage.setItem(storageKey, String(count)); } catch { return; }
  }, [sessionId, storageKey, count]);
  useEffect(() => {
    if (!sessionId || count < focusPolicy.maxDepartures || submittedSession.current === storageKey || !onLimitReached) return;
    submittedSession.current = storageKey;
    Promise.resolve(onLimitReached()).catch(() => {});
  }, [sessionId, storageKey, count, onLimitReached]);
  return <FocusContext.Provider value={sessionId ? count : null}>{children}</FocusContext.Provider>;
}

export default function ExamFocusWarning({ persistent = false }) {
  const count = useContext(FocusContext);
  if (count === null || (!persistent && count === 0)) return null;
  return <div role={count > 0 ? "alert" : undefined} className="rounded-xl border border-amber-400/50 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
    <p className="font-semibold">Số lần rời màn hình: <span className="tabular-nums">{count}/{focusPolicy.maxDepartures}</span></p>
    <p className="mt-1">{count >= focusPolicy.maxDepartures ? "Đã đạt giới hạn rời màn hình. Bài được tự động nộp; nếu lỗi mạng, hãy thử nộp lại." : `Rời màn hình ${focusPolicy.maxDepartures} lần sẽ tự động nộp bài.`}</p>
  </div>;
}
