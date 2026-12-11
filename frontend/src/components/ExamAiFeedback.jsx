import { useState, useEffect } from "react";
import { AlertTriangle, RotateCw, Loader2 } from "lucide-react";
import api from "../api/api";
function normalizeMistakes(commonMistakes) {
  if (!commonMistakes) return [];
  if (Array.isArray(commonMistakes)) {
    return commonMistakes.map(m => typeof m === "string" ? m.trim() : JSON.stringify(m)).filter(Boolean);
  }
  if (typeof commonMistakes === "string") {
    const cleaned = commonMistakes.replace(/\bQ(\d+):/gi, "Câu $1:");
    const parts = cleaned.split(/\b\d+[.)]\s+/).map(s => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts;
    return [cleaned.trim()];
  }
  return [];
}
const POLL_INTERVAL_MS = 2000;
const POLL_DEADLINE_MS = 120000;
const REQUEST_TIMEOUT_MS = 10000;
const MAX_REQUESTS = 61;

export default function ExamAiFeedback({ sessionId, className = "" }) {
  return sessionId ? <FeedbackSession key={sessionId} sessionId={sessionId} className={className} /> : null;
}

function FeedbackSession({ sessionId, className }) {
  const [revision, setRevision] = useState(0);
  const [response, setResponse] = useState(null);
  const loading = response?.revision !== revision || response.status === "loading";
  const feedback = loading ? null : response.feedback;
  const error = loading ? null : response.error;

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    let stopped = false;
    const deadline = Date.now() + POLL_DEADLINE_MS;
    const finish = value => {
      if (stopped) return;
      stopped = true;
      clearTimeout(timer);
      clearTimeout(deadlineTimer);
      controller.abort();
      setResponse({ revision, ...value });
    };
    const timeout = () => finish({ status: "error", error: "Chưa nhận được phản hồi AI trong thời gian chờ. Bạn có thể thử lại." });
    const deadlineTimer = setTimeout(timeout, POLL_DEADLINE_MS);
    const poll = async (count = 1) => {
      try {
        const res = await api.get(`/exams/sessions/${sessionId}/ai-feedback`, {
          signal: controller.signal,
          params: revision > 0 && count === 1 ? { retry: true } : undefined,
          timeout: Math.min(REQUEST_TIMEOUT_MS, Math.max(1, deadline - Date.now()))
        });
        if (stopped) return;
        const data = res.data?.result;
        if (data?.status === "ANALYZED" || data?.status === "PERFECT") {
          finish({ status: "ready", feedback: data });
        } else if (data?.status === "FAILED") {
          finish({ status: "error", error: data.message || "AI chưa giải thích được bài làm. Vui lòng thử lại." });
        } else if (data?.status !== "PROCESSING") {
          finish({ status: "error", error: "Không thể tải phản hồi AI. Bạn có thể thử lại." });
        } else if (count >= MAX_REQUESTS || Date.now() >= deadline) {
          timeout();
        } else {
          timer = setTimeout(() => { poll(count + 1).catch(() => finish({ status: "error", error: "Không thể tải phản hồi AI." })); }, POLL_INTERVAL_MS);
        }
      } catch (err) {
        if (!stopped) finish({ status: "error", error: err.response?.data?.message || "Không thể kết nối đến máy chủ AI. Bạn có thể thử lại." });
      }
    };
    poll().catch(() => finish({ status: "error", error: "Không thể tải phản hồi AI." }));
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearTimeout(deadlineTimer);
      controller.abort();
    };
  }, [sessionId, revision]);
  const handleRetry = () => setRevision(value => value + 1);
  if (!sessionId) return null;
  if (loading) {
    return <output  className={`flex items-center gap-2 rounded-2xl border border-data-divider p-4 text-sm ${className}`}>
      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
      Đang chuẩn bị giải thích đáp án…
    </output>;
  }
  if (error || feedback?.status === "TIMEOUT") {
    return <div className={`p-6 rounded-3xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 text-left ${className}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-sm text-amber-900 dark:text-amber-200">
                Chưa nhận được phản hồi AI
              </h4>
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                {error || feedback?.summary || "Yêu cầu phân tích đang xếp hàng trong hệ thống."}
              </p>
            </div>
          </div>
          <button onClick={handleRetry} className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-gray-800 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-700 hover:bg-amber-50 cursor-pointer transition-all shadow-2xs">
            <RotateCw className="w-3.5 h-3.5" />
            Thử lại
          </button>
        </div>
      </div>;
  }
  if (!feedback) return null;
  const mistakesList = normalizeMistakes(feedback.commonMistakes);
  return <section aria-label="Giải thích đáp án" className={`rounded-2xl border border-data-divider bg-study-surface p-4 text-left dark:bg-gray-800 sm:p-5 ${className}`}>
    <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">Giải thích đáp án</h3>
    {mistakesList.length > 0 ? <ul className="divide-y divide-data-divider">
      {mistakesList.map(mistake => <li key={mistake} className="space-y-1 py-3 text-sm leading-relaxed text-gray-700 first:pt-0 last:pb-0 dark:text-gray-200">
        {mistake.split(/\n+/).map((line, lineIndex) => <p key={line} className={lineIndex === 0 ? "font-semibold" : "wrap-break-word"}>{line}</p>)}
      </li>)}
    </ul> : <p className="text-sm text-gray-700 dark:text-gray-200">{feedback.summary}</p>}
  </section>;
}
