import LogoutButton from "../components/LogoutButton";
import { useSelector } from "react-redux";
import SettingsLayout from "../layouts/SettingsLayout";
export default function SettingsPage() {
  const {
    user
  } = useSelector(state => state.auth);
  function _resolveValue() {
    if (user?.role) {
      if (user.role === "ADMIN") {
        return "Quản trị viên";
      }
      return "Học viên";
    }
    return "—";
  }
  const details = [["Tên người dùng", user?.username || "—"], ["Vai trò", _resolveValue()], ["Email", user?.email || "—"], ["Ngày tham gia", user?.created_at ? new Date(user.created_at).toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "long",
    day: "numeric"
  }) : "—"], ["ID tài khoản", user?.id == null ? "—" : `#${user.id}`]];
  return <SettingsLayout>
      <section aria-labelledby="account-settings-title">
        <h2 id="account-settings-title" className="mb-3 text-lg font-bold">Thông tin tài khoản</h2>
        <dl className="data-list">
          {details.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(6rem,auto)_1fr] gap-3 py-3 text-sm">
              <dt className="text-gray-600 dark:text-gray-300">{label}</dt>
              <dd className="min-w-0 wrap-break-word text-right font-semibold">{value}</dd>
            </div>)}
        </dl>
        <div className="mt-4 border-t border-study-border pt-4 md:hidden"><LogoutButton /></div>
      </section>
    </SettingsLayout>;
}
