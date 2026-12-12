import { useEffect, useState } from "react";

const STORAGE_PREFIX = "exam_focus_departures:";
const FOCUS_SETTLE_MS = 250;

function readCount(key) {
  try {
    const value = Number(sessionStorage.getItem(key));
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export default function ExamFocusWarning({ sessionId }) {
  const storageKey = `${STORAGE_PREFIX}${sessionId}`;
  const [count, setCount] = useState(() => readCount(storageKey));
  const [dismissedCount, setDismissedCount] = useState(() => readCount(storageKey));

  useEffect(() => {
    let away = false;
    let resumeTimer = null;
    const cancelResume = () => {
      clearTimeout(resumeTimer);
      resumeTimer = null;
    };
    const leave = () => {
      cancelResume();
      away = true;
    };
    const resume = () => {
      cancelResume();
      if (!away || document.visibilityState !== "visible" || !document.hasFocus()) return;
      resumeTimer = setTimeout(() => {
        resumeTimer = null;
        if (!away || document.visibilityState !== "visible" || !document.hasFocus()) return;
        away = false;
        setCount(value => value + 1);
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
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, String(count));
    } catch {
      return;
    }
  }, [storageKey, count]);

  if (count <= dismissedCount) return null;
  return <div role="alert" className="sticky top-0 z-20 mb-4 flex items-start justify-between gap-3 rounded-xl border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950 shadow-sm dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
    <div>
      <p className="font-semibold">Bạn đã rời tab hoặc cửa sổ làm bài {count} lần.</p>
      <p className="mt-1">Hãy tập trung vào bài thi. Thời gian vẫn tiếp tục chạy; đáp án được giữ nguyên.</p>
    </div>
    <button type="button" onClick={() => setDismissedCount(count)} aria-label="Đóng cảnh báo rời màn hình" className="shrink-0 rounded-lg px-2 py-1 font-medium hover:bg-amber-200 dark:hover:bg-amber-900">Đóng</button>
  </div>;
}
