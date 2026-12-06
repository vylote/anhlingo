import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function SettingsLayout({ children }) {
  const { state } = useLocation();

  return (
    <div className="min-h-dvh bg-study-background text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <header className="border-b border-study-border bg-study-sidebar dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4 sm:px-6">
          <Link
            to={state?.returnTo || "/profile"}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-gray-700 hover:bg-study-muted focus-visible:outline-2 focus-visible:outline-blue-500 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <ArrowLeft aria-hidden="true" size={18} />
            Quay lại
          </Link>
          <h1 className="border-l border-study-border pl-3 text-lg font-bold dark:border-gray-700">Cài đặt chung</h1>
        </div>
      </header>
      <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 md:py-8">
        <main className="min-w-0 rounded-2xl border border-study-border bg-study-surface p-4 sm:p-6 dark:border-gray-700 dark:bg-gray-800">
          {children}
        </main>
      </div>
    </div>
  );
}
