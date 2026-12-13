import AdminPanel from "./AdminPanel";
import StatGrid from "./StatGrid";
import { SERVICE_LABELS, HEALTH_LABELS } from "../constants/dashboard";
const date = value => value ? new Date(value).toLocaleString("vi-VN") : "—";
export default function AdminOperationsOverview({ data, days }) {
  const delivery = data.delivery;
  const alerts = Object.entries(SERVICE_LABELS).filter(([key]) => data.services?.[key]?.status !== "ok").map(([key, label]) => `${label}: ${HEALTH_LABELS[data.services?.[key]?.status] || HEALTH_LABELS.unknown}.`);
  if (delivery == null) alerts.push("Chưa đọc được dữ liệu đồng bộ từ PostgreSQL.");
  if (delivery?.oldestEventSeconds > data.outboxWarningSeconds) alerts.push(`Sự kiện cũ nhất chờ gửi quá ${data.outboxWarningSeconds} giây.`);
  if (data.ai == null) alerts.push("Chưa đọc được bộ đếm AI.");
  if (delivery?.retryEvents > 0) alerts.push(`${delivery.retryEvents} sự kiện gửi thất bại đang chờ thử lại.`);
  return <div className="admin-operations-grid">
    <AdminPanel title="Cảnh báo cần xử lý">
      {alerts.length ? <ul className="divide-y divide-data-divider text-sm text-rose-700 dark:text-rose-400">{alerts.map(message => <li className="py-2" key={message}>{message}</li>)}</ul> : <p className="text-sm text-emerald-700 dark:text-emerald-400">Chưa ghi nhận cảnh báo trong các nguồn đã đo.</p>}
      <div className="mt-3 grid gap-2 sm:grid-cols-4">
        {Object.entries(SERVICE_LABELS).map(([key, label]) => {
          const service = data.services?.[key];
          return <div key={key} className="rounded-lg border border-data-divider px-3 py-2 text-xs">
            <span className="block">{label}</span>
            <strong className="text-admin-accent-800 dark:text-admin-accent-300">
              {HEALTH_LABELS[service?.status] || HEALTH_LABELS.unknown}
            </strong>
            {key !== "worker" && <span className="mt-1 block">Phản hồi kiểm tra · {service?.latencyMs == null ? "—" : `${service.latencyMs} ms`}</span>}
          </div>;
        })}
      </div>
      <p className="mt-2 text-xs text-gray-500">Cập nhật: {date(data.generatedAt)} · Tự làm mới mỗi 30 giây.</p>
    </AdminPanel>
    <AdminPanel title="Tác vụ AI" action={<span className="admin-period-label">{days} ngày qua · UTC</span>}>
      <StatGrid items={[
        ["Thành công", data.ai?.success],
        ["Thất bại", data.ai?.failed],
        ["Thời gian trung bình (giây)", data.ai?.averageMs == null ? null : data.ai.averageMs / 1000],
      ]} />
    </AdminPanel>
  </div>;
}
