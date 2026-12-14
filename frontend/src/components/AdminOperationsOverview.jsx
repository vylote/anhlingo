import { CircleAlert, CircleCheck, CircleHelp } from "lucide-react";
import AdminPanel from "./AdminPanel";
import StatGrid from "./StatGrid";
import { SERVICE_LABELS, HEALTH_LABELS } from "../constants/dashboard";
const serviceStatusStyle = {
  ok: { Icon: CircleCheck, color: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300" },
  unavailable: { Icon: CircleAlert, color: "bg-rose-500/10 text-rose-800 dark:text-rose-300" },
  unknown: { Icon: CircleHelp, color: "bg-amber-500/10 text-amber-900 dark:text-amber-300" },
};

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
      <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {Object.entries(SERVICE_LABELS).map(([key, label]) => {
          const service = data.services?.[key];
          const status = Object.hasOwn(serviceStatusStyle, service?.status) ? service.status : "unknown";
          const { Icon, color } = serviceStatusStyle[status];
          return <div key={key} className="min-w-0 rounded-xl border border-data-divider px-3 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
              <h3 className="text-sm font-semibold">{label}</h3>
              {service?.latencyMs != null && <span title="Độ trễ lần kiểm tra"
                aria-label={`Độ trễ lần kiểm tra: ${service.latencyMs} mili giây`}
                className="rounded-md bg-sky-500/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-sky-800 dark:text-sky-300">
                {service.latencyMs} ms
              </span>}
            </div>
            <span className={`mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${color}`}>
              <Icon size={14} aria-hidden="true" />
              {HEALTH_LABELS[status]}
            </span>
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
