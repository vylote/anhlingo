import ModalDialog from "../components/ModalDialog";
import defaultSettings from "../../../shared/default-settings.json";
import flashcardPolicy from "../../../shared/flashcard-policy.json";
import FilterBar from "../components/FilterBar";
import { ADMIN_SECTION_CLASS } from "../constants/admin-ui";
import { SETTING_GROUP_ORDER, getSettingSections } from "../constants/settings-layout";
import { useState, useEffect, useMemo } from "react";
import toast from "react-hot-toast";
import { SlidersHorizontal, RotateCw, RotateCcw, Save, AlertTriangle, GraduationCap, Sparkles, Shield, Clock, BookOpen, Info, Award } from "lucide-react";
import api from "../api/api";
import AdminLayout from "../layouts/AdminLayout";
const xpDefaults = Object.fromEntries(defaultSettings.filter(item => item.group_name === "XP").map(item => [item.key, Number(item.value)]));

const GROUP_META = {
  XP: {
    title: "Điểm kinh nghiệm (XP)",
    desc: "Phần thưởng cho bài học, bài thi và từ vựng thành thạo.",
    icon: Award,
  },
  LEARNING: {
    title: "Học tập và lộ trình",
    desc: "Số từ mỗi bài, mục tiêu ôn tập và trọng số thành thạo.",
    icon: GraduationCap,
  },
  PLACEMENT: {
    title: "Xếp lớp đầu vào",
    desc: "Ngưỡng điểm xếp trình độ sau bài kiểm tra đầu vào.",
    icon: BookOpen,
  },
  EXAM: {
    title: "Thời gian làm bài",
    desc: "Khoảng đệm độ trễ mạng khi máy chủ kiểm tra thời gian nộp bài.",
    icon: Clock,
  },
  SYSTEM: {
    title: "Hệ thống",
    desc: "Bật/tắt chế độ bảo trì toàn hệ thống hoặc tạm khóa đăng ký thành viên mới.",
    icon: Shield,
  },
  AI: {
    title: "Trí tuệ nhân tạo",
    desc: "Cho phép dùng AI để sinh câu hỏi.",
    icon: Sparkles,
  }
};
export default function AdminSettingsPage() {
  const [showXpRules, setShowXpRules] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [originalSettings, setOriginalSettings] = useState({});
  const [formValues, setFormValues] = useState({});
  const [settingsList, setSettingsList] = useState([]);
  const [settingsSearch, setSettingsSearch] = useState("");
  const [activeTab, setActiveTab] = useState("ALL");
  const [showResetModal, setShowResetModal] = useState(false);
  const fetchSettings = () => api.get("/admin/settings").then(res => {
    const list = res.data?.result?.settings || [];
    const initialMap = Object.fromEntries(list.map(item => [item.key, item.value]));
    setSettingsList(list);
    setOriginalSettings(initialMap);
    setFormValues(initialMap);
  }).catch(err => {
    console.error("Lỗi khi tải cấu hình:", err);
    toast.error(err.response?.data?.message || "Không thể tải cấu hình hệ thống.");
  }).finally(() => setLoading(false));
  useEffect(() => {
    fetchSettings();
  }, []);
  const changedKeys = useMemo(() => {
    const changed = [];
    Object.keys(formValues).forEach(key => {
      if (String(formValues[key]) !== String(originalSettings[key])) {
        changed.push(key);
      }
    });
    return changed;
  }, [formValues, originalSettings]);
  const hasChanges = changedKeys.length > 0;
  const handleChange = (key, value) => {
    setFormValues(prev => ({
      ...prev,
      [key]: value
    }));
  };
  const handleUndo = () => {
    setFormValues({
      ...originalSettings
    });
    toast.success("Đã hoàn tác toàn bộ thay đổi chưa lưu.");
  };
  const handleSave = async () => {
    if (!hasChanges) return;
    try {
      setSaving(true);
      const payload = {};
      changedKeys.forEach(key => {
        payload[key] = formValues[key];
      });
      const res = await api.put("/admin/settings", {
        settings: payload
      });
      const data = res.data?.result || {};
      const list = data.settings || [];
      const newMap = {};
      list.forEach(item => {
        newMap[item.key] = item.value;
      });
      setSettingsList(list);
      setOriginalSettings(newMap);
      setFormValues(newMap);
      toast.success(res.data?.message || `Cập nhật thành công ${changedKeys.length} cấu hình hệ thống!`);
    } catch (err) {
      console.error("Lỗi lưu cấu hình:", err);
      toast.error(err.response?.data?.message || "Lỗi khi lưu cấu hình.");
    } finally {
      setSaving(false);
    }
  };
  const handleResetDefaults = async () => {
    try {
      setResetting(true);
      const res = await api.post("/admin/settings/reset");
      const data = res.data?.result || {};
      const list = data.settings || [];
      const newMap = {};
      list.forEach(item => {
        newMap[item.key] = item.value;
      });
      setSettingsList(list);
      setOriginalSettings(newMap);
      setFormValues(newMap);
      setShowResetModal(false);
      toast.success("Đã khôi phục toàn bộ cấu hình về giá trị mặc định chuẩn!");
    } catch (err) {
      console.error("Lỗi khôi phục cấu hình:", err);
      toast.error(err.response?.data?.message || "Lỗi khi khôi phục cấu hình.");
    } finally {
      setResetting(false);
    }
  };
  const filteredSettings = useMemo(() => {
    const query = settingsSearch.trim().toLocaleLowerCase("vi-VN");
    return settingsList.filter(item =>
      (activeTab === "ALL" || item.groupName === activeTab) &&
      (!query || item.label.toLocaleLowerCase("vi-VN").includes(query))
    );
  }, [settingsList, activeTab, settingsSearch]);
  const groupedList = useMemo(() => {
    const groups = {};
    filteredSettings.forEach(item => {
      if (!groups[item.groupName]) {
        groups[item.groupName] = [];
      }
      groups[item.groupName].push(item);
    });
    return Object.fromEntries(Object.entries(groups).sort(([a], [b]) => {
      const first = SETTING_GROUP_ORDER.indexOf(a);
      const second = SETTING_GROUP_ORDER.indexOf(b);
      return (first < 0 ? SETTING_GROUP_ORDER.length : first) - (second < 0 ? SETTING_GROUP_ORDER.length : second);
    }));
  }, [filteredSettings]);
  const xp = { ...xpDefaults, ...Object.fromEntries(settingsList.filter(item => item.groupName === "XP").map(item => [item.key, item.value])) };
  const masteryWeights = useMemo(() => {
    const v = Number.parseFloat(formValues["learning.vocab_weight"]) || 0;
    const e = Number.parseFloat(formValues["learning.exam_weight"]) || 0;
    const l = Number.parseFloat(formValues["learning.lesson_weight"]) || 0;
    const sum = v + e + l;
    return {
      vocab: v,
      exam: e,
      lesson: l,
      sum: Math.round(sum * 100) / 100,
      isValid: Math.abs(sum - 1.0) < 0.01
    };
  }, [formValues]);
  function _resolveValue() {
    if (loading) {
      return <div className="py-20 flex flex-col items-center justify-center gap-3">
                <div className="w-10 h-10 border-4 border-admin-accent-600 border-t-transparent rounded-full animate-spin" />
                <p className="text-xs font-semibold text-gray-500">
                  Đang tải danh sách cấu hình hệ thống...
                </p>
              </div>;
    }
    if (Object.keys(groupedList).length === 0) {
      return <div className="py-16 text-center text-gray-500 font-bold">
                Không tìm thấy thông số nào trong nhóm này.
              </div>;
    }
    return <div className={`flex min-h-0 flex-col gap-4 ${activeTab === "ALL" ? "" : "h-full"}`}>
                {Object.entries(groupedList).map(([grpKey, items]) => {
        const meta = GROUP_META[grpKey] || {
          title: grpKey,
          desc: "",
          icon: SlidersHorizontal,
        };
        const GroupIcon = meta.icon;
        return <div key={grpKey} className={`${ADMIN_SECTION_CLASS} p-3 sm:p-4 rounded-2xl bg-study-surface admin-card-surface border border-study-border flex min-h-0 flex-col gap-3 ${activeTab === "ALL" ? "" : "max-h-full"}`}>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between shrink-0 gap-2 pb-2 border-b border-study-muted border-study-border/60">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-admin-accent-500/15 text-admin-accent-700 dark:text-admin-accent-400 flex items-center justify-center font-semibold shrink-0">
                            <GroupIcon aria-hidden="true" className="w-4 h-4" />
                          </div>
                          <div>
                            <h2 className="text-base font-semibold text-gray-950 dark:text-white tracking-tight">
                              {meta.title}
                            </h2>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5 font-medium">
                              {meta.desc}
                            </p>
                          </div>
                        </div>
                      </div>


                      <div className={`flex flex-col gap-3 ${activeTab !== "ALL" ? "admin-settings-scroll" : ""}`}
                        role="region" aria-label={`Thông số ${meta.title}`} tabIndex={activeTab !== "ALL" ? 0 : undefined}>
                      {grpKey === "LEARNING" && <div className="p-3 rounded-xl bg-study-sidebar admin-field-surface border border-study-border flex flex-col gap-2.5">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                              <Info className="w-4 h-4 text-admin-accent-600 dark:text-admin-accent-400" />
                              <span>Trọng số thành thạo</span>
                            </span>
                            <span className={`px-2 py-0.5 rounded-lg text-xs font-semibold ${masteryWeights.isValid ? "bg-emerald-500/20 text-emerald-800 dark:text-emerald-400" : "bg-rose-500/20 text-rose-800 dark:text-rose-400"}`}>
                              Tổng: {Math.round(masteryWeights.sum * 100)}%{" "}
                              {!masteryWeights.isValid && " — Cần bằng 100%"}
                            </span>
                          </div>


                          <div className="w-full h-2 rounded-full bg-study-border dark:bg-gray-700 overflow-hidden flex">
                            <div style={{
                width: `${Math.max(0, Math.min(100, masteryWeights.vocab / (masteryWeights.sum || 1) * 100))}%`
              }} className="h-full bg-blue-500 transition-all duration-300" title={`Từ vựng: ${Math.round(masteryWeights.vocab * 100)}%`} />
                            <div style={{
                width: `${Math.max(0, Math.min(100, masteryWeights.exam / (masteryWeights.sum || 1) * 100))}%`
              }} className="h-full bg-admin-accent-500 transition-all duration-300" title={`Bài thi: ${Math.round(masteryWeights.exam * 100)}%`} />
                            <div style={{
                width: `${Math.max(0, Math.min(100, masteryWeights.lesson / (masteryWeights.sum || 1) * 100))}%`
              }} className="h-full bg-emerald-500 transition-all duration-300" title={`Bài học: ${Math.round(masteryWeights.lesson * 100)}%`} />
                          </div>

                          <div className="flex items-center gap-4 text-[11px] font-bold text-gray-600 dark:text-gray-400 flex-wrap">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
                              Từ vựng ({Math.round(masteryWeights.vocab * 100)}%)
                            </span>
                            <span className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-admin-accent-500 inline-block" />
                              Bài thi ({Math.round(masteryWeights.exam * 100)}%)
                            </span>
                            <span className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                              Bài thực hành ({Math.round(masteryWeights.lesson * 100)}%)
                            </span>
                          </div>
                        </div>}


                      <div className="flex flex-col gap-4">
                        {getSettingSections(grpKey, items).map(section => <section key={section.title || grpKey} aria-label={section.title || meta.title} className="flex flex-col gap-2">
                          {section.title && <h3 className="text-xs font-semibold text-gray-600 dark:text-gray-400">{section.title}</h3>}
                          {section.items.map(item => {
              const currentValue = formValues[item.key] ?? item.value;
              const isModified = String(currentValue) !== String(originalSettings[item.key]);
              function _resolveValue2() {
                if (item.dataType === "boolean") {
                  return <div className="flex items-center gap-2.5 shrink-0">
                                    <span className={`text-xs font-semibold ${currentValue ? "text-emerald-700 dark:text-emerald-400" : "text-gray-600 dark:text-gray-400"}`}>
                                      {currentValue ? "Đang bật" : "Đang tắt"}
                                    </span>
                                    <button type="button" role="switch" aria-checked={Boolean(currentValue)} aria-label={item.label} onClick={() => handleChange(item.key, !currentValue)} className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${currentValue ? "bg-emerald-600" : "bg-gray-300 dark:bg-gray-700"}`}>
                                      <span className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-study-surface shadow-md ring-0 transition duration-200 ease-in-out ${currentValue ? "translate-x-6" : "translate-x-0"}`} />
                                    </button>
                                  </div>;
                }
                if (item.dataType === "number") {
                  return <input type="number" inputMode="decimal" aria-label={item.label} step={item.key.includes("weight") || item.key.includes("max") ? "0.05" : "1"} value={currentValue} onChange={e => handleChange(item.key, Number.parseFloat(e.target.value) || 0)} className="w-24 px-3 py-1.5 rounded-xl border border-study-border bg-study-surface admin-field-surface text-admin-accent-800 dark:text-admin-accent-300 font-semibold text-right text-sm focus:outline-hidden focus:border-admin-accent-600 transition-all [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />;
                }
                return <input type="text" aria-label={item.label} value={currentValue} onChange={e => handleChange(item.key, e.target.value)} className="w-48 px-3 py-1.5 rounded-xl border border-study-border bg-study-surface admin-field-surface text-admin-accent-800 dark:text-admin-accent-300 font-medium text-xs focus:outline-hidden focus:border-admin-accent-600 transition-all" />;
              }
              return <div key={item.key} className={`px-3 py-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 ${isModified ? "bg-admin-accent-50/50 dark:bg-admin-accent-950/20 border-admin-accent-400 dark:border-admin-accent-600/70" : "bg-study-surface admin-field-surface border-data-divider"}`}>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-gray-950 dark:text-white leading-snug">{item.label}</h3>
                      {isModified && <span className="shrink-0 text-[10px] font-semibold text-admin-accent-700 dark:text-admin-accent-400">Đã sửa</span>}
                    </div>
                    <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400 leading-normal">{item.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center justify-end sm:min-w-36">{_resolveValue2()}</div>
                </div>;
            })}
                        </section>)}
                      </div>
                      </div>
                    </div>;
      })}
              </div>;
  }
  return <AdminLayout fullWidth contained>
      <div className="admin-settings-layout grid min-h-0 gap-4 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Nhóm cấu hình" className="admin-panel flex gap-1 overflow-x-auto p-2 lg:max-h-full lg:self-start lg:flex-col lg:overflow-y-auto">
          {[["ALL", { title: "Tất cả", icon: SlidersHorizontal }], ...Object.entries(GROUP_META)].map(([key, { title, icon: Icon }]) =>
            <button key={key} type="button" aria-pressed={activeTab === key} onClick={() => setActiveTab(key)}
              className={`flex shrink-0 items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm ${activeTab === key
                ? "border-admin-accent-500/30 bg-admin-accent-500/10 font-semibold text-admin-accent-800 dark:text-admin-accent-300"
                : "border-transparent text-gray-700 hover:bg-study-hover dark:text-gray-300"}`}>
              <Icon size={16} aria-hidden="true" />
              {title}
            </button>
          )}
        </nav>
        <div className="flex min-h-0 min-w-0 flex-col gap-4">
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <FilterBar className="settings-search min-w-0 flex-1 basis-64" search={{ label: "Tên cấu hình", placeholder: "Tìm cấu hình…", value: settingsSearch, onChange: setSettingsSearch }} />
          <div className="flex items-center gap-2.5 flex-wrap">
            <button type="button" onClick={() => {
            setLoading(true);
            fetchSettings();
          }} disabled={loading || saving} className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border border-study-border bg-study-surface admin-field-surface text-gray-700 dark:text-gray-300 font-semibold text-xs hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer shadow-2xs active:scale-95 disabled:opacity-50" title="Làm mới" aria-label="Làm mới">
              <RotateCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>

            <button type="button" onClick={() => setShowResetModal(true)} disabled={loading || saving} className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border border-rose-300 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 font-semibold text-xs hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-all cursor-pointer shadow-2xs active:scale-95 disabled:opacity-50">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Khôi phục chuẩn</span>
            </button>

            {hasChanges && <div className="flex items-center gap-2 animate-in fade-in">
                <button type="button" onClick={handleUndo} disabled={saving} className="px-3.5 py-2.5 rounded-2xl border border-gray-300 border-study-border bg-study-surface admin-field-surface text-gray-700 dark:text-gray-300 font-semibold text-xs hover:bg-black/5 transition-all cursor-pointer shadow-2xs">
                  Hoàn tác
                </button>

                <button type="button" onClick={handleSave} disabled={saving} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-admin-accent-600 hover:bg-admin-accent-700 text-white font-semibold text-xs shadow-md shadow-admin-accent-600/30 transition-all cursor-pointer active:scale-95 disabled:opacity-50">
                  <Save className={`w-3.5 h-3.5 ${saving ? "animate-spin" : ""}`} />
                  <span>Lưu {changedKeys.length} thay đổi</span>
                </button>
              </div>}
          </div>
        </div>


        {(activeTab === "ALL" || activeTab === "XP") && <button type="button" onClick={() => setShowXpRules(true)}
          className="inline-flex w-fit items-center gap-2 rounded-lg border border-study-border px-3 py-2 text-sm hover:bg-study-hover">
          <Info size={16} aria-hidden="true" /> Quy tắc tính điểm
        </button>}
        {showXpRules && <ModalDialog aria-labelledby="xp-rules-title" className="max-w-lg p-5" onClose={() => setShowXpRules(false)}>
          <h2 id="xp-rules-title" className="mb-3 text-lg font-semibold">Quy tắc tính điểm đang áp dụng</h2>
          <ul className="space-y-3 text-sm">
            <li><strong>Bài học.</strong> Khi hoàn thành học từ, trắc nghiệm và phát âm, nhận {xp["xp.lesson_base"]} XP. Điểm chung là trung bình của trắc nghiệm và phát âm. Học từ không có điểm riêng. Từ {xp["xp.lesson_threshold"]}% trở lên nhận thêm {xp["xp.lesson_bonus"]} XP.</li>
            <li><strong>Bài thi.</strong> Lấy điểm trên thang 10 nhân {xp["xp.exam_multiplier"]} rồi làm tròn. Mỗi lượt nộp được ít nhất {xp["xp.exam_minimum"]} XP.</li>
            <li><strong>Flashcard.</strong> Nhớ được {flashcardPolicy.masteryRepetitions} lượt ôn hợp lệ liên tiếp để đạt thành thạo. Lần đầu thành thạo mỗi từ được {xp["xp.flashcard_mastery"]} XP.</li>
            <li><strong>Cấp độ và hạng tuần.</strong> Cứ {xp["xp.per_level"]} XP tổng thì tăng một cấp. Xếp hạng tuần dùng XP tính từ thứ Hai theo UTC. Bằng XP thì xét số ngày học được ghi nhận trong tuần.</li>
          </ul>
          <button type="button" className="mt-4 rounded-lg border border-study-border px-3 py-2" onClick={() => setShowXpRules(false)}>Đóng</button>
        </ModalDialog>}
        <div className={activeTab === "ALL" ? "admin-settings-scroll" : "min-h-0 flex-1"}
          role={activeTab === "ALL" ? "region" : undefined} aria-label={activeTab === "ALL" ? "Tất cả cấu hình" : undefined}
          tabIndex={activeTab === "ALL" ? 0 : undefined} key={activeTab}>
          {_resolveValue()}
        </div>
        </div>

        {showResetModal && <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
            <div className="w-full max-w-md rounded-3xl bg-study-surface admin-field-surface border border-study-border p-6 shadow-2xl flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center font-semibold shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-gray-950 dark:text-white">
                    Khôi phục cấu hình chuẩn?
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Thao tác này sẽ thiết lập lại toàn bộ {settingsList.length} thông số về giá trị mặc định ban đầu của hệ thống.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#faf7f0] admin-field-surface text-xs font-medium text-gray-700 dark:text-gray-300 border border-study-muted border-study-border/60 leading-relaxed">
                • Trọng số học tập sẽ về: Từ vựng (50%), Bài thi (25%), Bài học (25%).<br />
                • Ngưỡng mở khóa: 60%.<br />
                • Mốc xếp lớp: Beginner &lt; 5.0, Intermediate &lt; 8.0.<br />
                • Chế độ bảo trì sẽ được tắt (Tất cả học viên truy cập bình thường).
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowResetModal(false)} disabled={resetting} className="px-4 py-2.5 rounded-2xl border border-study-border bg-study-surface admin-field-surface text-gray-700 dark:text-gray-300 font-semibold text-xs hover:bg-black/5 transition-all cursor-pointer">
                  Đóng
                </button>
                <button type="button" onClick={handleResetDefaults} disabled={resetting} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-md shadow-rose-600/30 transition-all cursor-pointer active:scale-95 disabled:opacity-50">
                  <RotateCcw className={`w-4 h-4 ${resetting ? "animate-spin" : ""}`} />
                  <span>{resetting ? "Đang khôi phục..." : "Xác nhận khôi phục"}</span>
                </button>
              </div>
            </div>
          </div>}
      </div>
    </AdminLayout>;
}
