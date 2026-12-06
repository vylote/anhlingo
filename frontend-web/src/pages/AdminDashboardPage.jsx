import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Users } from "lucide-react";
import api from "../api/api";
import AdminLayout from "../layouts/AdminLayout";

const formatCount = new Intl.NumberFormat("vi-VN");

function MetricsPanel({ title, Icon, status, metrics, link, linkLabel }) {
  return (
    <section className="rounded-2xl border border-study-border bg-study-surface p-4 sm:p-5 dark:border-gray-700 dark:bg-gray-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Icon aria-hidden="true" className="h-5 w-5 text-admin-highlight-700 dark:text-admin-highlight-400" />
          {title}
        </h2>
        <Link to={link} className="inline-flex items-center gap-1 text-sm font-semibold text-admin-highlight-800 hover:underline dark:text-admin-highlight-300">
          {linkLabel} <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </div>
      {status === "loading" ? (
        <p role="status" className="text-sm text-gray-600 dark:text-gray-400">Đang tải số liệu…</p>
      ) : status === "error" ? (
        <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">Không thể tải số liệu.</p>
      ) : (
        <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {metrics.map(([label, count]) => (
            <div key={label} className="rounded-xl border border-data-divider bg-study-sidebar p-3 dark:bg-gray-800">
              <dt className="text-xs text-gray-600 dark:text-gray-400">{label}</dt>
              <dd className="mt-0.5 text-xl font-bold tabular-nums">{count == null ? "—" : formatCount.format(count)}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

export default function AdminDashboardPage() {
  const [accounts, setAccounts] = useState({ status: "loading" });
  const [exams, setExams] = useState({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };

    api.get("/admin/users/stats", options)
      .then(({ data }) => {
        if (!controller.signal.aborted) setAccounts({ status: "ready", data: data.result });
      })
      .catch(() => {
        if (!controller.signal.aborted) setAccounts({ status: "error" });
      });

    Promise.all([
      api.get("/admin/exams", { ...options, params: { limit: 1, examType: "TOPIC" } }),
      api.get("/admin/exams", { ...options, params: { limit: 1, examType: "PLACEMENT" } }),
    ]).then(([topic, placement]) => {
      if (!controller.signal.aborted) {
        setExams({
          status: "ready",
          topic: topic.data.result?.pagination?.total,
          placement: placement.data.result?.pagination?.total,
        });
      }
    }).catch(() => {
      if (!controller.signal.aborted) setExams({ status: "error" });
    });

    return () => controller.abort();
  }, []);

  return (
    <AdminLayout>
      <div className="mx-auto max-w-5xl space-y-4">
        <h1 className="text-xl font-bold">Tổng quan</h1>
        <MetricsPanel
          title="Tài khoản"
          Icon={Users}
          status={accounts.status}
          metrics={[
            ["Tổng tài khoản", accounts.data?.totalUsers],
            ["Học viên", accounts.data?.totalStudents],
            ["Quản trị viên", accounts.data?.totalAdmins],
            ["Đăng ký trong 7 ngày", accounts.data?.newUsersWeek],
          ]}
          link="/admin/users"
          linkLabel="Quản lý người dùng"
        />
        <MetricsPanel
          title="Kho đề thi"
          Icon={BookOpen}
          status={exams.status}
          metrics={[
            ["Đề theo chủ đề", exams.topic],
            ["Đề kiểm tra đầu vào", exams.placement],
          ]}
          link="/admin/exams"
          linkLabel="Xem danh sách đề"
        />
      </div>
    </AdminLayout>
  );
}
