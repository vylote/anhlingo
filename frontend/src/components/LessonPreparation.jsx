import { useEffect, useState } from "react";
import { BookOpen, LoaderCircle } from "lucide-react";

const SLOW_PREPARATION_MS = 8000;

export default function LessonPreparation({ onBack }) {
  const [takingLonger, setTakingLonger] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setTakingLonger(true), SLOW_PREPARATION_MS);
    return () => clearTimeout(timer);
  }, []);
  return <section aria-busy="true" aria-labelledby="lesson-preparation-title" className="mx-auto flex min-h-[55dvh] max-w-md flex-col items-center justify-center px-4 text-center">
    <div className="relative mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
      <BookOpen aria-hidden="true" className="h-8 w-8" />
      <LoaderCircle aria-hidden="true" className="absolute -bottom-2 -right-2 h-6 w-6 animate-spin rounded-full bg-study-background motion-reduce:animate-none dark:bg-gray-900" />
    </div>
    <h1 id="lesson-preparation-title" className="text-xl font-bold text-gray-900 dark:text-white">Đang chuẩn bị bài học</h1>
    <output aria-live="polite" className="mt-2 block text-sm leading-relaxed text-gray-600 dark:text-gray-300">
      {takingLonger ? "Nội dung đang được chuẩn bị. Lần đầu có thể mất thêm thời gian, bạn vui lòng chờ một chút." : "Đang tải bộ từ vựng và câu hỏi của bạn."}
    </output>
    <div aria-hidden="true" className="mt-6 w-full space-y-3 opacity-60 motion-safe:animate-pulse">
      <div className="h-12 rounded-xl bg-study-muted dark:bg-gray-800" />
      <div className="h-12 rounded-xl bg-study-muted dark:bg-gray-800" />
    </div>
    <button type="button" onClick={onBack} className="mt-6 rounded-lg px-4 py-2 text-sm font-medium text-gray-600 underline underline-offset-4 dark:text-gray-300">Quay lại lộ trình</button>
  </section>;
}
