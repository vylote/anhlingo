import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import api from "../api/api";
import { logout } from "../store/slice/authSlice";
import SettingsLayout from "../layouts/SettingsLayout";

export default function SettingsPage() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    if (signingOut) return;
    setSigningOut(true);
    setLogoutError("");
    try {
      await api.post("/auth/logout");
      dispatch(logout());
      navigate("/login", { replace: true });
    } catch {
      setLogoutError("Không thể đăng xuất. Vui lòng thử lại.");
      setSigningOut(false);
    }
  }

  const details = [
    ["Tên người dùng", user?.username || "—"],
    ["Vai trò", user?.role ? (user.role === "ADMIN" ? "Quản trị viên" : "Học viên") : "—"],
    ["Email", user?.email || "—"],
    ["Ngày tham gia", user?.created_at
      ? new Date(user.created_at).toLocaleDateString("vi-VN", {
        year: "numeric", month: "long", day: "numeric",
      })
      : "—"],
    ["ID tài khoản", user?.id == null ? "—" : `#${user.id}`],
  ];

  return (
    <SettingsLayout>
      <section aria-labelledby="account-settings-title">
        <h2 id="account-settings-title" className="mb-3 text-lg font-bold">Thông tin tài khoản</h2>
        <dl className="data-list">
          {details.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[minmax(6rem,auto)_1fr] gap-3 py-3 text-sm">
              <dt className="text-gray-600 dark:text-gray-300">{label}</dt>
              <dd className="min-w-0 wrap-break-word text-right font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 border-t border-study-border pt-4 dark:border-gray-700">
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-500/10 focus-visible:outline-2 focus-visible:outline-rose-500 disabled:opacity-60 dark:text-rose-400"
          >
            <LogOut aria-hidden="true" size={16} />
            {signingOut ? "Đang đăng xuất…" : "Đăng xuất"}
          </button>
          {logoutError && <p role="alert" className="mt-2 text-sm text-rose-700 dark:text-rose-400">{logoutError}</p>}
        </div>
      </section>
    </SettingsLayout>
  );
}
