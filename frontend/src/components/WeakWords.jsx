import { ChevronDown, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import api from "../api/api";
const WORD_LIMIT = 5;
const numberFormat = new Intl.NumberFormat("vi-VN");
export default function WeakWords() {
  const userId = useSelector(state => state.auth.user?.id);
  return userId ? <PersonalWeakWords key={userId} userId={userId} /> : null;
}
function PersonalWeakWords({
  userId
}) {
  const [revision, setRevision] = useState(0);
  const [response, setResponse] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/words/analytics/weak-words", {
      params: {
        limit: WORD_LIMIT
      },
      signal: controller.signal
    }).then(({
      data
    }) => {
      if (!controller.signal.aborted) setResponse({
        revision,
        words: Array.isArray(data.result?.userWeakWords) ? data.result.userWeakWords : []
      });
    }).catch(() => {
      if (!controller.signal.aborted) setResponse({
        revision,
        error: true
      });
    });
    return () => controller.abort();
  }, [userId, revision]);
  useEffect(() => {
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  const current = response?.revision === revision ? response : null;
  function _resolveValue() {
    if (!current) {
      return <output className="text-sm">Đang tải từ hay sai…</output>;
    }
    if (current.error) {
      return <div><p role="alert" className="text-sm text-rose-700 dark:text-rose-300">Không thể tải thống kê từ hay sai.</p><button type="button" onClick={() => setRevision(value => value + 1)} className="mt-2 rounded-lg border border-data-divider px-3 py-2 text-sm">Thử lại</button></div>;
    }
    if (current.words.length === 0) {
      return <p className="text-sm text-gray-600 dark:text-gray-300">Chưa ghi nhận từ hay trả lời sai cho tài khoản này.</p>;
    }
    return <ol className="divide-y divide-data-divider">
      {current.words.map(item => <li key={item.wordId} className="flex min-w-0 items-baseline justify-between gap-3 py-3 text-sm">
        <span className="min-w-0 break-words font-semibold">{item.word}</span>
        <span className="shrink-0 text-gray-600 dark:text-gray-300">{Number.isFinite(item.failCount) ? numberFormat.format(item.failCount) : "—"} lần sai</span>
      </li>)}
    </ol>;
  }
  return <details aria-labelledby="weak-words-heading" className="mb-6 rounded-3xl border-2 border-study-border bg-study-surface px-5 text-left dark:border-gray-700 dark:bg-gray-800 sm:px-6">
    <summary className="group flex list-none items-center justify-between gap-2 py-4 font-semibold">
      <span id="weak-words-heading">Từ bạn hay trả lời sai</span>
      <ChevronDown size={16} aria-hidden="true" className="group-open:rotate-180" />
    </summary>
    <div aria-busy={!current} className="pb-4">
      <div className="mb-2 flex justify-end">
      <button type="button" disabled={!current} onClick={() => setRevision(value => value + 1)} className="rounded-lg border border-data-divider px-3 py-2 text-xs font-semibold disabled:opacity-50" aria-label="Làm mới thống kê từ hay sai" title="Làm mới thống kê từ hay sai"><RefreshCw size={16} aria-hidden="true" /></button>
    </div>
    <p className="mb-3 text-xs text-gray-600 dark:text-gray-300">Số lần sai đã được hệ thống ghi nhận, không chỉ riêng hôm nay. Dữ liệu có thể cập nhật chậm sau khi ôn tập.</p>
    {_resolveValue()}
    </div>
  </details>;
}
