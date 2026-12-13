import FilterBar from "../components/FilterBar";
import { ADMIN_SECTION_CLASS, ADMIN_VALUE_CLASS, ADMIN_TABLE_HEAD_CLASS } from "../constants/admin-ui";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { BookOpen, GraduationCap, Layers, Settings } from "lucide-react";
import api from "../api/api";
import AdminLayout from "../layouts/AdminLayout";
const GROUP_ICONS = {
  DICTIONARY: <BookOpen className="w-4 h-4 text-admin-accent-600 dark:text-admin-accent-400" />,
  LEARNING: <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
  TESTING: <GraduationCap className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
  SYSTEM: <Settings className="w-4 h-4 text-amber-600 dark:text-amber-400" />
};
export default function AdminPermissionsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [groups, setGroups] = useState([]);
  const [initialRolePerms, setInitialRolePerms] = useState({});
  const [currentRolePerms, setCurrentRolePerms] = useState({});
  const [permissionSearch, setPermissionSearch] = useState("");
  const [permissionState, setPermissionState] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/admin/role-permissions", {
      signal: controller.signal
    }).then(res => {
      if (controller.signal.aborted) return;
      const data = res.data?.result || {};
      setRoles(data.roles || []);
      setPermissions(data.permissions || []);
      setGroups(data.groups || []);
      const map = data.rolePermissions || {};
      setInitialRolePerms(map);
      const setsMap = {};
      for (const [rId, pIds] of Object.entries(map)) {
        setsMap[rId] = new Set(pIds);
      }
      setCurrentRolePerms(setsMap);
      setSelectedRoleId(data.roles?.[0]?.id ?? null);
    }).catch(() => {
      if (!controller.signal.aborted) toast.error("Không thể tải ma trận phân quyền.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, []);
  const selectedRole = roles.find(r => r.id === selectedRoleId);
  const activeSet = currentRolePerms[selectedRoleId] || new Set();
  const originalList = initialRolePerms[selectedRoleId] || [];
  const hasChanges = (() => {
    if (!selectedRoleId) return false;
    const origSet = new Set(originalList);
    if (activeSet.size !== origSet.size) return true;
    for (const id of activeSet) {
      if (!origSet.has(id)) return true;
    }
    return false;
  })();
  const handleTogglePermission = permId => {
    if (!selectedRoleId) return;
    setCurrentRolePerms(prev => {
      const prevSet = prev[selectedRoleId] || new Set();
      const newSet = new Set(prevSet);
      if (newSet.has(permId)) {
        newSet.delete(permId);
      } else {
        newSet.add(permId);
      }
      return {
        ...prev,
        [selectedRoleId]: newSet
      };
    });
  };
  const handleSelectAll = () => {
    if (!selectedRoleId) return;
    const allIds = new Set(permissions.map(p => p.id));
    setCurrentRolePerms(prev => ({
      ...prev,
      [selectedRoleId]: allIds
    }));
  };
  const handleDeselectAll = () => {
    if (!selectedRoleId) return;
    setCurrentRolePerms(prev => ({
      ...prev,
      [selectedRoleId]: new Set()
    }));
  };
  const handleResetCurrent = () => {
    if (!selectedRoleId) return;
    setCurrentRolePerms(prev => ({
      ...prev,
      [selectedRoleId]: new Set(originalList)
    }));
    toast.success("Đã hoàn tác thay đổi về cấu hình ban đầu.");
  };
  const handleSave = async () => {
    if (!selectedRoleId) return;
    if (selectedRole?.code === "ADMIN" && activeSet.size === 0) {
      toast.error("Vai trò ADMIN cần giữ lại các quyền quản trị cơ bản.");
      return;
    }
    try {
      setSaving(true);
      const permIds = Array.from(activeSet);
      await api.put(`/admin/role-permissions/${selectedRoleId}`, {
        permissionIds: permIds
      });
      toast.success(`Cập nhật phân quyền cho vai trò "${selectedRole?.name}" thành công!`);
      setInitialRolePerms(prev => ({
        ...prev,
        [selectedRoleId]: permIds
      }));
    } catch (err) {
      const msg = err.response?.data?.message || "Lỗi khi lưu phân quyền vai trò.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };
  const controlClass = "rounded-lg border border-study-border bg-study-surface px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-admin-accent-600 disabled:opacity-50 border-study-border admin-field-surface";
  function _resolveValue() {
    if (loading) {
      return <output className="text-sm text-gray-600 dark:text-gray-400">Đang tải quyền…</output>;
    }
    if (!selectedRole) {
      return <p className="text-sm text-gray-600 dark:text-gray-400">Chưa có vai trò để cấu hình.</p>;
    }
    const query = permissionSearch.trim().toLocaleLowerCase("vi-VN");
    const visiblePermissions = permissions.filter(permission =>
      (!query || permission.name.toLocaleLowerCase("vi-VN").includes(query)) &&
      (!permissionState || activeSet.has(permission.id) === (permissionState === "enabled"))
    );
    return <>

            <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-study-border bg-study-surface p-3 border-study-border admin-field-surface">
              <div className="flex flex-wrap items-end gap-2">
                <label className="grid gap-1 text-xs font-semibold">
                  Vai trò
                  <select className={controlClass} value={selectedRoleId} disabled={saving}
                    onChange={event => {
                      const role = roles.find(item => String(item.id) === event.target.value);
                      if (role) setSelectedRoleId(role.id);
                    }}>
                    {roles.map(role => {
                      const saved = initialRolePerms[role.id] ?? [];
                      const current = currentRolePerms[role.id] ?? new Set();
                      const changed = current.size !== saved.length || saved.some(id => !current.has(id));
                      return <option key={role.id} value={role.id}>{role.name}{changed && " · Chưa lưu"}</option>;
                    })}
                  </select>
                </label>
                <button type="button" onClick={handleSelectAll} disabled={saving} className={controlClass}>Chọn tất cả</button>
                <button type="button" onClick={handleDeselectAll} disabled={saving} className={controlClass}>Bỏ chọn tất cả</button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-xs ${ADMIN_VALUE_CLASS}`}>{activeSet.size}/{permissions.length} quyền</span>
                {hasChanges && <button type="button" onClick={handleResetCurrent} disabled={saving} className={controlClass}>Hoàn tác</button>}
                <button type="button" onClick={handleSave} disabled={saving || !hasChanges} className="rounded-lg bg-admin-accent-700 px-3 py-2 text-sm font-semibold text-white hover:bg-admin-accent-800 focus-visible:outline-2 focus-visible:outline-admin-accent-600 disabled:opacity-50">
                  {saving ? "Đang lưu…" : "Lưu thay đổi"}
                </button>
              </div>
            </div>

            <FilterBar labeled search={{ label: "Tên quyền", placeholder: "Tìm quyền…", value: permissionSearch, onChange: setPermissionSearch }}
              filters={[{ id: "permission-state", label: "Trạng thái quyền", value: permissionState, onChange: setPermissionState,
                options: [{ value: "", label: "Tất cả quyền" }, { value: "enabled", label: "Đã cấp" }, { value: "disabled", label: "Chưa cấp" }] }]} />
            {!visiblePermissions.length && <p className="admin-empty">Không có quyền phù hợp.</p>}
            <div className="grid items-start gap-3 lg:grid-cols-2">
              {groups.map(group => {
          const groupPermissions = visiblePermissions.filter(permission => permission.groupKey === group.key);
          if (!groupPermissions.length) return null;
          const enabledCount = groupPermissions.filter(({
            id
          }) => activeSet.has(id)).length;
          return <section key={group.key} className={`${ADMIN_SECTION_CLASS} rounded-xl border border-study-border bg-study-surface border-study-border admin-card-surface`}>
                    <div className={`${ADMIN_TABLE_HEAD_CLASS} flex items-center justify-between gap-2 border-b border-study-border px-3 py-2 border-study-border`}>
                      <h2 className="flex items-center gap-2 text-sm font-semibold">
                        {GROUP_ICONS[group.key] || <Layers aria-hidden="true" size={16} />}
                        {group.name}
                      </h2>
                      <span className={`text-xs ${ADMIN_VALUE_CLASS}`}>{enabledCount}/{groupPermissions.length}</span>
                    </div>
                    <ul className="data-list">
                      {groupPermissions.map(permission => <li key={permission.id}>
                          <label className={`flex cursor-pointer items-start gap-2.5 px-3 py-2 hover:bg-study-hover/45 dark:hover:bg-gray-800 ${activeSet.has(permission.id) ? "bg-study-muted/40" : ""}`}>
                            <input type="checkbox" checked={activeSet.has(permission.id)} onChange={() => handleTogglePermission(permission.id)} disabled={saving} className="mt-0.5 h-4 w-4 shrink-0 accent-admin-accent-700 focus-visible:outline-2 focus-visible:outline-admin-accent-600" />
                            <span className="min-w-0">
                              <span className="block text-sm font-medium">{permission.name}</span>
                              {permission.description && <span className="block text-xs text-gray-600 dark:text-gray-400">{permission.description}</span>}
                            </span>
                          </label>
                        </li>)}
                    </ul>
                  </section>;
        })}
            </div>
          </>;
  }
  return <AdminLayout>
      <div className="space-y-4 pb-8">

        {_resolveValue()}
      </div>
    </AdminLayout>;
}
