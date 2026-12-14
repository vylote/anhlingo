import { useEffect, useId, useState } from "react";
import { useSelector } from "react-redux";
import { Trophy } from "lucide-react";
import api from "../api/api";
const LEADERBOARD_LIMIT = 10;
const numberFormat = new Intl.NumberFormat("vi-VN");
const formatNumber = value => typeof value === "number" && Number.isFinite(value) ? numberFormat.format(value) : "—";
export default function WeeklyLeaderboard({
  refreshKey = 0,
  scrollable = false
}) {
  const user = useSelector(state => state.auth.user);
  return user ? <Leaderboard key={user.id} user={user} refreshKey={refreshKey} scrollable={scrollable} /> : null;
}
function Leaderboard({
  user,
  refreshKey,
  scrollable
}) {
  const leaderboardId = useId();
  const [revision, setRevision] = useState(0);
  const [response, setResponse] = useState(null);
  const requestKey = `${refreshKey}:${revision}`;
  const leaders = response?.requestKey === requestKey ? response : {
    status: "loading",
    data: []
  };
  useEffect(() => {
    const controller = new AbortController();
    api.get("/gamification/leaderboard", {
      signal: controller.signal,
      params: {
        limit: LEADERBOARD_LIMIT
      }
    }).then(({
      data
    }) => {
      if (!controller.signal.aborted) setResponse({
        requestKey,
        status: "ready",
        data: Array.isArray(data.result) ? data.result : []
      });
    }).catch(() => {
      if (!controller.signal.aborted) setResponse({
        requestKey,
        status: "error",
        data: []
      });
    });
    return () => controller.abort();
  }, [requestKey, user.id]);
  useEffect(() => {
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  function _resolveValue() {
    if (leaders.status === "loading") {
      return <output className="text-sm">Đang tải bảng xếp hạng…</output>;
    }
    if (leaders.status === "error") {
      return <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">Không thể tải bảng xếp hạng. Hãy thử lại.</p>;
    }
    if (leaders.data.length === 0) {
      return <p className="text-sm text-gray-600 dark:text-gray-300">Chưa có người học trong bảng xếp hạng tuần.</p>;
    }
    return <ol className="space-y-2">
        {leaders.data.map(entry => {
        const own = Number(entry.userId) === Number(user.id);
        return <li key={entry.userId} className={`flex min-w-0 items-center gap-2 rounded-xl border px-2 py-2.5 text-sm ${own ? "border-emerald-600/35 bg-emerald-500/10" : "border-data-divider"}`}>
            <span aria-label={`Hạng ${entry.rank}`} className={`w-4 shrink-0 text-center font-semibold tabular-nums ${entry.rank === 1 ? "text-amber-700 dark:text-amber-400" : "text-gray-600 dark:text-gray-400"}`}>{formatNumber(entry.rank)}</span>
            <span aria-hidden="true" className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${own ? "bg-emerald-600 text-white" : "bg-study-muted text-gray-700 dark:bg-gray-700 dark:text-gray-200"}`}>{(entry.username || "?").charAt(0).toUpperCase()}</span>
            <div className="min-w-0 flex-1">
              <p title={entry.username || "Người học"} className="truncate text-xs font-semibold">{entry.username || "Người học"}</p>
              {own && <p className="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-400">Bạn</p>}
            </div>
            <span aria-label={`${formatNumber(entry.exp)} điểm`} className="shrink-0 text-xs font-semibold tabular-nums">{formatNumber(entry.exp)}</span>
          </li>;
      })}
      </ol>;
  }
  return <section aria-labelledby={leaderboardId} aria-busy={leaders.status === "loading"} className={`rounded-3xl border-2 border-study-border bg-study-surface text-left dark:border-gray-700 dark:bg-[#18232c] ${scrollable ? "flex min-h-0 flex-1 flex-col p-3" : "mb-5 p-4"}`}>
      <div className={`flex shrink-0 items-center justify-between gap-2 ${scrollable ? "mb-2" : "mb-4"}`}><h3 id={leaderboardId} className="flex items-center gap-2 text-sm font-semibold"><Trophy aria-hidden="true" className="h-4 w-4 text-amber-600 dark:text-amber-400" />Xếp hạng tuần</h3><span className="text-xs text-gray-500 dark:text-gray-400">Điểm</span></div>
      {scrollable && leaders.status === "ready" && leaders.data.length ? (
        <div role="region" aria-labelledby={leaderboardId} tabIndex={0} className="min-h-0 overflow-y-auto overscroll-contain pe-1">
          {_resolveValue()}
        </div>
      ) : _resolveValue()}

      {leaders.status === "error" && <button type="button" onClick={() => setRevision(value => value + 1)} className="mt-3 rounded-lg border border-data-divider px-3 py-2 text-sm">Thử lại</button>}
    </section>;
}
