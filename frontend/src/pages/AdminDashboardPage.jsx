import { useEffect, useState } from "react";
import { RotateCw } from "lucide-react";
import api from "../api/api";
import AdminLayout from "../layouts/AdminLayout";
import FilterBar from "../components/FilterBar";
import AdminOperationsOverview from "../components/AdminOperationsOverview";
import AdminLearningOverview from "../components/AdminLearningOverview";
import { DASHBOARD_PERIODS, DASHBOARD_REQUEST_TIMEOUT_MS, OPERATIONS_REFRESH_MS } from "../constants/dashboard";
function StateMessage({ state, children }) {
  if (state.status === "loading") return <p role="status" className="text-sm text-gray-500 dark:text-gray-400">Đang tải…</p>;
  if (state.status === "error") return <p role="alert" className="text-sm text-rose-700 dark:text-rose-400">Không thể tải dữ liệu. Chọn Làm mới để thử lại.</p>;
  return children;
}
export default function AdminDashboardPage() {
  const [view, setView] = useState("learning");
  const [days, setDays] = useState(DASHBOARD_PERIODS[0]);
  const [revision, setRevision] = useState(0);
  const [overview, setOverview] = useState({ status: "loading" });
  const [health, setHealth] = useState({ status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    setOverview(previous => previous.data ? previous : { status: "loading" });
    setHealth(previous => previous.data ? previous : { status: "loading" });
    const options = { signal: controller.signal, timeout: DASHBOARD_REQUEST_TIMEOUT_MS, params: { days } };
    const load = async (path, update) => {
      try {
        const { data } = await api.get(path, options);
        if (!data?.result) throw new Error("Missing dashboard data");
        if (!controller.signal.aborted) update({ status: "ready", data: data.result });
      } catch {
        if (!controller.signal.aborted) update({ status: "error" });
      }
    };
    load("/admin/dashboard", setOverview);
    load("/admin/health", setHealth);
    return () => controller.abort();
  }, [days, revision]);
  useEffect(() => {
    if (view !== "operations") return;
    const timer = setInterval(() => { if (!document.hidden) setRevision(value => value + 1); }, OPERATIONS_REFRESH_MS);
    return () => clearInterval(timer);
  }, [view]);
  const operational = health.data;
  return <AdminLayout>
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="admin-page-title">Tổng quan</h1>
      </div>
      <div className="admin-report-toolbar">
      <nav aria-label="Nhóm thống kê" className="admin-tabs">
        {[["learning", "Học tập"], ["operations", "Vận hành"]].map(([value, label]) => <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)} className="admin-tab">{label}</button>)}
      </nav>
        <FilterBar filters={[{ id: "dashboard-period", label: "Khoảng thống kê", value: days, onChange: value => setDays(Number(value)), options: DASHBOARD_PERIODS.map(value => ({ value, label: `${value} ngày qua` })) }]} actions={<button type="button" onClick={() => setRevision(value => value + 1)} disabled={overview.status === "loading" || health.status === "loading"} className="flex h-9 items-center gap-2 rounded-lg border border-study-border bg-study-surface px-3 text-sm hover:bg-study-hover disabled:opacity-50 border-study-border admin-field-surface dark:hover:bg-gray-700"><RotateCw size={15} aria-hidden="true" />Làm mới</button>} />
      </div>

      {view === "learning" ? <StateMessage state={overview}>{overview.data && <AdminLearningOverview data={overview.data} days={days} />}</StateMessage> : <StateMessage state={health}>{operational && <AdminOperationsOverview data={operational} days={days} />}</StateMessage>}
    </div>
  </AdminLayout>;
}
