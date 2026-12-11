import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Moon, RefreshCw, Sun } from "lucide-react";
import api from "../api/api";
import SiteFooter from "./SiteFooter";
import { fetchStreakStatus, fetchStreakWeek } from "../store/slice/streakSlice";
import { useTheme } from "../context/ThemeContext";

const LEADERBOARD_LIMIT = 10;
const numberFormat = new Intl.NumberFormat("vi-VN");
const formatNumber = value => typeof value === "number" && Number.isFinite(value) ? numberFormat.format(value) : "—";
const panelClass = "mb-4 rounded-2xl border border-data-divider bg-study-surface p-4 text-left dark:bg-gray-800";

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
      <h2 className="font-semibold">Tiến độ học tập</h2>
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
      <h3 id="sidebar-streak" className="mb-2 font-semibold">Chuỗi ngày học</h3>
      <p className="flex items-center gap-2">
        <img src="/assets/icons/streak-fire.svg" alt="" className="h-5 w-5" />
        <span>{streakStatus === "error" ? "Không thể tải chuỗi ngày học." : streakStatus === "ready" && loaded ? `${formatNumber(currentStreak)} ngày` : "Đang tải chuỗi ngày học…"}</span>
      </p>
      {streakStatus === "ready" && loaded && <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">{completedToday ? "Đã ghi nhận học hôm nay" : "Chưa ghi nhận học hôm nay"}</p>}
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer py-1 font-medium">Lịch học 7 ngày</summary>
        <ul className="mt-2 divide-y divide-data-divider">
          {weekStatus === "ready" && week.map(day => <li key={day.date} className="flex justify-between gap-2 py-1.5"><span>{day.date}</span><span>{day.completed ? "Đã học" : "Chưa học"}</span></li>)}
          {weekStatus === "loading" && <li role="status" className="py-1.5">Đang tải lịch học…</li>}
          {weekStatus === "error" && <li role="alert" className="py-1.5">Không thể tải lịch học. Hãy bấm làm mới.</li>}
          {weekStatus === "ready" && !week.length && <li className="py-1.5">Chưa có dữ liệu lịch học.</li>}
        </ul>
      </details>
    </section>

    <section aria-labelledby="sidebar-exp" aria-busy={stats.status === "loading"} className={panelClass}>
      <h3 id="sidebar-exp" className="mb-3 font-semibold">Điểm kinh nghiệm</h3>
      {stats.status === "loading" ? <p role="status" className="text-sm">Đang tải điểm kinh nghiệm…</p> : stats.status === "error" ? <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">Không thể tải điểm kinh nghiệm. Hãy bấm làm mới.</p> : !data ? <p className="text-sm">Chưa có dữ liệu điểm kinh nghiệm.</p> : <>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-gray-600 dark:text-gray-300">Tổng EXP</dt><dd className="mt-1 font-semibold">{formatNumber(data.totalExp)}</dd></div>
          <div><dt className="text-gray-600 dark:text-gray-300">EXP tuần</dt><dd className="mt-1 font-semibold">{formatNumber(data.weeklyExp)}</dd></div>
          <div><dt className="text-gray-600 dark:text-gray-300">Cấp độ</dt><dd className="mt-1 font-semibold">{formatNumber(data.level)}</dd></div>
          <div><dt className="text-gray-600 dark:text-gray-300">Hạng tuần</dt><dd className="mt-1 font-semibold">{typeof data.rank === "number" ? formatNumber(data.rank) : "Chưa xếp hạng"}</dd></div>
        </dl>
        {levelProgress !== null && <div className="mt-4">
          <p className="mb-1 text-xs text-gray-600 dark:text-gray-300">Còn {formatNumber(data.expNeededForNextLevel)} EXP để lên cấp</p>
          <div role="progressbar" aria-label="Tiến độ cấp độ" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(levelProgress)} className="h-2 overflow-hidden rounded-full bg-study-muted dark:bg-gray-700"><div className="h-full bg-sky-600" style={{ width: `${levelProgress}%` }} /></div>
        </div>}
      </>}
    </section>

    <section aria-labelledby="sidebar-leaderboard" aria-busy={leaders.status === "loading"} className={panelClass}>
      <h3 id="sidebar-leaderboard" className="mb-3 font-semibold">Bảng xếp hạng tuần</h3>
      {leaders.status === "loading" ? <p role="status" className="text-sm">Đang tải bảng xếp hạng…</p> : leaders.status === "error" ? <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">Không thể tải bảng xếp hạng. Hãy bấm làm mới.</p> : leaders.data.length === 0 ? <p className="text-sm text-gray-600 dark:text-gray-300">Chưa có người học trong bảng xếp hạng tuần.</p> : <ol className="divide-y divide-data-divider">
        {leaders.data.map(entry => <li key={entry.userId} className="flex min-w-0 items-center gap-2 py-2 text-sm">
          <span aria-label={`Hạng ${entry.rank}`} className="w-5 shrink-0 tabular-nums">{formatNumber(entry.rank)}</span>
          <span className="min-w-0 flex-1 break-words">{entry.username || "Người học"}{Number(entry.userId) === Number(user.id) ? " (Bạn)" : ""}</span>
          <span className="shrink-0 tabular-nums">{formatNumber(entry.exp)} EXP</span>
        </li>)}
      </ol>}
    </section>
    <SiteFooter className="mt-auto pt-4" />
  </aside>;
}
