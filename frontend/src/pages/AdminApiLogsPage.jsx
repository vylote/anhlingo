import FilterBar from "../components/FilterBar";
import { useEffect, useState } from "react";
import api from "../api/api";
import Pagination from "../components/Pagination";
import AdminLayout from "../layouts/AdminLayout";

const columns = ["Request ID", "Thời điểm gọi", "Người gọi", "API", "HTTP", "Mã ứng dụng", "Thời gian (ms)"];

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
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [method, setMethod] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api.get("/admin/api-logs", { params: { page, search: appliedSearch, method, status }, signal: controller.signal })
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
  }, [page, revision, appliedSearch, method, status]);

  const message = error || (loading ? "Đang tải nhật ký…" :
    snapshot?.status === "disabled" ? "Chưa bật ghi nhật ký MongoDB." :
    snapshot?.status === "unavailable" ? "Chưa kết nối được MongoDB." :
    !snapshot?.entries.length ? "Không có lượt gọi trên trang này." : "");

  const selectedEntry = !message && (snapshot.entries.find(entry => entry._id === selectedId) || snapshot.entries[0]);

  return <AdminLayout>
    <div className="flex flex-wrap items-center justify-between gap-3 pb-2">
      <h1 className="admin-page-title">Nhật ký API</h1>
      <button type="button" className="admin-primary-button rounded-lg px-4 py-2" disabled={loading}
        onClick={() => { setPage(1); setRevision(value => value + 1); }}>Làm mới</button>
    </div>
    <section className="grid gap-3" aria-label="Lượt gọi API" aria-busy={loading}>
      <FilterBar
        className="api-log-filters"
        search={{ label: "Username, API hoặc mã truy vết", placeholder: "Tìm username, API hoặc mã truy vết", value: search, onChange: setSearch, maxLength: 120 }}
        onSubmit={() => { setPage(1); setAppliedSearch(search.trim()); }}
        filters={[
          {
            id: "method", label: "Phương thức HTTP", value: method,
            onChange: value => { setPage(1); setMethod(value); },
            options: [{ value: "", label: "Mọi phương thức" }, ...["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"].map(value => ({ value, label: value }))],
          },
          {
            id: "status", label: "Trạng thái HTTP", value: status,
            onChange: value => { setPage(1); setStatus(value); },
            options: [{ value: "", label: "Mọi trạng thái" }, ...["1xx", "2xx", "3xx", "4xx", "5xx"].map(value => ({ value, label: value })), { value: "aborted", label: "Bị ngắt" }],
          },
        ]}
      />
      {selectedEntry && <LogDetails entry={selectedEntry} />}
      <div className="admin-panel">
      <Pagination page={page} totalPages={snapshot?.totalPages} onChange={setPage} disabled={loading}
        summary={snapshot?.total == null ? undefined : `${snapshot.total} lượt gọi`}
        className="border-b border-study-border px-3 py-1" />
      <div className="overflow-x-auto">
        <table className="data-table api-log-table w-full text-left">
          <thead><tr>{columns.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{message ? <tr><td colSpan={columns.length} role="status">{message}</td></tr> :
            snapshot.entries.map(entry => <tr key={entry._id} className={entry._id === selectedEntry?._id ? "bg-study-muted" : ""}>
              <td><button type="button" onClick={() => setSelectedId(entry._id)}
                aria-label={`Xem chi tiết lượt gọi ${entry.requestId || entry._id}`}
                aria-pressed={entry._id === selectedEntry?._id}
                className="whitespace-nowrap font-mono text-admin-accent-800 hover:underline dark:text-admin-accent-300">
                {entry.requestId?.slice(0, 8) || "Xem chi tiết"}
              </button></td>
              <td>{new Date(entry.at).toLocaleString("vi-VN")}</td>
              <td>{entry.username || (entry.userId == null ? "Chưa xác thực" : "Tài khoản không còn tên")}</td>
              <td className="break-all"><strong>{entry.method}</strong> {entry.path || entry.route || "—"}</td>
              <td>{entry.status ?? "Bị ngắt"}</td>
              <td>{entry.code ?? "—"}</td>
              <td className="tabular-nums">{entry.durationMs}</td>
            </tr>)}</tbody>
        </table>
      </div>

      </div>
    </section>
  </AdminLayout>;
}
