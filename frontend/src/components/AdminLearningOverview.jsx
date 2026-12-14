import { useState } from "react";
import ModalDialog from "./ModalDialog";
import { Users, BookOpen, ClipboardCheck, Activity, Flame, CircleHelp, Trophy, X } from "lucide-react";
import goals from "../../../shared/learning-goals.json";
import { ADMIN_VALUE_CLASS } from "../constants/admin-ui";
const goalLabels = Object.fromEntries(goals.map(goal => [goal.id, goal.label]));
import { DASHBOARD_CHART_COLORS as colors } from "../constants/dashboard";
function Distribution({ items = [], labels = {}, donut = false }) {
  const total = items.reduce((sum, item) => sum + Number(item.count), 0);
  let position = 0;
  const segments = items.map((item, index) => {
    const start = position;
    position += total ? item.count / total * 100 : 0;
    return `${colors[index % colors.length]} ${start}% ${position}%`;
  });
  if (!total) return <p className="text-sm text-gray-500 dark:text-gray-400">Chưa có dữ liệu.</p>;
  return <div className={`flex gap-5 ${donut ? "flex-col items-start sm:flex-row sm:items-center" : "flex-col"}`}>
    {donut && <div aria-hidden="true" className="grid h-32 w-32 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(${segments.join(",")})` }}><div className="grid h-24 w-24 place-content-center rounded-full bg-study-surface text-center admin-card-surface"><strong className={ADMIN_VALUE_CLASS}>{total}</strong><span className="text-xs text-gray-500 dark:text-gray-400">học viên</span></div></div>}
    <ul className="w-full min-w-0 flex-1 space-y-2 text-xs">{items.map((item,index) => <li key={item.code}><div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: colors[index % colors.length] }} />{labels[item.code] || (item.code === "UNSET" ? "Chưa chọn" : item.code)}</span><span className={ADMIN_VALUE_CLASS}>{item.count} · {(item.count/total*100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%</span></div>{!donut && <div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-study-muted dark:bg-gray-700"><div className="h-full rounded-full" style={{ width: `${item.count/total*100}%`, background: colors[index % colors.length] }} /></div>}</li>)}</ul>
  </div>;
}
function TemplateCard({ title, children }) {
  return <section className="card min-w-0">
    <h3 className="card-title"><span className="dot" aria-hidden="true" />{title}</h3>
    {children}
  </section>;
}

function Ranking({ entries }) {
  const [showDetails, setShowDetails] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const medals = [
    "bg-[#ffc800] text-[#2e2100] shadow-sm ring-1 ring-amber-300 dark:ring-amber-200",
    "bg-[#c9d1dd] text-[#172337] shadow-sm ring-1 ring-slate-300 dark:ring-slate-100",
    "bg-[#e38c47] text-[#351700] shadow-sm ring-1 ring-orange-300 dark:ring-orange-200",
  ];
  const closeDetails = () => {
    setShowDetails(false);
    setShowRules(false);
  };
  return <>
    <ol className="podium flex-wrap">
      {[1, 2, 3].map(rank => {
        const learners = entries.filter(entry => entry.rank === rank);
        if (!learners.length) return null;
        return <li key={rank} className={`pod min-w-0 ${["first", "second", "third"][rank - 1]}`}
          style={{ order: [1, 0, 2][rank - 1] }}>
          <ul className="flex max-w-full flex-wrap justify-center gap-2">
            {learners.map(({ username, exp, userId }) => <li key={userId} className="flex w-16 flex-col items-center gap-1 text-center">
              <span className="ava bg-lime-700" aria-hidden="true">{username.slice(0, 1).toUpperCase()}</span>
              <small className="max-w-full break-all">{username}</small>
              <strong className="text-xs">{exp} XP</strong>
            </li>)}
          </ul>
          <span className="step min-w-full" aria-label={`${learners.length > 1 ? "Đồng hạng" : "Hạng"} ${rank}`}>{rank}</span>
        </li>;
      })}
    </ol>
    <button type="button" className="cursor-pointer text-sm font-semibold hover:underline" onClick={() => setShowDetails(true)}>
      Xem chi tiết
    </button>
    {showDetails && <ModalDialog aria-labelledby="weekly-ranking-title" className="admin-card-surface max-w-lg p-5" onClose={closeDetails}>
      <header className="mb-4 flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime-100 text-lime-800 dark:bg-lime-400/15 dark:text-lime-300">
          <Trophy size={19} aria-hidden="true" />
        </span>
        <h3 id="weekly-ranking-title" className="min-w-0 flex-1 font-bold">Xếp hạng tuần</h3>
        <button type="button" aria-label="Tiêu chí xếp hạng" title="Tiêu chí xếp hạng" aria-expanded={showRules}
          aria-controls="weekly-ranking-rules" className="grid size-9 cursor-pointer place-items-center rounded-lg border border-study-border text-lime-800 hover:bg-lime-100 dark:text-lime-300 dark:hover:bg-lime-400/15"
          onClick={() => setShowRules(value => !value)}>
          <CircleHelp size={18} aria-hidden="true" />
        </button>
        <button type="button" autoFocus aria-label="Đóng" className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-study-muted" onClick={closeDetails}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <section id="weekly-ranking-rules" hidden={!showRules} className="mb-4 rounded-xl border border-study-border bg-study-muted p-3 text-sm">
        <h4 className="mb-2 font-semibold">Tiêu chí xếp hạng</h4>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Ưu tiên XP tích lũy từ thứ Hai theo UTC.</li>
          <li>Bằng XP thì xét số ngày học ghi nhận trong tuần, gồm cả ngày đạt mục tiêu ôn flashcard.</li>
          <li>Bằng cả XP và số ngày học thì đồng hạng.</li>
        </ol>
      </section>
      <ol className="space-y-2">
        {entries.map(({ rank, username, exp, userId }) => <li key={userId}
          className={`flex items-center gap-3 rounded-xl border border-study-border px-3 py-2 text-sm ${rank <= 3 ? "bg-study-muted" : ""}`}>
          <span className={`grid size-9 shrink-0 place-items-center rounded-lg text-base font-extrabold tabular-nums ${medals[rank - 1] || ""}`} aria-label={`Hạng ${rank}`}>{rank}</span>
          <span className={`min-w-0 flex-1 break-words ${rank <= 3 ? "font-semibold" : ""}`}>{username}</span>
          <strong className={`shrink-0 tabular-nums ${rank <= 3 ? "text-lime-800 dark:text-lime-300" : ""}`}>{exp} XP</strong>
        </li>)}
      </ol>
    </ModalDialog>}
  </>;
}

function TopicChart({ topics }) {
  const maximum = Math.max(1, ...topics.map(topic => topic.learners));
  if (!topics.length) return <p className="admin-empty">Chưa có lượt học trong kỳ.</p>;
  return <ul className="space-y-3">{topics.map(({ title, learners }) => <li key={title}>
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <span>{title}</span><strong className="shrink-0">{learners} học viên</strong>
    </div>
    <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-study-muted">
      <div className="h-full rounded-full bg-lime-600" style={{ width: `${learners / maximum * 100}%` }} />
    </div>
  </li>)}</ul>;
}
function DailyActivity({ entries }) {
  if (!entries.length) return <p className="admin-empty">Chưa có dữ liệu trong kỳ.</p>;
  const series = [
    { field: "lessons", label: "Bài học hoàn thành", color: "var(--learning-lesson-line)" },
    { field: "exams", label: "Bài thi đã nộp", color: "var(--learning-exam-line)" },
  ];
  const maximum = Math.max(1, ...entries.flatMap(item => series.map(({ field }) => Number(item[field]))));
  const x = index => 36 + index * 544 / Math.max(1, entries.length - 1);
  const y = value => 116 - Number(value) / maximum * 100;
  const formatDay = date => date.slice(5).split("-").reverse().join("/");

  return <>
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
      {series.map(({ field, label, color }) => <li key={field}>
        <span className="mr-2 inline-block h-0.5 w-4 align-middle" style={{ background: color }} />
        {label}
      </li>)}
    </ul>
    <svg viewBox="0 0 600 144" className="block h-44 w-full sm:h-56" role="img" aria-label="Xu hướng lượt hoàn thành bài học và nộp bài thi mỗi ngày theo UTC">
      {[maximum, 0].map(tick => <g key={tick}>
        <line x1="36" x2="580" y1={y(tick)} y2={y(tick)} stroke="var(--color-study-border)" />
        <text x="30" y={y(tick) + 4} textAnchor="end" fill="currentColor" fontSize="12">{tick}</text>
      </g>)}
      {series.map(({ field, color }) => <g key={field}>
        <polyline points={entries.map((item, index) => `${x(index)},${y(item[field])}`).join(" ")}
          fill="none" stroke={color} strokeWidth="2.5" strokeDasharray={field === "exams" ? "5 3" : undefined} />
        {entries.map((item, index) => <circle key={item.date} cx={x(index)} cy={y(item[field])} r="3" fill={color}>
          <title>{formatDay(item.date)} · {item[field]}</title>
        </circle>)}
      </g>)}
      {entries.map(({ date }, index) => (entries.length <= 7 || index % 7 === 0 || index === entries.length - 1) &&
        <text key={date} x={x(index)} y="137" textAnchor="middle" fill="currentColor" fontSize="12">{formatDay(date)}</text>
      )}
    </svg>
    <details className="admin-dashboard-note">
      <summary>Số lượt theo ngày · UTC</summary>
      <ul className="mt-2 space-y-1">
        {entries.map(({ date, lessons, exams }) => <li key={date}>{formatDay(date)} · {lessons} bài học · {exams} bài thi</li>)}
      </ul>
    </details>
  </>;
}

export default function AdminLearningOverview({ data, days }) {
  const community = data.community || {};
  const totals = data.totals || {};
  const learning = data.learning || {};
  const ranking = community.leaderboard;
  const record = community.recordStreaks?.[0];
  const cards = [
    ["Tổng học viên",totals.students,Users],
    ["Học viên hoạt động",data.activity?.activeLearners,Activity],
    ["Bài học hoàn thành",learning.lessons?.completed,BookOpen],
    ["Bài thi đã nộp",data.activity?.exams,ClipboardCheck],
  ];
  return <div className="admin-dashboard-grid admin-learning-dashboard">
    <div className="admin-template-layout">
      <TemplateCard title="Chủ đề được học nhiều"><TopicChart topics={community.popularTopics || []} /></TemplateCard>
      <TemplateCard title="Mục tiêu học viên"><Distribution items={community.goals} labels={goalLabels} donut /></TemplateCard>
      <TemplateCard title="Hoạt động học tập">
        <dl>{cards.map(([label, value, Icon]) => <div key={label} className="progress-row">
          <span className="progress-icon bg-lime-100 text-lime-800"><Icon size={20} aria-hidden="true" /></span>
          <dt className="flex-1">{label}</dt><dd className="font-bold">{value ?? "—"}</dd>
        </div>)}</dl>
        <p className="admin-period-label">{days} ngày qua · Tổng học viên tính toàn hệ thống</p>
      </TemplateCard>
      <TemplateCard title="Xếp hạng tuần">
        {ranking?.length ? <Ranking entries={ranking} /> : (
          <p className="admin-empty">{ranking == null ? "Chưa đọc được bảng xếp hạng." : "Tuần này chưa có học viên được xếp hạng."}</p>
        )}
      </TemplateCard>
      <div className="admin-streak-card">
        <TemplateCard title="Top 5 chuỗi học hiện tại">
          {community.currentStreaks?.length ? <ol className="grid gap-2">
            {community.currentStreaks.map(({ user_id, username, days: streakDays }, index) =>
              <li key={user_id ?? username} className="flex min-w-0 items-center gap-2 rounded-xl bg-study-muted px-3 py-2 text-sm">
                <span className="text-xs tabular-nums" aria-label={`Hạng ${index + 1}`}>{index + 1}</span>
                <Flame size={16} className="shrink-0 text-orange-700 dark:text-orange-300" aria-hidden="true" />
                <span className="min-w-0 flex-1 break-words">{username}</span>
                <strong className={`shrink-0 ${ADMIN_VALUE_CLASS}`}>{streakDays} ngày</strong>
              </li>
            )}
          </ol> : <p className="admin-empty">Chưa có học viên duy trì chuỗi.</p>}
          {record && <p className="admin-dashboard-note">Kỷ lục từng ghi nhận · <strong>{record.days} ngày</strong> · {record.username}</p>}
        </TemplateCard>
      </div>
      <div className="admin-learning-chart">
        <TemplateCard title="Xu hướng học và luyện đề"><DailyActivity entries={data.daily || []} /></TemplateCard>
      </div>
    </div>
  </div>;
}
