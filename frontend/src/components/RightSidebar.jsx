import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Check, Moon, RefreshCw, Sun, Trophy } from "lucide-react";
import api from "../api/api";
import SiteFooter from "./SiteFooter";
import { fetchStreakStatus, fetchStreakWeek } from "../store/slice/streakSlice";
import { useTheme } from "../context/ThemeContext";

const LEADERBOARD_LIMIT = 10;
const numberFormat = new Intl.NumberFormat("vi-VN");
const formatNumber = value => typeof value === "number" && Number.isFinite(value) ? numberFormat.format(value) : "—";
const panelClass = "mb-5 rounded-3xl border-2 border-study-border bg-study-surface p-4 text-left dark:border-gray-700 dark:bg-[#18232c]";
const weekdays = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const weekdayLabel = value => weekdays[new Date(`${value}T12:00:00`).getDay()] || "—";

export default function RightSidebar() {
  const user = useSelector(state => state.auth.user);
  return user ? <LearningSidebar key={user.id} user={user} /> : null;
}

function LearningSidebar({ user }) {
  const dispatch = useDispatch();
  const { isDark, toggleTheme } = useTheme();
  const { currentStreak, completedToday, week, loaded } = useSelector(state => state.streak);
  const [revision, setRevision] = useState(0);
  const [streakResponse, setStreakStatus] = useState(null);
  const [weekResponse, setWeekStatus] = useState(null);
  const [statsResponse, setStats] = useState({ status: "loading", data: null });
  const [leadersResponse, setLeaders] = useState({ status: "loading", data: [] });

  useEffect(() => {
    let active = true;
    const statusRequest = dispatch(fetchStreakStatus());
    const weekRequest = dispatch(fetchStreakWeek());
    statusRequest.unwrap().then(() => { if (active) setStreakStatus({ revision, status: "ready" }); }).catch(() => { if (active) setStreakStatus({ revision, status: "error" }); });
    weekRequest.unwrap().then(() => { if (active) setWeekStatus({ revision, status: "ready" }); }).catch(() => { if (active) setWeekStatus({ revision, status: "error" }); });
    return () => { active = false; statusRequest.abort(); weekRequest.abort(); };
  }, [dispatch, user.id, revision]);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    api.get("/gamification/my-stats", options).then(({ data }) => {
      if (!controller.signal.aborted) setStats({ revision, status: "ready", data: data.result });
    }).catch(() => {
      if (!controller.signal.aborted) setStats({ revision, status: "error", data: null });
    });
    api.get("/gamification/leaderboard", { ...options, params: { limit: LEADERBOARD_LIMIT } }).then(({ data }) => {
      if (!controller.signal.aborted) setLeaders({ revision, status: "ready", data: Array.isArray(data.result) ? data.result : [] });
    }).catch(() => {
      if (!controller.signal.aborted) setLeaders({ revision, status: "error", data: [] });
    });
    return () => controller.abort();
  }, [user.id, revision]);

  useEffect(() => {
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  const streakStatus = streakResponse?.revision === revision ? streakResponse.status : "loading";
  const weekStatus = weekResponse?.revision === revision ? weekResponse.status : "loading";
  const stats = statsResponse.revision === revision ? statsResponse : { status: "loading", data: null };
  const leaders = leadersResponse.revision === revision ? leadersResponse : { status: "loading", data: [] };

  const loading = stats.status === "loading" || leaders.status === "loading";
  const data = stats.data;
  const levelTotal = Number(data?.expInCurrentLevel) + Number(data?.expNeededForNextLevel);
  const levelProgress = levelTotal > 0 ? Math.min(100, Math.max(0, Number(data?.expInCurrentLevel) / levelTotal * 100)) : null;

  return <aside aria-label="Tiến độ học tập và bảng xếp hạng" className="hidden h-dvh w-[280px] shrink-0 flex-col overflow-y-auto border-l-2 border-study-border bg-study-sidebar p-4 text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 xl:flex 2xl:w-[300px]">
    <div className="mb-4 flex items-center justify-between gap-2">
      <h2 className="text-sm font-semibold">Tiến độ của bạn</h2>
      <div className="flex gap-2">
        <button type="button" aria-label="Làm mới tiến độ và bảng xếp hạng" disabled={loading} onClick={() => setRevision(value => value + 1)} className="rounded-lg border border-data-divider p-2 disabled:opacity-50">
          <RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>
        <button type="button" aria-label={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"} onClick={toggleTheme} className="rounded-lg border border-data-divider p-2">
          {isDark ? <Sun aria-hidden="true" className="h-4 w-4 text-amber-400" /> : <Moon aria-hidden="true" className="h-4 w-4 text-indigo-600" />}
        </button>
      </div>
    </div>

    <section aria-labelledby="sidebar-streak" className={panelClass}>
      <h3 id="sidebar-streak" className="mb-4 text-sm font-semibold text-gray-700 dark:text-gray-200">Chuỗi ngày học</h3>
      {streakStatus === "error" ? <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">Không thể tải chuỗi ngày học.</p> : streakStatus === "ready" && loaded ? <>
        <div className="flex items-center gap-3">
          <img src="/assets/icons/streak-fire.svg" alt="" className="h-12 w-12 shrink-0" />
          <div>
            <p className="flex items-baseline gap-2"><span className="text-4xl font-extrabold tabular-nums text-orange-600 dark:text-orange-400">{formatNumber(currentStreak)}</span><span className="text-sm font-medium text-gray-700 dark:text-gray-300">ngày</span></p>
            <p className={`mt-1 text-xs ${completedToday ? "text-emerald-700 dark:text-emerald-400" : "text-gray-600 dark:text-gray-400"}`}>{completedToday ? "Đã học hôm nay" : currentStreak > 0 ? "Học hôm nay để giữ chuỗi" : "Bắt đầu chuỗi học hôm nay"}</p>
          </div>
        </div>
      </> : <p role="status" className="text-sm">Đang tải chuỗi ngày học…</p>}
      <div className="mt-5 border-t border-data-divider pt-3">
        <p className="mb-3 text-xs font-medium text-gray-600 dark:text-gray-400">7 ngày gần đây</p>
        {weekStatus === "ready" && week.length > 0 && <ul aria-label="Lịch học 7 ngày" className="grid grid-cols-7 gap-1">
          {week.map(day => <li key={day.date} title={`${day.date}: ${day.completed ? "Đã học" : "Chưa học"}`} aria-label={`${day.date}: ${day.completed ? "Đã học" : "Chưa học"}`} className="flex flex-col items-center gap-2">
            <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">{weekdayLabel(day.date)}</span>
            <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${day.completed ? "border-orange-500 bg-orange-500 text-white" : "border-study-border bg-study-muted dark:border-gray-600 dark:bg-gray-800"}`}>{day.completed && <Check aria-hidden="true" className="h-3.5 w-3.5" />}</span>
          </li>)}
        </ul>}
        {weekStatus === "loading" && <p role="status" className="text-xs text-gray-500 dark:text-gray-400">Đang tải lịch học…</p>}
        {weekStatus === "error" && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">Không thể tải lịch học. Hãy bấm làm mới.</p>}
        {weekStatus === "ready" && !week.length && <p className="text-xs text-gray-500 dark:text-gray-400">Chưa có dữ liệu lịch học.</p>}
      </div>
    </section>

    <section aria-labelledby="sidebar-exp" aria-busy={stats.status === "loading"} className={panelClass}>
      <h3 id="sidebar-exp" className="mb-4 text-sm font-semibold text-gray-700 dark:text-gray-200">Điểm kinh nghiệm</h3>
      {stats.status === "loading" ? <p role="status" className="text-sm">Đang tải điểm kinh nghiệm…</p> : stats.status === "error" ? <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">Không thể tải điểm kinh nghiệm. Hãy bấm làm mới.</p> : !data ? <p className="text-sm">Chưa có dữ liệu điểm kinh nghiệm.</p> : <>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
          <div><dt className="text-xs text-gray-600 dark:text-gray-400">Tổng điểm</dt><dd className="mt-1 text-2xl font-extrabold tabular-nums text-sky-700 dark:text-sky-400">{formatNumber(data.totalExp)}</dd></div>
          <div><dt className="text-xs text-gray-600 dark:text-gray-400">Tuần này</dt><dd className="mt-1 text-2xl font-extrabold tabular-nums text-gray-900 dark:text-gray-100">{formatNumber(data.weeklyExp)}</dd></div>
          <div><dt className="text-xs text-gray-600 dark:text-gray-400">Cấp độ</dt><dd className="mt-1 text-xl font-bold tabular-nums text-gray-900 dark:text-gray-100">{formatNumber(data.level)}</dd></div>
          <div><dt className="text-xs text-gray-600 dark:text-gray-400">Hạng tuần</dt><dd className="mt-1 text-xl font-bold tabular-nums text-gray-900 dark:text-gray-100">{typeof data.rank === "number" ? formatNumber(data.rank) : "Chưa xếp hạng"}</dd></div>
        </dl>
        {levelProgress !== null && <div className="mt-4 border-t border-data-divider pt-3">
          <p className="mb-2 text-xs text-gray-600 dark:text-gray-300">Còn {formatNumber(data.expNeededForNextLevel)} điểm để lên cấp</p>
          <div role="progressbar" aria-label="Tiến độ cấp độ" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(levelProgress)} className="h-2.5 overflow-hidden rounded-full bg-study-muted dark:bg-gray-700"><div className="h-full rounded-full bg-auth-brand" style={{ width: `${levelProgress}%` }} /></div>
        </div>}
      </>}
    </section>

    <section aria-labelledby="sidebar-leaderboard" aria-busy={leaders.status === "loading"} className={panelClass}>
      <div className="mb-4 flex items-center justify-between gap-2"><h3 id="sidebar-leaderboard" className="flex items-center gap-2 text-sm font-semibold"><Trophy aria-hidden="true" className="h-4 w-4 text-amber-600 dark:text-amber-400" />Xếp hạng tuần</h3><span className="text-xs text-gray-500 dark:text-gray-400">Điểm</span></div>
      {leaders.status === "loading" ? <p role="status" className="text-sm">Đang tải bảng xếp hạng…</p> : leaders.status === "error" ? <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">Không thể tải bảng xếp hạng. Hãy bấm làm mới.</p> : leaders.data.length === 0 ? <p className="text-sm text-gray-600 dark:text-gray-300">Chưa có người học trong bảng xếp hạng tuần.</p> : <ol className="space-y-2">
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
      </ol>}

    </section>
    <SiteFooter className="mt-auto pt-4" />
  </aside>;
}
