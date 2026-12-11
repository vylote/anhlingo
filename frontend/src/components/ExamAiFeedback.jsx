import { useState, useEffect } from "react";
import { Sparkles, Bot, Lightbulb, CheckCircle2, AlertTriangle, RotateCw, Loader2, BookOpen } from "lucide-react";
import api from "../api/api";
function normalizeMistakes(commonMistakes) {
  if (!commonMistakes) return [];
  if (Array.isArray(commonMistakes)) {
    return commonMistakes.map(m => typeof m === "string" ? m.trim() : JSON.stringify(m)).filter(Boolean);
  }
  if (typeof commonMistakes === "string") {
    const cleaned = commonMistakes.replace(/\bQ(\d+):/gi, "Câu $1:");
    const parts = cleaned.split(/(?:^|\s+)(?:\d+[.)]\s+)/).map(s => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts;
    return [cleaned.trim()];
  }
  return [];
}
const POLL_INTERVAL_MS = 2000;
const POLL_DEADLINE_MS = 30000;
const REQUEST_TIMEOUT_MS = 10000;
const MAX_REQUESTS = 16;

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
          timeout: Math.min(REQUEST_TIMEOUT_MS, Math.max(1, deadline - Date.now()))
        });
        if (stopped) return;
        const data = res.data?.result;
        if (data?.status === "ANALYZED" || data?.status === "PERFECT") {
          finish({ status: "ready", feedback: data });
        } else if (data?.status !== "PROCESSING") {
          finish({ status: "error", error: "Không thể tải phản hồi AI. Bạn có thể thử lại." });
        } else if (count >= MAX_REQUESTS || Date.now() >= deadline) {
          timeout();
        } else {
          timer = setTimeout(() => poll(count + 1), POLL_INTERVAL_MS);
        }
      } catch (err) {
        if (!stopped) finish({ status: "error", error: err.response?.data?.message || "Không thể kết nối đến máy chủ AI. Bạn có thể thử lại." });
      }
    };
    poll();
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
    return <div className={`p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-indigo-50/80 via-white to-purple-50/60 dark:from-indigo-950/20 dark:via-gray-800 dark:to-purple-950/20 border-2 border-indigo-200/80 dark:border-indigo-800/60 shadow-sm text-left ${className}`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base sm:text-lg text-gray-900 dark:text-white">
                  Trợ lý AI đang phân tích bài thi...
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                  Kafka Queue
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Đang tổng hợp các lỗi sai và xây dựng lộ trình cải thiện cá nhân hóa
              </p>
            </div>
          </div>
        </div>


        <div className="space-y-2.5 pt-2">
          <div className="h-4 bg-indigo-100/70 dark:bg-gray-700/60 rounded-full w-5/6 animate-pulse" />
          <div className="h-4 bg-indigo-100/50 dark:bg-gray-700/40 rounded-full w-4/6 animate-pulse" />
          <div className="h-4 bg-indigo-100/30 dark:bg-gray-700/20 rounded-full w-3/6 animate-pulse" />
        </div>
      </div>;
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
  const isPerfect = feedback.status === "PERFECT";
  const recommendations = Array.isArray(feedback.recommendations) ? feedback.recommendations.filter(item => typeof item === "string") : [];
  const mistakesList = normalizeMistakes(feedback.commonMistakes);
  return <div className={`relative overflow-hidden rounded-3xl p-6 sm:p-7 bg-white dark:bg-gray-800 border-2 border-indigo-200/90 dark:border-indigo-800/80 shadow-md text-left transition-all ${className}`}>

      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-indigo-400/10 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />


      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-gray-100 dark:border-gray-700/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 to-violet-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-gray-900 dark:text-white">
                Đánh Giá & Lời Khuyên Từ AI
              </h3>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Phân tích tự động từ kết quả bài làm qua sự kiện ngầm Kafka
            </p>
          </div>
        </div>


        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <Bot className="w-3.5 h-3.5" />
          <span>{feedback.provider || "Groq AI"}</span>
        </div>
      </div>


      <div className="relative z-10 mb-4 p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40">
        <p className="text-sm font-medium text-gray-800 dark:text-gray-200 leading-relaxed">
          {feedback.summary}
        </p>
      </div>


      {mistakesList.length > 0 && <div className="relative z-10 mb-4 p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/50">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Lightbulb className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Lỗi sai thường gặp & Bẫy ngữ pháp
            </h4>
          </div>

          <div className="space-y-2.5">
            {mistakesList.map((mistake, idx) => <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-amber-200/60 dark:border-amber-900/40 text-xs sm:text-sm text-gray-700 dark:text-gray-300 shadow-2xs">
                <span className="w-5 h-5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <p className="flex-1 font-medium leading-relaxed">
                  {mistake}
                </p>
              </div>)}
          </div>
        </div>}


      {recommendations.length > 0 && <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2.5">
            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              {isPerfect ? "Gợi ý nâng cao" : "Lộ trình ôn tập gợi ý"}
            </h4>
          </div>

          <div className="space-y-2">
            {recommendations.map((rec, idx) => <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-700/40 border border-data-divider text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 font-medium leading-relaxed">
                  {rec}
                </div>
              </div>)}
          </div>
        </div>}
    </div>;
}
