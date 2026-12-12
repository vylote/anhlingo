import ExamFocusWarning, { ExamFocusProvider } from "../components/ExamFocusWarning";
import ModalDialog from "../components/ModalDialog";
import { useState, useEffect } from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
export default function ExamLayout({
  title,
  onExit,
  exitLabel = "Thoát",
  headerCenter,
  headerRight,
  rightSidebar,
  focusSessionId,
  onFocusLimitReached,
  children
}) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  useEffect(() => {
    const closeOnDesktop = () => { if (window.innerWidth >= 1024) setMobileDrawerOpen(false); };
    window.addEventListener("resize", closeOnDesktop);
    return () => window.removeEventListener("resize", closeOnDesktop);
  }, []);
  const {
    isDark,
    toggleTheme
  } = useTheme();
  return <ExamFocusProvider sessionId={focusSessionId} onLimitReached={onFocusLimitReached}><div className="h-dvh w-full flex bg-study-background dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors overflow-hidden">

      <a href="#exam-main-scroll" className="skip-link">Đến nội dung bài thi</a>
      <div className="flex-1 flex flex-col h-dvh min-w-0 overflow-hidden">

        <header className="shrink-0 z-40 bg-study-surface dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 sm:px-5 lg:flex-nowrap lg:gap-x-5 shadow-2xs transition-colors">

          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            {onExit && <button type="button" onClick={onExit} className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:text-red-500 hover:border-red-400 dark:hover:border-red-500 hover:bg-red-50/50 dark:hover:bg-red-950/30 transition-all cursor-pointer shadow-2xs shrink-0">
                <span>✕</span>
                <span>{exitLabel}</span>
              </button>}
            {title && <span title={title} className="min-w-0 truncate text-xs font-bold text-gray-900 sm:text-sm dark:text-gray-100">
                {title}
              </span>}
          </div>


          {headerCenter && <div className="order-last flex basis-full min-w-0 items-center lg:order-none lg:basis-[35%] xl:max-w-md">
              {headerCenter}
            </div>}


          <div className="flex items-center gap-2 shrink-0">
            {headerRight}


            <button type="button" onClick={toggleTheme} title={isDark ? "Chuyển sang Giao diện Sáng" : "Chuyển sang Giao diện Tối"} aria-label={isDark ? "Chuyển sang Giao diện Sáng" : "Chuyển sang Giao diện Tối"} className="w-8 h-8 rounded-xl flex items-center justify-center border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-750 transition-all cursor-pointer shadow-2xs group">
              {isDark ? <Sun className="w-4 h-4 text-amber-400 group-hover:rotate-45 transition-transform" /> : <Moon className="w-4 h-4 text-indigo-500 group-hover:-rotate-12 transition-transform" />}
            </button>

            {rightSidebar && <button type="button" onClick={() => setMobileDrawerOpen(true)} aria-label="Bảng thi" aria-haspopup="dialog" aria-expanded={mobileDrawerOpen} aria-controls={mobileDrawerOpen ? "exam-mobile-panel" : undefined} className="lg:hidden inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-xl bg-[#58cc02]/15 text-[#58cc02] hover:bg-[#58cc02]/25 border border-[#58cc02]/30 transition-all cursor-pointer shadow-2xs">
                <span>📋</span>
                <span>Bảng thi</span>
              </button>}
          </div>
        </header>


        <main id="exam-main-scroll" tabIndex={-1} className="flex-1 h-full overflow-y-auto p-3 sm:p-4 lg:px-6 lg:py-5 scrollbar-thin">
          <div className={`mx-auto animate-fadeIn ${rightSidebar ? "max-w-[1040px]" : "max-w-[1200px]"}`}>
            {focusSessionId && !rightSidebar && <ExamFocusWarning />}
            {children}
          </div>
        </main>
      </div>


      {rightSidebar && <>
          <aside className="hidden lg:flex w-64 xl:w-72 2xl:w-80 h-dvh shrink-0 border-l border-gray-200 dark:border-gray-800 bg-study-surface dark:bg-gray-900 flex-col z-30 shadow-md">
            {rightSidebar}
          </aside>


          {mobileDrawerOpen && <ModalDialog variant="drawer" id="exam-mobile-panel" aria-labelledby="exam-panel-heading" onClose={() => setMobileDrawerOpen(false)} className="flex flex-col p-0">
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-gray-200 dark:border-gray-800">
              <h2 id="exam-panel-heading" className="font-bold text-xs text-gray-900 dark:text-white uppercase tracking-wider">
                Bảng điều khiển bài thi
              </h2>
              <button type="button" onClick={() => setMobileDrawerOpen(false)} aria-label="Đóng bảng thi" className="w-9 h-9 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-800 text-xs">
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {rightSidebar}
            </div>
          </ModalDialog>}
        </>}
    </div></ExamFocusProvider>;
}
