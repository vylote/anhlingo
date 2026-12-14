import { RefreshCw } from "lucide-react";
import { Eye } from "lucide-react";
import ModalDialog from "../components/ModalDialog";
import { useEffect, useState } from "react";
import api from "../api/api";
import Pagination from "../components/Pagination";
import AdminLayout from "../layouts/AdminLayout";

const columns = ["API", "Người gọi", "HTTP", "Mã ứng dụng", "Thời gian (ms)", "Thời điểm gọi", "Request ID", "Thao tác"];
const emptyFilters = { path: "", username: "", requestId: "", method: "", status: "", from: "", to: "" };
const inputClass = "h-10 min-w-0 w-full border border-study-border px-3 text-sm";


function LogDetails({ entry }) {
  const request = [
    ["Request ID", entry.requestId],
    ["Người gọi", entry.username ?? (entry.userId == null ? "Chưa xác thực" : "Tài khoản không còn tên")],
    ["Đường dẫn", `${entry.method} ${entry.path || entry.route || "—"}`],
    ["Thời điểm", new Date(entry.at).toLocaleString("vi-VN")],
    ["Content-Type", entry.requestContentType],
    ["Content-Length (byte)", entry.requestBytes],
  ];
  const response = [
    ["Response ID", entry.responseId],
    ["HTTP", entry.status ?? "Bị ngắt"],
    ["Mã ứng dụng", entry.code],
    ["Thời gian (ms)", entry.durationMs],
    ["Content-Type", entry.responseContentType],
    ["Content-Length (byte)", entry.responseBytes],
  ];

  return <div className="grid gap-3 md:grid-cols-2">
    {[["Request", request], ["Response", response]].map(([title, fields]) =>
      <section key={title} className="admin-panel p-4">
        <h2 className="mb-2 font-semibold">{title}</h2>
        <dl className="space-y-1.5 text-xs">{fields.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(110px,1fr)_2fr] gap-2">
          <dt className="text-gray-600 dark:text-gray-400">{label}</dt>
          <dd className="break-all">{value ?? "—"}</dd>
        </div>)}</dl>
      </section>
    )}
  </div>;
}

export default function AdminApiLogsPage() {
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const change = event => {
    const { name, value } = event.target;
    setDraft(previous => ({ ...previous, [name]: value }));
  };
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api.get("/admin/api-logs", { params: { page, ...filters }, signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setSnapshot(data.result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Không tải được nhật ký API.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, revision, filters]);

  const message = error || (loading ? "Đang tải nhật ký…" :
    snapshot?.status === "disabled" ? "Chưa bật ghi nhật ký MongoDB." :
    snapshot?.status === "unavailable" ? "Chưa kết nối được MongoDB." :
    !snapshot?.entries.length ? "Không có lượt gọi trên trang này." : "");


  return <AdminLayout>
    <section className="grid gap-3" aria-label="Lượt gọi API" aria-busy={loading}>
      <form className="filter-bar grid gap-3 grid-cols-1 lg:grid-cols-3" role="search" aria-label="Lọc nhật ký API"
        onSubmit={event => {
          event.preventDefault();
          setPage(1);
          setFilters({
            ...draft,
            from: draft.from ? new Date(`${draft.from}T00:00:00.000`).toISOString() : "",
            to: draft.to ? new Date(`${draft.to}T23:59:59.999`).toISOString() : "",
          });
        }}>
        {[["path", "Đường dẫn API", "/api/v1/…"], ["username", "Username", "Tên người gọi"], ["requestId", "Request ID", "UUID hoặc tiền tố"]].map(([name, label, placeholder]) =>
          <label key={name} className="grid gap-1 text-xs font-medium">{label}
            <input className={inputClass} type="search" name={name} value={draft[name]} onChange={change} maxLength={120} placeholder={placeholder} />
          </label>)}
        <fieldset className="min-w-0">
          <legend className="mb-1 text-xs font-medium">Khoảng ngày</legend>
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
            <input className={inputClass} aria-label="Từ ngày"
              type="date" name="from" value={draft.from} onChange={change} max={draft.to || undefined} />
            <span aria-hidden="true" className="text-xs text-gray-600 dark:text-gray-400">đến</span>
            <input className={inputClass} aria-label="Đến ngày"
              type="date" name="to" value={draft.to} onChange={change} min={draft.from || undefined} />
          </div>
        </fieldset>
          <label className="grid gap-1 text-xs font-medium">Phương thức
            <select className={inputClass} name="method" value={draft.method} onChange={change}>
              <option value="">Tất cả</option>
              {["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"].map(value => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium">Trạng thái HTTP
            <select className={inputClass} name="status" value={draft.status} onChange={change}>
              <option value="">Tất cả</option>
              {["1xx", "2xx", "3xx", "4xx", "5xx"].map(value => <option key={value}>{value}</option>)}
              <option value="aborted">Bị ngắt</option>
            </select>
          </label>
        <div className="flex flex-wrap gap-2 lg:col-span-3">
          <button type="submit" className="admin-primary-button rounded-lg px-4 text-sm">Áp dụng</button>
          <button type="button" className="rounded-lg border border-study-border px-3 text-sm"
            onClick={() => { setDraft(emptyFilters); setFilters(emptyFilters); setPage(1); }}>Xóa bộ lọc</button>
          <button type="button" className="rounded-lg border border-study-border px-3 text-sm" disabled={loading} aria-label="Làm mới" title="Làm mới"
            onClick={() => { setPage(1); setRevision(value => value + 1); }}><RefreshCw size={16} aria-hidden="true" /></button>
        </div>
      </form>
      <div className="admin-panel">
      {message ? (
        <div className="grid min-h-40 place-items-center px-4 py-8 text-center text-sm text-gray-600 dark:text-gray-400" role={error ? "alert" : "status"}>
          {message}
        </div>
      ) : <>
      <div className="overflow-x-auto">
        <table className="data-table api-log-table w-full text-left">
          <thead><tr>{columns.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{snapshot.entries.map(entry => <tr key={entry._id}>
              <td className="break-all"><strong>{entry.method}</strong> {entry.path || entry.route || "—"}</td>
              <td>{entry.username || (entry.userId == null ? "Chưa xác thực" : "Tài khoản không còn tên")}</td>
              <td>{entry.status ?? "Bị ngắt"}</td>
              <td>{entry.code ?? "—"}</td>
              <td className="tabular-nums">{entry.durationMs}</td>
              <td>{new Date(entry.at).toLocaleString("vi-VN")}</td>
              <td className="whitespace-nowrap font-mono" title={entry.requestId}>{entry.requestId?.slice(0, 8) || "—"}</td>
              <td>
                <button type="button" onClick={() => setSelectedEntry(entry)}
                  aria-haspopup="dialog" aria-label="Xem chi tiết lượt gọi" title="Xem chi tiết"
                  className="inline-flex size-8 items-center justify-center rounded-md text-admin-accent-800 hover:bg-study-muted dark:text-admin-accent-300">
                  <Eye size={16} aria-hidden="true" />
                </button>
              </td>
            </tr>)}</tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={snapshot?.totalPages} onChange={setPage} disabled={loading}
        summary={snapshot?.total == null ? undefined : `${snapshot.total} lượt gọi`}
        className="border-t border-study-border px-3 py-1" />
      </>}


      </div>
    </section>
    {selectedEntry && <ModalDialog aria-labelledby="api-log-detail-title" onClose={() => setSelectedEntry(null)} className="max-w-4xl p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="api-log-detail-title" className="text-base font-semibold">Chi tiết lượt gọi API</h2>
        <button type="button" autoFocus onClick={() => setSelectedEntry(null)}
          className="rounded-lg border border-study-border px-3 py-2 text-sm hover:bg-study-muted">Đóng</button>
      </div>
      <LogDetails entry={selectedEntry} />
    </ModalDialog>}
  </AdminLayout>;
}
