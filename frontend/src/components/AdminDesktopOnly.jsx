import "../styles/admin.css";
import { useSyncExternalStore } from "react";
import { Link, Outlet } from "react-router-dom";
import { ADMIN_MIN_VIEWPORT_WIDTH } from "../constants/admin-ui";
const query = `(min-width: ${ADMIN_MIN_VIEWPORT_WIDTH}px)`;
const getSnapshot = () => window.matchMedia(query).matches;
const subscribe = callback => {
  const media = window.matchMedia(query);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
export default function AdminDesktopOnly() {
  const desktop = useSyncExternalStore(subscribe, getSnapshot, () => false);
  if (desktop) return <Outlet />;
  return <main className="admin-theme flex min-h-dvh items-center justify-center bg-study-background px-5 py-8 text-gray-900 admin-field-surface dark:text-gray-100">
    <section aria-labelledby="admin-desktop-title" className="w-full max-w-md rounded-2xl border border-study-border bg-study-surface p-6 dark:border-gray-700 admin-card-surface">
      <h1 id="admin-desktop-title" className="text-xl font-semibold">Vui lòng dùng máy tính hoặc máy tính bảng</h1>
      <p className="mt-3 text-sm leading-relaxed text-gray-600 dark:text-gray-300">Trang quản trị hỗ trợ máy tính và máy tính bảng có vùng hiển thị đủ rộng. Giao diện điện thoại không được hỗ trợ.</p>
      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Chiều rộng vùng hiển thị tối thiểu: {ADMIN_MIN_VIEWPORT_WIDTH}px.</p>
      <Link to="/login" className="mt-5 inline-flex min-h-10 items-center rounded-lg border border-study-border px-4 text-sm font-medium text-admin-accent-800 hover:bg-study-hover dark:border-gray-600 dark:text-admin-accent-300">Về đăng nhập học viên</Link>
    </section>
  </main>;
}
