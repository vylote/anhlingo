import { useState, useEffect, useCallback, useRef } from "react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
  UserCog,
  Crown,
  RefreshCw,
  GraduationCap,
  ShieldAlert,
  X,
} from "lucide-react";

import api from "../api/api";
import FilterBar from "../components/FilterBar";
import SortableTableHeader from "../components/SortableTableHeader";
import Pagination from "../components/Pagination";
import AdminLayout from "../layouts/AdminLayout";

const TIER_META = {
  BEGINNER: { label: "Cơ bản", color: "#58cc02" },
  INTERMEDIATE: { label: "Trung cấp", color: "#1cb0f6" },
  ADVANCED: { label: "Nâng cao", color: "#ce82ff" },
};

export default function AdminUsersPage() {
  const currentAdmin = useSelector((state) => state.auth.user);

  // Danh sách users & phân trang
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [{ sortBy, order }, setSort] = useState({ sortBy: "id", order: "desc" });
  const [loading, setLoading] = useState(true);
  const usersRequest = useRef(null);

  // Bộ lọc
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [tierFilter, setTierFilter] = useState("ALL");

  // Danh sách Roles hệ thống để phân quyền
  const [roles, setRoles] = useState([]);

  // Modal phân quyền
  const [selectedUserForRole, setSelectedUserForRole] = useState(null);
  const [newRoleId, setNewRoleId] = useState("");
  const [updatingRole, setUpdatingRole] = useState(false);

  // 1. Tải danh sách Roles hệ thống
  useEffect(() => {
    api
      .get("/admin/roles")
      .then((res) => setRoles(res.data?.result || []))
      .catch((err) => console.error("Không thể tải danh sách vai trò: ", err));
  }, []);

  // 3. Tải danh sách người dùng kèm bộ lọc
  const fetchUsers = useCallback(
    (pageToLoad = 1) => {
      usersRequest.current?.abort();
      const controller = new AbortController();
      usersRequest.current = controller;
      setLoading(true);
      api
        .get("/admin/users", {
          signal: controller.signal,
          params: {
            page: pageToLoad,
            limit: 10,
            sortBy,
            order,
            search: search.trim() || undefined,
            role: roleFilter !== "ALL" ? roleFilter : undefined,
            tier: tierFilter !== "ALL" ? tierFilter : undefined,
          },
        })
        .then((res) => {
          if (controller.signal.aborted) return;
          const result = res.data?.result;
          setUsers(result?.users || []);
          if (result?.pagination) {
            setPagination(result.pagination);
          }
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          toast.error(err.response?.data?.message || "Không thể tải danh sách người dùng.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    },
    [search, roleFilter, tierFilter, sortBy, order]
  );

  useEffect(() => {
    const timer = setTimeout(() => fetchUsers(1), 220);
    return () => {
      clearTimeout(timer);
      usersRequest.current?.abort();
    };
  }, [fetchUsers]);

  // Mở modal phân quyền
  const handleOpenRoleModal = (user) => {
    setSelectedUserForRole(user);
    setNewRoleId(user.role_id?.toString() || "");
  };

  // Đóng modal phân quyền
  const handleCloseRoleModal = () => {
    setSelectedUserForRole(null);
    setNewRoleId("");
    setUpdatingRole(false);
  };

  // Lưu phân quyền vai trò
  const handleSaveUserRole = async () => {
    if (!selectedUserForRole || !newRoleId) return;

    if (
      Number(selectedUserForRole.id) === Number(currentAdmin?.id) &&
      roles.find((r) => r.id.toString() === newRoleId.toString())?.code !== "ADMIN"
    ) {
      toast.error("Bạn không thể tự thu hồi quyền Quản trị viên của chính mình.");
      return;
    }

    setUpdatingRole(true);
    try {
      await api.put(`/admin/users/${selectedUserForRole.id}/role`, {
        role_id: parseInt(newRoleId, 10),
      });

      toast.success(`Đã cập nhật vai trò cho người dùng ${selectedUserForRole.username}!`);
      handleCloseRoleModal();

      // Cập nhật lại danh sách người dùng.
      fetchUsers(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || "Cập nhật vai trò thất bại.");
      setUpdatingRole(false);
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-3 text-left">
        <h1 className="sr-only">Người dùng</h1>
        <FilterBar
          search={{ label: "Tên đăng nhập hoặc email", placeholder: "Tìm tên hoặc email…", value: search, onChange: setSearch }}
          filters={[
            {
              id: "role", label: "Vai trò", value: roleFilter, onChange: setRoleFilter,
              options: [
                { value: "ALL", label: "Tất cả vai trò" },
                { value: "STUDENT", label: "Học viên" },
                { value: "ADMIN", label: "Quản trị viên" },
              ],
            },
            {
              id: "tier", label: "Trình độ", value: tierFilter, onChange: setTierFilter,
              options: [
                { value: "ALL", label: "Tất cả trình độ" },
                ...Object.entries(TIER_META).map(([value, { label }]) => ({ value, label })),
              ],
            },
          ]}
          actions={
            <button
              type="button"
              aria-label="Làm mới danh sách người dùng"
              disabled={loading}
              onClick={() => fetchUsers(pagination.page)}
              className="grid h-9 w-9 place-items-center rounded-lg border border-study-border hover:bg-study-hover disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-800"
            >
              <RefreshCw aria-hidden="true" size={16} />
            </button>
          }
          className="rounded-xl border border-study-border bg-study-sidebar p-3 dark:border-gray-700 dark:bg-gray-900"
        />

        {/* ============ 4. USER DATA TABLE ============ */}
        <div className="rounded-3xl border-2 border-study-border dark:border-gray-700 bg-study-surface dark:bg-[#18232c] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table w-full text-left border-collapse">
              <thead className="text-center">
                <tr className="bg-gray-50/75 dark:bg-gray-800/60 text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  <SortableTableHeader label="ID" active={sortBy === "id"} order={order} onSort={(next) => setSort({ sortBy: "id", order: next })} className="px-3 py-2 sm:px-4" />
                  <th scope="col" className="px-3 py-2 sm:px-4">Người dùng</th>
                  <th scope="col" className="px-4 py-2">Vai trò</th>
                  <SortableTableHeader label="Trình độ" active={sortBy === "tier"} order={order} onSort={(next) => setSort({ sortBy: "tier", order: next })} className="px-4 py-2" />
                  <SortableTableHeader label="Ngày đăng ký" active={sortBy === "created_at"} order={order} onSort={(next) => setSort({ sortBy: "created_at", order: next })} className="px-4 py-2" />
                  <th scope="col" className="px-3 py-2 sm:px-4">Phân quyền</th>
                </tr>
              </thead>

              <tbody className="text-xs sm:text-sm font-bold text-left">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-gray-400 font-semibold">
                      <div className="w-8 h-8 border-3 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      <span>Đang tải dữ liệu người dùng...</span>
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-gray-400 font-semibold">
                      Không tìm thấy người dùng nào phù hợp với bộ lọc.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = Number(u.id) === Number(currentAdmin?.id);
                    const isAdmin = u.role_code === "ADMIN";
                    const tierMeta = u.tier ? TIER_META[u.tier] : null;

                    return (
                      <tr
                        key={u.id}
                        className="hover:bg-purple-500/5 dark:hover:bg-purple-500/10 transition-colors"
                      >
                        {/* ID */}
                        <td className="py-2 px-3 sm:px-4 text-gray-600 dark:text-gray-300 font-mono text-xs">
                          {u.id}
                        </td>

                        {/* Người dùng: Avatar + Username + Email */}
                        <td className="py-2 px-3 sm:px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center text-white font-black text-sm shrink-0 shadow-xs ${
                                isAdmin
                                  ? "bg-gradient-to-br from-purple-600 to-purple-800"
                                  : "bg-gradient-to-br from-[#58cc02] to-[#46a302]"
                              }`}
                            >
                              {u.username?.[0]?.toUpperCase() || "U"}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-black text-gray-950 dark:text-white truncate">
                                  {u.username}
                                </span>
                                {isSelf && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                                    Bạn
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-gray-500 dark:text-gray-400 block truncate">
                                {u.email}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Vai trò (Role Badge) */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border ${
                              isAdmin
                                ? "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30"
                                : "bg-[#58cc02]/15 text-[#1c7400] dark:text-[#58cc02] border-[#58cc02]/30"
                            }`}
                          >
                            {isAdmin ? (
                              <Crown className="w-3.5 h-3.5 text-amber-500" />
                            ) : (
                              <GraduationCap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            )}
                            <span>{u.role_name || u.role_code}</span>
                          </span>
                        </td>

                        {/* Trình độ */}
                        <td className="py-3.5 px-4">
                          {tierMeta ? (
                            <span
                              className="px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider inline-block"
                              style={{
                                backgroundColor: `${tierMeta.color}15`,
                                color: tierMeta.color,
                                border: `1px solid ${tierMeta.color}35`,
                              }}
                            >
                              {tierMeta.label}
                            </span>
                          ) : (
                            <span className="text-gray-400 text-xs font-semibold">Chưa test</span>
                          )}
                        </td>

                        {/* Ngày tạo */}
                        <td className="py-3.5 px-4 text-xs text-gray-500 dark:text-gray-400 font-medium whitespace-nowrap">
                          {u.created_at
                            ? new Date(u.created_at).toLocaleDateString("vi-VN", {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric",
                              })
                            : "–"}
                        </td>

                        {/* Hành động: Phân quyền / Đổi vai trò */}
                        <td className="py-2 px-3 sm:px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleOpenRoleModal(u)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold text-xs bg-gray-100 hover:bg-purple-600 dark:bg-gray-800 dark:hover:bg-purple-600 text-gray-700 hover:text-white dark:text-gray-200 dark:hover:text-white border border-study-border dark:border-gray-700 hover:border-purple-600 transition-all cursor-pointer shadow-2xs active:scale-95"
                          >
                            <UserCog className="w-3.5 h-3.5" />
                            <span>Đổi vai trò</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onChange={fetchUsers}
            disabled={loading}
            maxButtons={3}
            summary={`${pagination.total} người dùng`}
            className="border-t border-study-border px-4 py-2 dark:border-gray-700"
          />
        </div>

        {/* ============ 5. ROLE ASSIGNMENT MODAL ============ */}
        {selectedUserForRole && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn"
            onClick={handleCloseRoleModal}
          >
            <div
              className="relative max-w-sm w-full max-h-[90dvh] overflow-y-auto rounded-2xl border border-study-border dark:border-gray-700 bg-study-surface dark:bg-[#18232c] p-4 shadow-2xl text-left"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={handleCloseRoleModal}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center text-gray-500 dark:text-gray-300 font-black text-sm cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Modal Header */}
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-lg bg-purple-500/15 text-purple-700 dark:text-purple-400 flex items-center justify-center shrink-0">
                  <UserCog className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-gray-900 dark:text-white leading-tight">
                    Phân quyền vai trò
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Thay đổi quyền hạn cho tài khoản{" "}
                    <strong className="text-gray-900 dark:text-white">
                      {selectedUserForRole.username}
                    </strong>
                  </p>
                </div>
              </div>

              {/* Current User Info Box */}
              <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 mb-4 text-xs font-bold text-gray-600 dark:text-gray-300 space-y-1">
                <div>
                  <span className="text-gray-400">ID tài khoản:</span> {selectedUserForRole.id}
                </div>
                <div>
                  <span className="text-gray-400">Email:</span> {selectedUserForRole.email}
                </div>
                <div>
                  <span className="text-gray-400">Vai trò hiện tại:</span>{" "}
                  <span className="text-purple-600 dark:text-purple-400 font-black">
                    {selectedUserForRole.role_name} ({selectedUserForRole.role_code})
                  </span>
                </div>
              </div>

              {/* Self-Demote Warning */}
              {Number(selectedUserForRole.id) === Number(currentAdmin?.id) && (
                <div className="flex items-start gap-2 p-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs font-bold mb-4">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Đây là tài khoản của bạn. Để bảo mật hệ thống, bạn không thể thu hồi quyền ADMIN của chính mình.
                  </span>
                </div>
              )}

              <fieldset className="mb-4 space-y-1.5" disabled={updatingRole}>
                <legend className="mb-2 text-xs font-semibold text-gray-600 dark:text-gray-300">Vai trò mới</legend>
                {roles.map((role) => (
                  <label key={role.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-study-border px-3 py-2 text-sm has-checked:border-violet-600 has-checked:bg-violet-500/10 dark:border-gray-700">
                    <input
                      type="radio"
                      name="new-role"
                      checked={String(newRoleId) === String(role.id)}
                      onChange={() => setNewRoleId(String(role.id))}
                      className="accent-violet-700"
                    />
                    <span className="min-w-0">
                      <span className="block font-semibold">{role.name}</span>
                      {role.description && <span className="block text-xs text-gray-600 dark:text-gray-400">{role.description}</span>}
                    </span>
                  </label>
                ))}
              </fieldset>

              {/* Action Buttons */}
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleCloseRoleModal}
                  className="flex-1 py-3 rounded-2xl border-2 border-study-border dark:border-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 font-black text-xs uppercase tracking-wider transition-all cursor-pointer text-gray-700 dark:text-gray-300 active:scale-95"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={updatingRole || newRoleId === selectedUserForRole.role_id?.toString()}
                  onClick={handleSaveUserRole}
                  className="flex-1 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-purple-600/30 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {updatingRole ? "Đang lưu..." : "Lưu vai trò"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
