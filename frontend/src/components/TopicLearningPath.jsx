import CircularProgress from "./CircularProgress";
import { Link } from "react-router-dom";
import { BookOpen, Layers, ClipboardList, Lock } from "lucide-react";
import { withReturnTo } from "../utils/navigation";

export default function TopicLearningPath({ topic, current }) {
  const mastery = Math.min(100, Math.max(0, Number(topic.masteryPercent) || 0));
  const steps = [
    { id: "lesson", label: "Bài học", Icon: BookOpen, href: `/learn/topics/${topic.id}`, detail: `Điểm bài học: ${topic.bestLessonScore ?? 0}%` },
    { id: "vocabulary", label: "Ôn từ vựng", Icon: Layers, href: withReturnTo(`/learn/review?topicId=${topic.id}&topicTitle=${encodeURIComponent(topic.title)}`, "/learn"), detail: `${topic.masteredWords}/${topic.totalWords} từ ghi nhớ` },
    { id: "exam", label: "Luyện đề", Icon: ClipboardList, href: withReturnTo(`/exams/topics/${topic.id}`, "/learn"), detail: `Điểm cao nhất: ${topic.bestExamScore ?? 0}/10` },
  ];
  return <section id={`topic-node-${topic.id}`} className="scroll-mt-8 py-3" aria-label={topic.title}>
    <header className="mb-6 flex items-center justify-between gap-4 border-b border-study-border pb-3 dark:border-gray-700">
      <div className="min-w-0">
        <h3 className="break-words text-lg font-bold leading-snug text-gray-950 dark:text-white">{topic.title}</h3>
        {current && <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">Chủ đề đang học</p>}
        {!topic.isUnlocked && <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">Hoàn thành ngưỡng chủ đề trước để mở khóa.</p>}
      </div>
      <CircularProgress value={mastery} label={`Mức thành thạo ${topic.title}`} />
    </header>
    <ol className="relative mx-auto flex max-w-xs flex-col items-center gap-6 pb-6">
      <li aria-hidden="true" className="absolute inset-y-6 left-1/2 border-l-2 border-dashed border-study-border dark:border-gray-700" />
      {steps.map(({ id, label, Icon, href, detail }, index) => {
        const offset = ["-translate-x-10", "translate-x-8", "-translate-x-4"][index];
        const nodeClass = "relative flex h-16 w-16 items-center justify-center rounded-full border-b-4 transition-transform active:translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-500";
        return <li key={id} className={`relative flex w-40 flex-col items-center text-center ${offset}`}>
          {topic.isUnlocked ? <Link to={href} aria-label={`${label}: ${topic.title}`} className={`${nodeClass} border-[#46a302] bg-[#58cc02] text-white hover:brightness-110`}><Icon aria-hidden="true" className="h-7 w-7" /></Link> : <button type="button" disabled aria-label={`${label}: đã khóa`} className={`${nodeClass} border-gray-300 bg-study-muted text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400`}><Lock aria-hidden="true" className="h-6 w-6" /></button>}
          <span className="mt-2 text-sm font-semibold">{label}</span><span className="mt-1 text-xs text-gray-600 dark:text-gray-400">{detail}</span>
        </li>;
      })}
    </ol>
  </section>;
}
