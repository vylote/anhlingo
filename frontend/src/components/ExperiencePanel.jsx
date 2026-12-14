import { useEffect, useId, useState } from "react";
import { useSelector } from "react-redux";
import api from "../api/api";
const numberFormat = new Intl.NumberFormat("vi-VN");
const formatNumber = value => typeof value === "number" && Number.isFinite(value) ? numberFormat.format(value) : "—";
export default function ExperiencePanel({
  refreshKey = 0,
  embedded = false,
  compact = false
}) {
  const user = useSelector(state => state.auth.user);
  return user ? <Experience key={user.id} userId={user.id} refreshKey={refreshKey} embedded={embedded} compact={compact} /> : null;
}
function Experience({
  userId,
  refreshKey,
  embedded,
  compact
}) {
  const headingId = useId();
  const [revision, setRevision] = useState(0);
  const [response, setResponse] = useState(null);
  const requestKey = `${refreshKey}:${revision}`;
  const stats = response?.requestKey === requestKey ? response : {
    status: "loading",
    data: null
  };
  const data = stats.data;
  const levelTotal = Number(data?.expInCurrentLevel) + Number(data?.expNeededForNextLevel);
  const levelProgress = levelTotal > 0 ? Math.min(100, Math.max(0, Number(data?.expInCurrentLevel) / levelTotal * 100)) : null;
  useEffect(() => {
    const controller = new AbortController();
    api.get("/gamification/my-stats", {
      signal: controller.signal
    }).then(({
      data
    }) => {
      if (!controller.signal.aborted) setResponse({
        requestKey,
        status: "ready",
        data: data.result
      });
    }).catch(() => {
      if (!controller.signal.aborted) setResponse({
        requestKey,
        status: "error",
        data: null
      });
    });
    return () => controller.abort();
  }, [requestKey, userId]);
  useEffect(() => {
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  function _resolveValue() {
    if (stats.status === "loading") {
      return <output className="text-sm">Đang tải điểm kinh nghiệm…</output>;
    }
    if (stats.status === "error") {
      return <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">Không thể tải điểm kinh nghiệm. Hãy thử lại.</p>;
    }
    if (!data) {
      return <p className="text-sm">Chưa có dữ liệu điểm kinh nghiệm.</p>;
    }
    return <>
        <dl className={`grid grid-cols-2 gap-x-3 ${compact ? "gap-y-1.5" : "gap-y-3"}`}>
          <div><dt className="text-xs text-gray-600 dark:text-gray-400">Tổng điểm</dt><dd className="mt-1 text-2xl font-extrabold tabular-nums text-sky-700 dark:text-sky-400">{formatNumber(data.totalExp)}</dd></div>
          <div><dt className="text-xs text-gray-600 dark:text-gray-400">Tuần này</dt><dd className="mt-1 text-2xl font-extrabold tabular-nums text-gray-900 dark:text-gray-100">{formatNumber(data.weeklyExp)}</dd></div>
          <div><dt className="text-xs text-gray-600 dark:text-gray-400">Cấp độ</dt><dd className="mt-1 text-xl font-bold tabular-nums text-gray-900 dark:text-gray-100">{formatNumber(data.level)}</dd></div>
          <div><dt className="text-xs text-gray-600 dark:text-gray-400">Hạng tuần</dt><dd className="mt-1 text-xl font-bold tabular-nums text-gray-900 dark:text-gray-100">{typeof data.rank === "number" ? formatNumber(data.rank) : "Chưa xếp hạng"}</dd></div>
        </dl>
        {levelProgress !== null && <div className={`border-t border-data-divider ${compact ? "mt-2 pt-2" : "mt-4 pt-3"}`}>
          <p className="mb-2 text-xs text-gray-600 dark:text-gray-300">Còn {formatNumber(data.expNeededForNextLevel)} điểm để lên cấp</p>
          <div role="progressbar" aria-label="Tiến độ cấp độ" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(levelProgress)} className="h-2.5 overflow-hidden rounded-full bg-study-muted dark:bg-gray-700"><div className="h-full rounded-full bg-auth-brand" style={{
            width: `${levelProgress}%`
          }} /></div>
        </div>}
      </>;
  }
  return <section aria-labelledby={headingId} aria-busy={stats.status === "loading"} className={embedded ? "min-w-0 text-left" : `shrink-0 rounded-3xl border-2 border-study-border bg-study-surface text-left dark:border-gray-700 dark:bg-[#18232c] ${compact ? "mb-3 p-3" : "mb-5 p-4"}`}>
      <h3 id={headingId} className={embedded ? "sr-only" : `text-sm font-semibold text-gray-700 dark:text-gray-200 ${compact ? "mb-2" : "mb-4"}`}>Điểm kinh nghiệm</h3>
      {_resolveValue()}
      {stats.status === "error" && <button type="button" onClick={() => setRevision(value => value + 1)} className="mt-3 rounded-lg border border-data-divider px-3 py-2 text-sm">Thử lại</button>}
    </section>;
}
