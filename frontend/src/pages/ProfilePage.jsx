import ModalDialog from "../components/ModalDialog";
import { useTheme } from "../context/ThemeContext";
import ExperiencePanel from "../components/ExperiencePanel";
import WeeklyLeaderboard from "../components/WeeklyLeaderboard";
import WeakWords from "../components/WeakWords";
import { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { Award, Clock, ChevronDown, ChevronRight, Check, CheckCircle2, Settings, Moon, Sun, Pencil } from "lucide-react";
import api from "../api/api";
import { fetchStreakStatus, fetchStreakWeek } from "../store/slice/streakSlice";
import { getLocalDateString } from "../utils/timezone";
import MainLayout from "../layouts/MainLayout";
const TIER_META = {
  BEGINNER: {
    label: "Cơ bản",
    color: "#58cc02"
  },
  INTERMEDIATE: {
    label: "Trung cấp",
    color: "#1cb0f6"
  },
  ADVANCED: {
    label: "Nâng cao",
    color: "#ce82ff"
  }
};
const WEEKDAY_LABELS_VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
function formatWeekdayLabel(dateStr) {
  const date = new Date(dateStr + "T00:00:00");
  return WEEKDAY_LABELS_VI[date.getDay()];
}
const profileBannerUrl = import.meta.env.VITE_PROFILE_BANNER_URL;

const defaultBannerCrop = { x: 50, y: 50, zoom: 100 };
const bannerControls = [
  { key: "x", label: "Vị trí ngang", min: 0, max: 100 },
  { key: "y", label: "Vị trí dọc", min: 0, max: 100 },
  { key: "zoom", label: "Thu phóng (%)", min: 100, max: 300 },
];

const clampCrop = (value, min, max) => Math.min(max, Math.max(min, value));

function BannerCropPreview({ url, crop, onChange, aspect }) {
  const frame = useRef(null);
  const image = useRef(null);
  const drag = useRef(null);
  function begin(event, mode) {
    if (event.button !== 0) return;
    event.stopPropagation();
    const bounds = frame.current.getBoundingClientRect();
    drag.current = { mode, crop, x: event.clientX, y: event.clientY, bounds };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event) {
    if (!drag.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const { mode, crop: start, x, y, bounds } = drag.current;
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    if (mode === "zoom") {
      onChange({ ...start, zoom: clampCrop(start.zoom + (dx + dy) * 200 / bounds.width, 100, 300) });
      return;
    }
    const { naturalWidth, naturalHeight } = image.current;
    if (!naturalWidth || !naturalHeight) return;
    const scale = Math.max(bounds.width / naturalWidth, bounds.height / naturalHeight) * start.zoom / 100;
    const excessX = naturalWidth * scale - bounds.width;
    const excessY = naturalHeight * scale - bounds.height;
    onChange({
      ...start,
      x: excessX > 0 ? clampCrop(start.x - 100 * dx / excessX, 0, 100) : start.x,
      y: excessY > 0 ? clampCrop(start.y - 100 * dy / excessY, 0, 100) : start.y,
    });
  }

  return <div ref={frame} style={{ aspectRatio: aspect }} className="relative overflow-hidden rounded-xl bg-study-muted">
    <img ref={image} src={url} alt="" draggable={false} className="pointer-events-none size-full object-cover"
      style={{ objectPosition: `${crop.x}% ${crop.y}%`, transformOrigin: `${crop.x}% ${crop.y}%`, transform: `scale(${crop.zoom / 100})` }} />
    <button type="button" aria-label="Di chuyển ảnh bằng phím mũi tên"
      className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:-outline-offset-4"
      onPointerDown={event => begin(event, "pan")} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}
      onKeyDown={event => {
        const offsets = { ArrowLeft: [4, 0], ArrowRight: [-4, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] };
        const offset = offsets[event.key];
        if (!offset) return;
        event.preventDefault();
        onChange({ ...crop, x: clampCrop(crop.x + offset[0], 0, 100), y: clampCrop(crop.y + offset[1], 0, 100) });
      }} />
    <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 border-2 border-white/70" aria-hidden="true">
      {Array.from({ length: 9 }, (_, index) => <span key={index} className="border border-white/30" />)}
    </div>
    <button type="button" aria-label="Thu phóng bằng phím cộng hoặc trừ" title="Kéo góc để thu phóng"
      className="absolute bottom-1 right-1 size-7 touch-none cursor-nwse-resize rounded border-2 border-gray-900 bg-white"
      onPointerDown={event => begin(event, "zoom")} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}
      onKeyDown={event => {
        if (event.key !== "+" && event.key !== "=" && event.key !== "-") return;
        event.preventDefault();
        onChange({ ...crop, zoom: clampCrop(crop.zoom + (event.key === "-" ? -10 : 10), 100, 300) });
      }} />
  </div>;
}

function readBannerCrop(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (bannerControls.every(({ key, min, max }) => Number.isFinite(saved?.[key]) && saved[key] >= min && saved[key] <= max)) {
      return saved;
    }
  } catch {}
  return defaultBannerCrop;
}

export default function ProfilePage() {
  const userId = useSelector(state => state.auth.user?.id);
  return <ProfileContent key={userId} />;
}
function ProfileContent() {
  const {
    isDark,
    toggleTheme
  } = useTheme();
  const dispatch = useDispatch();
  const {
    user
  } = useSelector(state => state.auth);
  const {
    currentStreak,
    completedToday,
    week
  } = useSelector(state => state.streak);
  const [learningData, setLearningData] = useState(null);
  const [examHistory, setExamHistory] = useState([]);
  const [historyResponse, setHistoryResponse] = useState(null);
  const [historyRevision, setHistoryRevision] = useState(0);
  const [showAllExams, setShowAllExams] = useState(false);
  useEffect(() => {
    dispatch(fetchStreakStatus());
    dispatch(fetchStreakWeek());
    const controller = new AbortController();
    api.get("/learning-path", {
      signal: controller.signal
    }).then(res => setLearningData(res.data?.result)).catch(() => {});
    api.get("/exams/history", {
      signal: controller.signal
    }).then(res => {
      if (controller.signal.aborted) return;
      setExamHistory(Array.isArray(res.data?.result) ? res.data.result : []);
      setHistoryResponse({
        revision: historyRevision,
        status: "ready"
      });
    }).catch(() => {
      if (!controller.signal.aborted) setHistoryResponse({
        revision: historyRevision,
        status: "error"
      });
    });
    return () => controller.abort();
  }, [dispatch, historyRevision]);
  const historyStatus = historyResponse?.revision === historyRevision ? historyResponse.status : "loading";
  const path = learningData?.path || [];
  const completedTopics = path.filter(t => t.masteryPercent >= 100).length;
  const totalTopics = path.length;
  const masteredWords = path.reduce((sum, t) => sum + (t.masteredWords || 0), 0);
  const totalWords = path.reduce((sum, t) => sum + (t.totalWords || 0), 0);
  const userTier = learningData?.tier;
  const tierInfo = userTier ? TIER_META[userTier] : null;
  const highestScore = examHistory.length > 0 ? Math.max(...examHistory.map(e => Number(e.score || 0))) : null;
  function _resolveValue() {
    if (historyStatus === "loading") {
      return "Đang tải lịch sử…";
    }
    if (historyStatus === "error") {
      return "Chưa tải được lịch sử";
    }
    if (highestScore !== null) {
      return `Cao nhất: ${highestScore}/10`;
    }
    return "Chưa làm bài";
  }
  function _resolveValue4() {
    if (historyStatus === "loading") {
      return <output>Đang tải lịch sử làm đề…</output>;
    }
    if (historyStatus === "error") {
      return <div><p role="alert">Không thể tải lịch sử làm đề.</p><button type="button" className="mt-2 rounded-lg border px-3 py-2" onClick={() => setHistoryRevision(value => value + 1)}>Thử lại</button></div>;
    }
    if (examHistory.length === 0) {
      return <div className="py-8 text-center">
              <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-3">
                <img src="/assets/icons/trophy.svg" alt="No exams" className="w-8 h-8 object-contain opacity-60" />
              </div>
              <p className="text-sm font-extrabold text-gray-800 dark:text-gray-200 mb-1">
                Bạn chưa thực hiện bài thi nào
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 max-w-sm mx-auto">
                Làm bài kiểm tra đầu vào hoặc thi theo chủ đề để đánh giá năng lực của bạn!
              </p>
              <Link to="/exams" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-black uppercase text-white bg-[#58cc02] hover:bg-[#4cb001] shadow-md shadow-[#58cc02]/25 transition-all">
                <span>Làm bài thi ngay</span>
                <span>→</span>
              </Link>
            </div>;
    }
    return <div className="space-y-2.5">
              {(showAllExams ? examHistory : examHistory.slice(0, 5)).map((item, idx) => {
        const scoreNum = Number(item.score ?? 0);
        return <Link key={item.id} to={`/exams/history/${item.id}`} className="group p-3.5 sm:p-4 rounded-2xl bg-study-sidebar dark:bg-gray-800/60 border border-data-divider flex items-center justify-between gap-3 hover:border-[#58cc02] transition-colors">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-black text-gray-900 dark:text-white truncate">
                        {item.exam_title || item.title || `Bài thi #${item.exam_id || idx + 1}`}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-1.5 font-medium">
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        <span>
                          {item.submitted_at || item.created_at ? new Date(item.submitted_at || item.created_at).toLocaleDateString("vi-VN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric"
                }) : "Đã hoàn thành"}
                        </span>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 text-right">
                      <span className="text-sm sm:text-base font-black px-3 py-1.5 rounded-xl border border-data-divider text-gray-900 dark:text-white">
                        {scoreNum.toFixed(1)}/10
                      </span>
                      <ChevronRight aria-hidden="true" className="h-4 w-4 text-gray-500 group-hover:text-teal-700 dark:group-hover:text-teal-300" />
                    </div>
                  </Link>;
      })}
            </div>;
  }
  const bannerStorageKey = `profile-banner-crop:${user?.id}:${profileBannerUrl}`;
  const [bannerCrop, setBannerCrop] = useState(() => readBannerCrop(bannerStorageKey));
  const [bannerDraft, setBannerDraft] = useState(null);
  const [bannerError, setBannerError] = useState("");
  const [bannerAspect, setBannerAspect] = useState(4);
  const crop = bannerCrop;
  const bannerPosition = `${crop.x}% ${crop.y}%`;

  function saveBannerCrop() {
    try {
      localStorage.setItem(bannerStorageKey, JSON.stringify(bannerDraft));
      setBannerCrop(bannerDraft);
      setBannerDraft(null);
    } catch {
      setBannerError("Không thể lưu vị trí banner trên trình duyệt.");
    }
  }

  return <MainLayout>
      <div className="w-full max-w-[840px] mx-auto py-2 sm:py-4 text-left">

        <div className="p-4 pt-16 sm:p-6 sm:pt-16 xl:p-8 xl:min-h-52 xl:flex xl:items-center rounded-3xl bg-study-surface dark:bg-[#18232c] border-2 border-study-border dark:border-gray-700 shadow-sm mb-6 relative overflow-hidden transition-colors">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-lime-500/15 to-transparent">
            {profileBannerUrl && <>
              <img src={profileBannerUrl} alt="" className="size-full object-cover"
                style={{ objectPosition: bannerPosition, transformOrigin: bannerPosition, transform: `scale(${crop.zoom / 100})` }} />
              <div className="absolute inset-0 bg-white/50 dark:bg-gray-950/45" />
            </>}
          </div>
          {profileBannerUrl && <button type="button" aria-label="Chỉnh banner" title="Chỉnh banner"
            aria-haspopup="dialog"
            onClick={event => {
              const { width, height } = event.currentTarget.parentElement.getBoundingClientRect();
              setBannerAspect(width / height);
              setBannerError("");
              setBannerDraft(bannerCrop);
            }}
            className="absolute right-28 top-4 z-10 grid size-10 place-items-center rounded-xl border border-study-border bg-study-surface hover:bg-study-muted dark:bg-gray-800 dark:hover:bg-gray-700 xl:right-16">
            <Pencil size={18} aria-hidden="true" />
          </button>}
          <button type="button" onClick={toggleTheme} aria-label={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"} title={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"} className="absolute right-16 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-indigo-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-amber-400 dark:hover:bg-gray-700 xl:hidden">
            {isDark ? <Sun aria-hidden="true" size={20} /> : <Moon aria-hidden="true" size={20} />}
          </button>
          <Link to="/settings" state={{
          returnTo: "/profile"
        }} aria-label="Cài đặt chung" title="Cài đặt chung" className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700">
            <Settings aria-hidden="true" size={20} />
          </Link>
          <div className="relative grid w-full grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-4 sm:gap-6 xl:block">
          <div className="flex min-w-0 flex-col items-center gap-4 text-center xl:flex-row xl:text-left">

            <div className="relative shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 xl:w-24 xl:h-24 rounded-3xl bg-gradient-to-b from-[#58cc02] to-[#46a302] text-white flex items-center justify-center text-3xl sm:text-4xl font-black uppercase shadow-md shadow-[#58cc02]/25 border-b-4 border-[#3b8702]">
                {user?.username?.[0] || "U"}
              </div>
              <div className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-study-surface dark:bg-gray-800 border-2 border-study-border dark:border-gray-700 flex items-center justify-center shadow-xs">
                <img src="/assets/icons/mascot.svg" alt="Mascot" className="w-5 h-5 object-contain" />
              </div>
            </div>

            <div className="min-w-0 self-center xl:pr-12">
              <h1 className="break-words text-lg font-black text-gray-900 dark:text-white sm:text-2xl xl:text-3xl">
                {user?.username}
              </h1>
              {tierInfo && <p className="mt-1 text-sm font-semibold text-gray-600 dark:text-gray-300">
                  {tierInfo.label}
                </p>}
            </div>
          </div>
          <div className="min-w-0 border-l border-data-divider pl-4 sm:pl-6 xl:hidden">
            <ExperiencePanel embedded />
          </div>
          </div>
        </div>


        {bannerDraft && <ModalDialog aria-labelledby="profile-banner-title" onClose={() => setBannerDraft(null)} className="max-w-3xl p-4 sm:p-6">
          <h2 id="profile-banner-title" className="text-lg font-semibold">Căn banner</h2>
          <p className="mb-3 mt-1 text-sm text-gray-600 dark:text-gray-300">Kéo ảnh để căn vị trí. Kéo ô ở góc dưới phải để thu phóng.</p>
          <BannerCropPreview url={profileBannerUrl} crop={bannerDraft} onChange={setBannerDraft} aspect={bannerAspect} />
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <button type="button" onClick={saveBannerCrop} className="rounded-lg bg-lime-700 px-3 py-2 font-semibold text-white">Lưu</button>
            <button type="button" onClick={() => setBannerDraft(defaultBannerCrop)} className="rounded-lg border border-study-border px-3 py-2">Đặt lại</button>
            <button type="button" onClick={() => setBannerDraft(null)} className="rounded-lg border border-study-border px-3 py-2">Hủy</button>
          </div>
          {bannerError && <p role="alert" className="mt-2 text-sm text-rose-600 dark:text-rose-400">{bannerError}</p>}
        </ModalDialog>}

        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <Award className="w-4 h-4 text-[#58cc02]" />
              <span>Thống kê thành tích</span>
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">

            <div className="p-3 sm:p-4 rounded-2xl bg-study-surface dark:bg-[#18232c] border-2 border-study-border dark:border-gray-700 shadow-2xs text-left transition-colors">
              <div className="float-right ml-2 h-8 w-8 rounded-xl bg-orange-500/10 flex items-center justify-center">
                <img src="/assets/icons/streak-fire.svg" alt="Streak" className="w-5 h-5 object-contain" />
              </div>
              <p className="text-2xl leading-8 font-black text-orange-500">
                {currentStreak}
              </p>
              <p className="text-xs font-black text-gray-800 dark:text-gray-200 mt-0.5">
                Ngày liên tiếp
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 font-semibold mt-1.5 flex items-center gap-1">
                {completedToday ? <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#58cc02]" />
                    <span className="text-[#58cc02]">Đã học hôm nay</span>
                  </> : <span>Chưa học hôm nay</span>}
              </p>
            </div>


            <div className="p-3 sm:p-4 rounded-2xl bg-study-surface dark:bg-[#18232c] border-2 border-study-border dark:border-gray-700 shadow-2xs text-left transition-colors">
              <div className="float-right ml-2 h-8 w-8 rounded-xl bg-[#58cc02]/10 flex items-center justify-center">
                <img src="/assets/icons/mascot.svg" alt="Topics" className="w-5 h-5 object-contain" />
              </div>
              <p className="text-2xl leading-8 font-black text-[#58cc02]">
                {completedTopics}/{totalTopics || 0}
              </p>
              <p className="text-xs font-black text-gray-800 dark:text-gray-200 mt-0.5">
                Chủ đề thành thạo
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 font-semibold mt-1.5">
                {totalTopics > 0 ? `${Math.round(completedTopics / totalTopics * 100)}% lộ trình` : "Đang cập nhật"}
              </p>
            </div>


            <div className="p-3 sm:p-4 rounded-2xl bg-study-surface dark:bg-[#18232c] border-2 border-study-border dark:border-gray-700 shadow-2xs text-left transition-colors">
              <div className="float-right ml-2 h-8 w-8 rounded-xl bg-[#1cb0f6]/10 flex items-center justify-center">
                <img src="/assets/icons/gem.svg" alt="Vocab" className="w-5 h-5 object-contain" />
              </div>
              <p className="text-2xl leading-8 font-black text-[#1cb0f6]">
                {masteredWords}
              </p>
              <p className="text-xs font-black text-gray-800 dark:text-gray-200 mt-0.5">
                Từ vựng ghi nhớ
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 font-semibold mt-1.5">
                Trên tổng {totalWords || 0} từ
              </p>
            </div>


            <div className="p-3 sm:p-4 rounded-2xl bg-study-surface dark:bg-[#18232c] border-2 border-study-border dark:border-gray-700 shadow-2xs text-left transition-colors">
              <div className="float-right ml-2 h-8 w-8 rounded-xl bg-[#ce82ff]/10 flex items-center justify-center">
                <img src="/assets/icons/trophy.svg" alt="Exams" className="w-5 h-5 object-contain" />
              </div>
              <p className="text-2xl leading-8 font-black text-[#ce82ff]">
                {historyStatus === "ready" ? examHistory.length : "—"}
              </p>
              <p className="text-xs font-black text-gray-800 dark:text-gray-200 mt-0.5">
                Bài thi hoàn tất
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 font-semibold mt-1.5">
                {_resolveValue()}
              </p>
            </div>
          </div>
        </div>


        {week && week.length > 0 && <div className="p-3 sm:p-4 rounded-3xl bg-study-surface dark:bg-[#18232c] border-2 border-study-border dark:border-gray-700 shadow-2xs mb-6 text-left transition-colors">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-2">
                  <img src="/assets/icons/streak-fire.svg" alt="Streak" className="w-4 h-4 object-contain inline-block" />
                  <span>Lịch sử chuỗi học 7 ngày qua</span>
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Duy trì việc ôn tập hoặc học từ mới mỗi ngày để giữ lửa chuỗi.
                </p>
              </div>
            </div>

            <ol className="grid w-full grid-cols-7 gap-1.5">
              {week.map(day => {
                const isDone = day.completed === true;
                const isToday = day.date === getLocalDateString();
                const tone = isDone
                  ? "border-orange-400 bg-orange-500 text-gray-950"
                  : isToday
                    ? "border-orange-500 bg-orange-500/10"
                    : "border-study-border bg-study-muted/30";
                return <li key={day.date} aria-current={isToday ? "date" : undefined}
                  className="flex flex-col items-center gap-1.5">
                  <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">{formatWeekdayLabel(day.date)}</span>
                  <span className={`grid size-7 place-items-center rounded-full border ${tone}`}>
                    {isDone && <Check size={15} strokeWidth={2.5} aria-hidden="true" />}
                    <span className="sr-only">{isDone ? "Đã học" : "Chưa học"}</span>
                  </span>
                </li>;
              })}
            </ol>
          </div>}


        <div className="xl:hidden">
          <WeeklyLeaderboard />
        </div>

        <WeakWords />

        <details className="mb-6 rounded-3xl border-2 border-study-border bg-study-surface px-5 text-left dark:border-gray-700 dark:bg-[#18232c] sm:px-6">
          <summary className="group flex list-none items-center justify-between gap-2 py-4 text-sm font-black">
            <span className="flex items-center gap-2">
              <img src="/assets/icons/trophy.svg" alt="" className="size-4 object-contain" />
              Lịch sử làm đề
            </span>
            <ChevronDown size={16} aria-hidden="true" className="group-open:rotate-180" />
          </summary>
          <div className="pb-4">
            <div className="mb-2 flex justify-end empty:hidden">
            {examHistory.length > 5 && <button type="button" aria-expanded={showAllExams} onClick={() => setShowAllExams(open => !open)} className="text-xs font-semibold text-teal-800 hover:underline dark:text-teal-300">
                {showAllExams ? "Thu gọn" : "Xem tất cả"}
              </button>}
          </div>

            {_resolveValue4()}
          </div>
        </details>

      </div>
    </MainLayout>;
}
