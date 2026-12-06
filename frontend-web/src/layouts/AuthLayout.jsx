import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { X, ArrowLeft, Sun, Moon } from "lucide-react";
import SiteFooter from "../components/SiteFooter";
import { useTheme } from "../context/ThemeContext";

export default function AuthLayout({ onClose, onBack, mode = "login", children }) {
  const { isDark, toggleTheme } = useTheme();
  const user = useSelector((state) => state.auth?.user);
  const showAuthAction = mode !== "onboarding" && !user;

  return (
    <div className="auth-layout min-h-dvh w-full bg-study-background dark:bg-[#16171d] text-gray-900 dark:text-gray-100 flex flex-col justify-between transition-colors duration-200 select-none">
      {/* 1. TOP HEADER */}
      <header className="w-full border-b-2 border-study-border dark:border-gray-800 bg-study-sidebar/80 dark:bg-[#16171d]/80 backdrop-blur-md sticky top-0 z-40 transition-colors">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 min-h-14 py-2 flex flex-wrap items-center justify-between gap-2">
          {/* Logo Brand: anhlingo */}
          <Link to="/" className="flex items-center gap-2.5 group cursor-pointer">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-b from-auth-brand to-[#46a302] p-1 flex items-center justify-center shadow-md shadow-[#58cc02]/25 border-b-3 border-[#3b8702] group-hover:scale-105 transition-transform shrink-0">
              <svg viewBox="0 0 36 36" fill="none" className="w-full h-full drop-shadow-xs">
                <rect x="3" y="4" width="30" height="28" rx="14" fill="var(--color-auth-brand)" />
                <ellipse cx="18" cy="24" rx="9" ry="7" fill="#6fe318" />
                <circle cx="12" cy="14" r="5.5" fill="white" />
                <circle cx="24" cy="14" r="5.5" fill="white" />
                <circle cx="13" cy="14" r="3" fill="#0f172a" />
                <circle cx="25" cy="14" r="3" fill="#0f172a" />
                <circle cx="14" cy="13" r="1.2" fill="white" />
                <circle cx="26" cy="13" r="1.2" fill="white" />
                <polygon points="18,17 15,22 21,22" fill="#ff9600" />
              </svg>
            </div>
            <div className="flex items-baseline tracking-tight">
              <span className="text-xl sm:text-[22px] font-black text-auth-brand lowercase leading-none">anh</span>
              <span className="text-xl sm:text-[22px] font-black text-gray-900 dark:text-white lowercase leading-none">lingo</span>
              <span className="w-2 h-2 rounded-full bg-auth-brand ml-0.5 inline-block" />
            </div>
          </Link>

          {/* Right Controls: Switch Mode + Theme + Close */}
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            {showAuthAction && (
              <>
                <Link
                  to="/admin/login"
                  aria-label="Đăng nhập quản trị"
                  title="Đăng nhập quản trị"
                  className="auth-header-control px-3 sm:px-4 text-study-secondary dark:text-teal-300 text-xs sm:text-sm font-black uppercase tracking-wider"
                >
                  Đăng nhập quản trị
                </Link>

                {/* Quick Switch Mode Button (Duolingo Header Style) */}
                {mode === "login" ? (
                  <Link
                    to="/register"
                    className="auth-header-control px-3 sm:px-4 text-sky-800 dark:text-[#38bdf8] font-black text-xs sm:text-sm uppercase tracking-wider"
                  >
                    Đăng ký
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    className="auth-header-control px-3 sm:px-4 text-sky-800 dark:text-[#38bdf8] font-black text-xs sm:text-sm uppercase tracking-wider"
                  >
                    Đăng nhập
                  </Link>
                )}

              </>
            )}

            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? "Chuyển sang chế độ Sáng" : "Chuyển sang chế độ Tối"}
              aria-label={isDark ? "Chuyển sang chế độ Sáng" : "Chuyển sang chế độ Tối"}
              className="auth-header-control auth-header-icon text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400 hover:rotate-45 transition-transform" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600 hover:-rotate-12 transition-transform" />
              )}
            </button>

            {/* Back or Close Button */}
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                aria-label="Quay lại"
                className="auth-header-control auth-header-icon text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
              >
                <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              </button>
            ) : onClose ? (
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="auth-header-control auth-header-icon text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {/* 2. MAIN CARD CONTENT */}
      <main className="flex-1 w-full flex items-center justify-center px-4 py-4 sm:py-6">
        <div className="bg-study-surface dark:bg-[#18232c] w-full max-w-[440px] rounded-auth-card border-2 border-study-border dark:border-[#2b3840] shadow-xl p-6 sm:p-8 transition-colors duration-200">
          {children}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}