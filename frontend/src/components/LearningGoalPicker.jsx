import { useState } from "react";
import api from "../api/api";
import goals from "../../../shared/learning-goals.json";
export default function LearningGoalPicker() {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function chooseGoal(goal) {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await api.put("/learning-path/goal", { learning_purpose: goal });
      window.location.reload();
    } catch (failure) {
      setError(failure.response?.data?.message || "Không thể lưu mục tiêu học. Hãy thử lại.");
      setSaving(false);
    }
  }
  return <section className="rounded-2xl border border-study-border bg-study-surface p-5 dark:border-gray-700 dark:bg-gray-800">
    <h2 className="font-semibold">Chọn mục tiêu để tạo lộ trình học</h2>
    <div className="mt-4 grid gap-2 sm:grid-cols-2">
      {goals.map(goal => <button type="button" key={goal.id} disabled={saving} onClick={() => chooseGoal(goal.id)} className="rounded-xl border border-study-border px-4 py-3 text-left text-sm hover:border-emerald-500 disabled:opacity-50 dark:border-gray-600">{goal.label}</button>)}
    </div>
    {error && <p role="alert" className="mt-3 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
  </section>;
}
