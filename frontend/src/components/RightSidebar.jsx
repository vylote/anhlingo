import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Check, Moon, RefreshCw, Sun } from "lucide-react";
import ExperiencePanel from "./ExperiencePanel";
import WeeklyLeaderboard from "./WeeklyLeaderboard";
import SiteFooter from "./SiteFooter";
import { fetchStreakStatus, fetchStreakWeek } from "../store/slice/streakSlice";
import { useTheme } from "../context/ThemeContext";
const numberFormat = new Intl.NumberFormat("vi-VN");
const formatNumber = value => typeof value === "number" && Number.isFinite(value) ? numberFormat.format(value) : "—";
const panelClass = "mb-3 shrink-0 rounded-3xl border-2 border-study-border bg-study-surface p-3 text-left dark:border-gray-700 dark:bg-[#18232c]";
const weekdays = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const weekdayLabel = value => weekdays[new Date(`${value}T12:00:00`).getDay()] || "—";
export default function RightSidebar() {
  const user = useSelector(state => state.auth.user);
  return user ? <LearningSidebar key={user.id} user={user} /> : null;
}
function LearningSidebar({
  user
}) {
  const dispatch = useDispatch();
  const {
    isDark,
    toggleTheme
  } = useTheme();
  const {
    currentStreak,
    completedToday,
    week,
    loaded
  } = useSelector(state => state.streak);
  const [revision, setRevision] = useState(0);
  const [streakResponse, setStreakResponse] = useState(null);
  const [weekResponse, setWeekResponse] = useState(null);
  useEffect(() => {
    let active = true;
    const statusRequest = dispatch(fetchStreakStatus());
    const weekRequest = dispatch(fetchStreakWeek());
    statusRequest.unwrap().then(() => {
      if (active) setStreakResponse({
        revision,
        status: "ready"
      });
    }).catch(() => {
      if (active) setStreakResponse({
        revision,
        status: "error"
      });
    });
    weekRequest.unwrap().then(() => {
      if (active) setWeekResponse({
        revision,
        status: "ready"
      });
    }).catch(() => {
      if (active) setWeekResponse({
        revision,
        status: "error"
      });
    });
    return () => {
      active = false;
      statusRequest.abort();
      weekRequest.abort();
    };
  }, [dispatch, user.id, revision]);
  useEffect(() => {
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  const streakStatus = streakResponse?.revision === revision ? streakResponse.status : "loading";
  const weekStatus = weekResponse?.revision === revision ? weekResponse.status : "loading";
  const loading = streakStatus === "loading" || weekStatus === "loading";
  function _resolveValue() {
    if (streakStatus === "error") {
      return <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">Không thể tải chuỗi ngày học.</p>;
    }
    if (streakStatus === "ready" && loaded) {
      function _resolveValue2() {
        if (completedToday) {
          return "Đã học hôm nay";
        }
        if (currentStreak > 0) {
          return "Học hôm nay để giữ chuỗi";
        }
        return "Bắt đầu chuỗi học hôm nay";
      }
      return <div className="flex items-center gap-3">
          <img src="/assets/icons/streak-fire.svg" alt="" className="h-12 w-12 shrink-0" />
          <div>
            <p className="flex items-baseline gap-2"><span className="text-4xl font-extrabold tabular-nums text-orange-600 dark:text-orange-400">{formatNumber(currentStreak)}</span><span className="text-sm font-medium text-gray-700 dark:text-gray-300">ngày</span></p>
            <p className={`mt-1 text-xs ${completedToday ? "text-emerald-700 dark:text-emerald-400" : "text-gray-600 dark:text-gray-400"}`}>{_resolveValue2()}</p>
          </div>
        </div>;
    }
    return <output className="text-sm">Đang tải chuỗi ngày học…</output>;
  }
  return <aside aria-label="Tiến độ học tập và bảng xếp hạng" className="hidden h-dvh w-[280px] shrink-0 flex-col overflow-clip border-l-2 border-study-border bg-study-sidebar p-4 text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 xl:flex 2xl:w-[300px]">
    <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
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
      <h3 id="sidebar-streak" className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-200">Chuỗi ngày học</h3>
      {_resolveValue()}
      <div className="mt-3 border-t border-data-divider pt-2">
        <p className="mb-2 text-xs font-medium text-gray-600 dark:text-gray-400">7 ngày gần đây</p>
        {weekStatus === "ready" && week.length > 0 && <ul aria-label="Lịch học 7 ngày" className="grid grid-cols-7 gap-1">
          {week.map(day => <li key={day.date} title={`${day.date}: ${day.completed ? "Đã học" : "Chưa học"}`} aria-label={`${day.date}: ${day.completed ? "Đã học" : "Chưa học"}`} className="flex flex-col items-center gap-2">
            <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">{weekdayLabel(day.date)}</span>
            <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${day.completed ? "border-orange-500 bg-orange-500 text-white" : "border-study-border bg-study-muted dark:border-gray-600 dark:bg-gray-800"}`}>{day.completed && <Check aria-hidden="true" className="h-3.5 w-3.5" />}</span>
          </li>)}
        </ul>}
        {weekStatus === "loading" && <output className="text-xs text-gray-500 dark:text-gray-400">Đang tải lịch học…</output>}
        {weekStatus === "error" && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">Không thể tải lịch học. Hãy bấm làm mới.</p>}
        {weekStatus === "ready" && !week.length && <p className="text-xs text-gray-500 dark:text-gray-400">Chưa có dữ liệu lịch học.</p>}
      </div>
    </section>

    <ExperiencePanel refreshKey={revision} compact />

    <WeeklyLeaderboard refreshKey={revision} scrollable />
    <SiteFooter className="mt-3 [@media(max-height:799px)]:hidden" />
  </aside>;
}
