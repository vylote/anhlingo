import { useEffect, useState } from "react";
import { RotateCw } from "lucide-react";
import api from "../api/api";
import AdminLayout from "../layouts/AdminLayout";
import FilterBar from "../components/FilterBar";
import AdminPanel from "../components/AdminPanel";
import StatGrid, { StatTile } from "../components/StatGrid";
import AdminLearningOverview from "../components/AdminLearningOverview";
import { DASHBOARD_PERIODS, DASHBOARD_REQUEST_TIMEOUT_MS, OPERATIONS_REFRESH_MS, WORKER_HEARTBEAT_MAX_AGE_MS, SERVICE_LABELS, HEALTH_LABELS } from "../constants/dashboard";
const numberFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
const format = value => value == null ? "—" : numberFormat.format(value);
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
    setOverview({ status: "loading" });
    setHealth({ status: "loading" });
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
  const ai = operational?.ai;
  return <AdminLayout>
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Tổng quan</h1>
        <FilterBar filters={[{ id: "dashboard-period", label: "Khoảng thống kê", value: days, onChange: value => setDays(Number(value)), options: DASHBOARD_PERIODS.map(value => ({ value, label: `${value} ngày qua` })) }]} actions={<button type="button" onClick={() => setRevision(value => value + 1)} disabled={overview.status === "loading" || health.status === "loading"} className="flex h-9 items-center gap-2 rounded-lg border border-study-border bg-study-surface px-3 text-sm hover:bg-study-hover disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700"><RotateCw size={15} aria-hidden="true" />Làm mới</button>} />
      </div>
      <nav aria-label="Nhóm thống kê" className="flex gap-1 border-b border-data-divider">
        {[["learning", "Học tập"], ["operations", "Vận hành"]].map(([value, label]) => <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)} className={`min-h-11 border-b-2 px-4 text-sm font-semibold transition-colors ${view === value ? "border-admin-accent-600 text-admin-accent-700 dark:border-admin-accent-400 dark:text-admin-accent-300" : "border-transparent text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"}`}>{label}</button>)}
      </nav>
      {view === "learning" ? <StateMessage state={overview}>{overview.data && <AdminLearningOverview data={overview.data} days={days} />}</StateMessage> : <div className="space-y-3">
      <AdminPanel title="Trạng thái hệ thống">
        <StateMessage state={health}>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{Object.entries(SERVICE_LABELS).map(([key, label]) => {
            const service = operational?.services?.[key];
            return <StatTile key={key}>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{label}</h3>
              <p className={`mt-1 text-xs font-medium ${service?.status === "ok" ? "text-emerald-700 dark:text-emerald-400" : service?.status === "unavailable" ? "text-rose-700 dark:text-rose-400" : "text-gray-500 dark:text-gray-400"}`}>{HEALTH_LABELS[service?.status] || HEALTH_LABELS.unknown}</p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{key === "worker" ? "Kiểm tra tiến trình xử lý nền" : service?.latencyMs != null ? <><strong className="font-bold tabular-nums text-admin-accent-800 dark:text-admin-accent-300">{service.latencyMs}</strong> ms</> : "Chưa đo được độ trễ"}</p>
            </StatTile>;
          })}</div>
          <details className="mt-4 border-t border-data-divider pt-3"><summary className="cursor-pointer text-sm font-medium text-gray-700 dark:text-gray-300">Thông số API</summary><div className="mt-3"><StatGrid items={[["Yêu cầu đã xử lý", operational?.api?.completed], ["Phản hồi trung bình (ms)", operational?.api?.averageResponseMs], ["Tỉ lệ lỗi 5xx (%)", operational?.api?.serverErrorRatePercent], ["Yêu cầu bị ngắt", operational?.api?.aborted]]} /></div>
          <p className="mt-3 text-xs text-gray-600 dark:text-gray-400">API chạy <strong className="font-bold text-admin-accent-800 dark:text-admin-accent-300">{format(operational?.uptimeSeconds != null ? Math.floor(operational.uptimeSeconds / 60) : null)}</strong> phút · Bộ nhớ tiến trình: <strong className="font-bold text-admin-accent-800 dark:text-admin-accent-300">{format(operational?.memoryRssBytes != null ? operational.memoryRssBytes / 1024 / 1024 : null)}</strong> MB</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Đo lúc: {operational?.generatedAt ? new Date(operational.generatedAt).toLocaleString("vi-VN") : "—"}. Đây là kiểm tra kết nối, không phải số liệu CPU/RAM toàn máy.</p>
          </details>
        </StateMessage>
      </AdminPanel>
      <AdminPanel title="Kafka consumer">
        <StateMessage state={health}>
          <div className="overflow-x-auto rounded-lg border border-data-divider">
            <table className="data-table w-full text-left text-xs">
              <thead className="bg-admin-accent-500/5 text-center"><tr>{["Consumer / Topic", "Trạng thái", "Tồn đọng", "Hoàn tất / Lỗi", "TB (ms)", "Hoạt động gần nhất"].map(label => <th key={label} className="p-2 font-medium">{label}</th>)}</tr></thead>
              <tbody>{(operational?.consumers || []).map(consumer => {
                const instances = operational?.services?.worker?.instances || [];
                const states = instances.filter(instance => Date.now() - Date.parse(instance.at) <= WORKER_HEARTBEAT_MAX_AGE_MS).flatMap(instance => instance.consumers || []).filter(item => item.groupId === consumer.groupId);
                const ready = states.some(item => item.status === "ready");
                const lag = operational?.consumerLag?.find(item => item.groupId === consumer.groupId);
                return <tr key={consumer.groupId}>
                  <td className="p-2"><span className="font-medium">{consumer.groupId}</span><span className="mt-1 block text-gray-500 dark:text-gray-400">{consumer.topic}</span></td>
                  <td className={`p-2 ${ready ? "text-emerald-700 dark:text-emerald-400" : "text-gray-500 dark:text-gray-400"}`}>{ready ? "Sẵn sàng" : "Chưa xác định"}</td>
                  <td className="p-2 tabular-nums text-admin-accent-800 dark:text-admin-accent-300">{lag?.lag ?? "—"}</td>
                  <td className="p-2 tabular-nums">{format(consumer.completed)} / <span className={consumer.failed ? "text-rose-700 dark:text-rose-400" : ""}>{format(consumer.failed)}</span></td>
                  <td className="p-2">{format(consumer.averageMs)}</td>
                  <td className="p-2">{consumer.last ? <>{new Date(consumer.last.at).toLocaleString("vi-VN")}<span className="mt-1 block text-gray-500 dark:text-gray-400">Partition {consumer.last.partition} · Offset {consumer.last.offset}</span></> : "Chưa ghi nhận"}
                    {consumer.lastError && <details className="mt-1 text-rose-700 dark:text-rose-400"><summary className="cursor-pointer">Lỗi gần nhất</summary>{consumer.lastError.error} · {new Date(consumer.lastError.at).toLocaleString("vi-VN")}</details>}</td>
                </tr>;
              })}</tbody>
            </table>
          </div>
          {!operational?.consumers?.length && <p role="status" className="mt-2 text-xs">Chưa đọc được dữ liệu consumer.</p>}
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Tự làm mới mỗi 30 giây khi mở trang. Hoàn tất gồm sự kiện được bỏ qua hợp lệ; lỗi tính theo lượt xử lý, có thể gồm retry. Tồn đọng dựa trên offset đã commit; chưa có offset thì hiển thị —.</p>
        </StateMessage>
      </AdminPanel>
      <AdminPanel title="Xử lý AI">
        <StateMessage state={health}>{ai ? <StatGrid items={[["Tác vụ đã đo", ai.tasks], ["Thành công", ai.success], ["Thất bại", ai.failed], ["Thời gian trung bình (giây)", ai.averageMs != null ? ai.averageMs / 1000 : null]]} /> : <p className="text-sm text-gray-500 dark:text-gray-400">Chưa có dữ liệu đo hoặc không đọc được bộ đếm.</p>}<p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Tác vụ sinh câu hỏi và giải thích bài thi được đo từ khi triển khai, trong khoảng {days} ngày UTC. Một tác vụ có thể gọi AI nhiều lần; không dùng chỉ số này để tính phí hoặc kết luận dịch vụ đang hoạt động.</p></StateMessage>
      </AdminPanel>
      </div>}
    </div>
  </AdminLayout>;
}
