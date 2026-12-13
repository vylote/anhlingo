import { ADMIN_SECTION_CLASS, ADMIN_VALUE_CLASS } from "../constants/admin-ui";
import AdminExamQuestionPreview from "../components/AdminExamQuestionPreview";
import examPolicy from "../../../shared/exam-question-policy.json";
import { createExamPolicy } from "../../../shared/exam-policy.mjs";
import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { RotateCw, Eye, CheckCircle2, FileQuestion, X, ListOrdered } from "lucide-react";
import api from "../api/api";
import AdminLayout from "../layouts/AdminLayout";
const { getExamPlan } = createExamPolicy(examPolicy);
const fieldClass = "min-h-11 w-full rounded-xl border border-study-border bg-study-surface px-3 py-2.5 text-sm font-normal text-gray-900 placeholder:text-gray-500 focus:border-admin-accent-500 focus:outline-none focus:ring-2 focus:ring-admin-accent-500/20 disabled:opacity-60 dark:border-gray-600 admin-field-surface dark:text-gray-100 dark:placeholder:text-gray-400";
const labelClass = "mb-2 block text-sm font-medium text-gray-800 dark:text-gray-200";
const choiceClass = selected => `flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-admin-accent-500/40 ${selected ? "border-admin-accent-500 bg-admin-accent-500/10 text-admin-accent-700 dark:text-admin-accent-300" : "border-study-border bg-study-surface text-gray-700 hover:border-admin-accent-400 dark:border-gray-600 admin-field-surface dark:text-gray-200"}`;
const tierLabels = { BEGINNER: "Cơ bản", INTERMEDIATE: "Trung cấp", ADVANCED: "Nâng cao" };
export default function AdminExamGeneratePage() {
  const navigate = useNavigate();
  const [topics, setTopics] = useState([]);
  const [loadingTopics, setLoadingTopics] = useState(true);
  const [form, setForm] = useState({
    examType: "TOPIC",
    topicId: "",
    title: "",
    count: examPolicy.minQuestions,
    duration: getExamPlan(examPolicy.minQuestions).minimumDurationMinutes,
    method: "AUTO"
  });
  const plan = getExamPlan(form.count);
  const [generating, setGenerating] = useState(false);
  const [recentGeneratedExam, setRecentGeneratedExam] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const fetchTopics = useCallback(() => api.get("/admin/topics").then(res => {
    const list = res.data?.result || [];
    setTopics(list);
    if (list.length > 0) {
      setForm(prev => prev.topicId ? prev : { ...prev, topicId: String(list[0].id) });
    }
  }).catch(() => {
    toast.error("Không thể tải danh mục chủ đề.");
  }).finally(() => setLoadingTopics(false)), []);
  useEffect(() => {
    fetchTopics();
  }, [fetchTopics]);
  const handleGenerate = async e => {
    e.preventDefault();
    if (generating) return;
    if (form.examType === "TOPIC" && !form.topicId) {
      toast.error("Vui lòng chọn một chủ đề để sinh đề thi.");
      return;
    }
    try {
      setGenerating(true);
      setRecentGeneratedExam(null);
      const payload = {
        examType: form.examType,
        topicId: form.examType === "TOPIC" ? form.topicId : null,
        title: form.title.trim() || undefined,
        count: Number.parseInt(form.count, 10),
        duration: Number(form.duration),
        method: form.method
      };
      const res = await api.post("/admin/exams/generate", payload);
      const generated = res.data?.result;
      toast.success(`Đã sinh thành công đề thi "${generated.title}"!`);
      setRecentGeneratedExam(generated);
      setShowPreviewModal(true);
      setForm(prev => ({
        ...prev,
        title: ""
      }));
    } catch (err) {
      const msg = err.response?.data?.message || "Sinh đề thi thất bại. Vui lòng thử lại.";
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };
  return <AdminLayout>
      <div className="flex flex-col gap-6 pb-12 max-w-5xl mx-auto">

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="admin-page-title">Tạo đề thi</h1>


          <Link to="/admin/exams" className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-study-border hover:border-admin-accent-600 bg-study-surface admin-field-surface text-gray-800 dark:text-gray-200 font-medium text-sm transition-all cursor-pointer shadow-2xs shrink-0">
            <ListOrdered className="w-4 h-4 text-admin-accent-600 dark:text-admin-accent-400" />
            <span>Xem danh sách đề thi</span>
          </Link>
        </div>


        {recentGeneratedExam && <div className="p-4 rounded-2xl bg-study-surface admin-card-surface border border-study-border flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-center gap-3.5">
              <div className="w-8 h-8 rounded-xl text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  Đã tạo: {recentGeneratedExam.title}
                </h3>
                <p className="text-xs text-emerald-800/80 dark:text-emerald-400/80 mt-0.5">
                  Gồm {recentGeneratedExam.questionCount} câu hỏi • Thời gian {recentGeneratedExam.duration} phút
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => setShowPreviewModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-admin-accent-700 hover:bg-admin-accent-800 text-white font-medium text-sm transition-colors cursor-pointer">
                <Eye className="w-3.5 h-3.5" />
                <span>Xem câu hỏi vừa tạo</span>
              </button>

              <Link to="/admin/exams" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-emerald-600/40 hover:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-medium text-sm transition-colors cursor-pointer">
                <span>Tới danh sách đề →</span>
              </Link>
            </div>
          </div>}


        <form onSubmit={handleGenerate} className={`${ADMIN_SECTION_CLASS} overflow-hidden rounded-2xl border border-study-border bg-study-surface border-study-border admin-card-surface`}>
          <fieldset disabled={generating} className="grid min-w-0 gap-0 disabled:opacity-70 lg:grid-cols-[minmax(0,1fr)_minmax(240px,32%)]">
            <legend className="sr-only">Thông tin đề thi</legend>
            <div className="min-w-0 space-y-5 p-4 sm:p-5">
              <section aria-labelledby="exam-content-heading" className="space-y-4">
                <h2 id="exam-content-heading" className="text-sm font-semibold text-gray-950 dark:text-white">Nội dung đề</h2>
                <fieldset>
                  <legend className={labelClass}>Loại đề</legend>
                  <div className="grid grid-cols-2 gap-1 rounded-xl bg-study-muted/60 p-1 admin-field-surface">
                    {[['TOPIC', 'Theo chủ đề'], ['PLACEMENT', 'Kiểm tra đầu vào']].map(([value, label]) => <label key={value} className={choiceClass(form.examType === value)}>
                      <input type="radio" name="exam-type" value={value} checked={form.examType === value} onChange={() => setForm(previous => ({ ...previous, examType: value }))} className="sr-only" />
                      {label}
                    </label>)}
                  </div>
                </fieldset>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="exam-topic" className={labelClass}>Chủ đề</label>
                    {form.examType === 'TOPIC' ? <select id="exam-topic" value={form.topicId} onChange={event => setForm(previous => ({ ...previous, topicId: event.target.value }))} disabled={loadingTopics} className={fieldClass}>
                      {loadingTopics && <option value="">Đang tải chủ đề…</option>}
                      {!loadingTopics && !topics.length && <option value="">Chưa có chủ đề</option>}
                      {topics.map(topic => <option key={topic.id} value={topic.id}>{topic.title}{topic.difficulty ? ` · ${tierLabels[topic.difficulty] || topic.difficulty}` : ''}</option>)}
                    </select> : <p id="exam-topic" className="py-2 text-sm text-gray-600 dark:text-gray-400">Tổng hợp các trình độ.</p>}
                  </div>
                  <div>
                    <label htmlFor="exam-source" className={labelClass}>Nguồn câu hỏi</label>
                    <select id="exam-source" value={form.method} onChange={event => setForm(previous => ({ ...previous, method: event.target.value }))} className={fieldClass}>
                      <option value="AUTO">Tự động</option>
                      <option value="AI">Tạo mới bằng AI</option>
                      <option value="DATABASE">Ngân hàng câu hỏi</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="exam-title" className={labelClass}>Tên đề <span className="font-normal text-gray-500 dark:text-gray-400">(tùy chọn)</span></label>
                  <input id="exam-title" type="text" value={form.title} placeholder="Ví dụ: Ôn tập chủ đề gia đình" onChange={event => setForm(previous => ({ ...previous, title: event.target.value }))} className={fieldClass} />
                </div>
              </section>
              <section aria-labelledby="exam-size-heading" className="space-y-4 border-t border-data-divider pt-4">
                <h2 id="exam-size-heading" className="text-sm font-semibold text-gray-950 dark:text-white">Số câu và thời gian</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="exam-count" className={labelClass}>Số câu hỏi</label>
                    <select id="exam-count" value={form.count} onChange={event => { const count = Number(event.target.value); setForm(previous => ({ ...previous, count, duration: getExamPlan(count).minimumDurationMinutes })); }} className={fieldClass}>
                      {examPolicy.questionCountOptions.map(count => <option key={count} value={count}>{count} câu</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="exam-duration" className={labelClass}>Thời gian làm bài (phút)</label>
                    <input id="exam-duration" type="number" inputMode="numeric" min={plan.minimumDurationMinutes} max={examPolicy.maxDurationMinutes} step="1" required value={form.duration} onChange={event => setForm(previous => ({ ...previous, duration: event.target.value }))} aria-describedby="exam-duration-hint" className={`${fieldClass.replace("font-normal text-gray-900", "").replace("dark:text-gray-100", "")} ${ADMIN_VALUE_CLASS} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`} />
                  </div>
                </div>
                <p id="exam-duration-hint" className="text-xs text-gray-600 dark:text-gray-400">Tối thiểu {plan.minimumDurationMinutes} phút cho {form.count} câu hỏi.</p>
              </section>
            </div>
            <aside aria-label="Cơ cấu đề dự kiến" className="border-t border-study-border bg-study-sidebar/50 p-4 border-study-border admin-field-surface sm:p-5 lg:border-l lg:border-t-0">
              <h2 className="text-sm font-semibold text-gray-950 dark:text-white">Bản xem trước</h2>
              <p className="mt-3 break-words text-lg font-semibold">{form.title?.trim() || "Đề thi mới"}</p>
              <p className="mt-1 text-sm">{form.count} câu · {form.duration || plan.minimumDurationMinutes} phút</p>
              <dl className="mt-4 space-y-4 text-sm">
                {examPolicy.types.map(type => <div key={type}>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-gray-600 dark:text-gray-300">{examPolicy.labels[type]}</dt>
                    <dd className={ADMIN_VALUE_CLASS}>{plan.distribution[type]} câu</dd>
                  </div>
                  <div aria-hidden="true" className="mt-2 h-1 overflow-hidden rounded-full bg-study-border/60 dark:bg-gray-700">
                    <div className="h-full rounded-full bg-admin-accent-500 dark:bg-admin-accent-400" style={{ width: `${plan.distribution[type] / form.count * 100}%` }} />
                  </div>
                </div>)}
              </dl>
              <p className="mt-4 border-t border-data-divider pt-3 text-xs leading-relaxed text-gray-600 dark:text-gray-400">Chọn nhiều: {plan.multipleSelections[2]} câu chọn 2 đáp án và {plan.multipleSelections[3]} câu chọn 3 đáp án.</p>
            </aside>
          </fieldset>
          <div className="flex flex-col gap-3 border-t border-study-border bg-study-sidebar/30 p-4 border-study-border admin-field-surface sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p role="status" className="text-sm text-gray-600 dark:text-gray-400">{generating ? "Đang chuẩn bị câu hỏi, vui lòng chờ…" : ""}</p>
            <button type="submit" disabled={generating || loadingTopics || (form.examType === "TOPIC" && !form.topicId)} aria-busy={generating} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-admin-highlight-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-admin-highlight-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-admin-accent-600 dark:hover:bg-admin-accent-700">
              {generating && <RotateCw aria-hidden="true" className="h-4 w-4 animate-spin" />}{generating ? "Đang tạo đề…" : "Tạo đề thi"}
            </button>
          </div>
        </form>
      </div>


      {showPreviewModal && recentGeneratedExam && <div role="dialog" aria-modal="true" aria-labelledby="generated-exam-title" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="max-w-3xl w-full max-h-[85vh] rounded-2xl border border-study-border bg-study-sidebar admin-card-surface shadow-2xl flex flex-col overflow-hidden">

            <div className="p-5 border-b border-study-border flex items-center justify-between bg-study-surface admin-field-surface">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center">
                  <FileQuestion className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="generated-exam-title" className="text-base font-semibold text-gray-950 dark:text-white">
                    {recentGeneratedExam.title}
                  </h3>
                  <p className="text-xs text-gray-500">
                    ID {recentGeneratedExam.id} • {recentGeneratedExam.questions?.length || 0} câu hỏi trắc nghiệm • {recentGeneratedExam.duration} phút
                  </p>
                </div>
              </div>

              <button type="button" onClick={() => setShowPreviewModal(false)} aria-label="Đóng xem trước" className="p-2 rounded-xl text-gray-400 hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>


            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {recentGeneratedExam.questions?.map((q, idx) => <AdminExamQuestionPreview key={q.id || q.question_text} question={q} number={idx + 1} />)}
            </div>


            <div className="p-4 border-t border-study-border flex items-center justify-between bg-study-surface admin-field-surface">
              <button type="button" onClick={() => {
            setShowPreviewModal(false);
            navigate("/admin/exams");
          }} className="px-4 py-2 rounded-xl bg-admin-accent-600 hover:bg-admin-accent-700 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs">
                Đi đến danh sách đề thi
              </button>

              <button type="button" onClick={() => setShowPreviewModal(false)} className="px-5 py-2 rounded-xl border border-gray-300 border-study-border text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer">
                Đóng
              </button>
            </div>
          </div>
        </div>}
    </AdminLayout>;
}
