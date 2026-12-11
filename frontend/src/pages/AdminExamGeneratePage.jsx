import examPolicy from "../../../shared/exam-question-policy.json";
import { createExamPolicy } from "../../../shared/exam-policy.mjs";
import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { RotateCw, Eye, CheckCircle2, FileQuestion, X, ListOrdered } from "lucide-react";
import api from "../api/api";
import AdminLayout from "../layouts/AdminLayout";
const { getExamPlan } = createExamPolicy(examPolicy);
const fieldClass = "min-h-11 w-full rounded-xl border border-study-border bg-study-surface px-3 py-2.5 text-sm font-normal text-gray-900 placeholder:text-gray-500 focus:border-admin-accent-500 focus:outline-none focus:ring-2 focus:ring-admin-accent-500/20 disabled:opacity-60 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder:text-gray-400";
const labelClass = "mb-2 block text-sm font-medium text-gray-800 dark:text-gray-200";
const choiceClass = selected => `flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-admin-accent-500/40 ${selected ? "border-admin-accent-500 bg-admin-accent-500/10 text-admin-accent-700 dark:text-admin-accent-300" : "border-study-border bg-study-surface text-gray-700 hover:border-admin-accent-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"}`;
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
        count: parseInt(form.count, 10),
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

        <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-4">
          <h1 className="sr-only">Khởi tạo đề thi mới</h1>


          <Link to="/admin/exams" className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl border-2 border-study-border dark:border-gray-700 hover:border-admin-accent-600 bg-study-surface dark:bg-gray-800 text-gray-800 dark:text-gray-200 font-medium text-sm transition-all cursor-pointer shadow-2xs shrink-0">
            <ListOrdered className="w-4 h-4 text-admin-accent-600 dark:text-admin-accent-400" />
            <span>Xem danh sách đề thi</span>
          </Link>
        </div>


        {recentGeneratedExam && <div className="p-5 rounded-3xl bg-emerald-500/10 border-2 border-emerald-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/30 shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-emerald-900 dark:text-emerald-300">
                  Đã tạo: {recentGeneratedExam.title}
                </h3>
                <p className="text-xs text-emerald-800/80 dark:text-emerald-400/80 mt-0.5">
                  Gồm {recentGeneratedExam.questionCount} câu hỏi • Thời gian {recentGeneratedExam.duration} phút
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => setShowPreviewModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm transition-colors cursor-pointer shadow-xs">
                <Eye className="w-3.5 h-3.5" />
                <span>Xem câu hỏi vừa tạo</span>
              </button>

              <Link to="/admin/exams" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-emerald-600/40 hover:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-medium text-sm transition-colors cursor-pointer">
                <span>Tới danh sách đề →</span>
              </Link>
            </div>
          </div>}


        <form onSubmit={handleGenerate} className="grid gap-6 rounded-2xl border border-study-border bg-study-surface p-4 dark:border-gray-700 dark:bg-[#18232c] sm:p-6 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="grid content-start gap-5 sm:grid-cols-2">
            <fieldset>
              <legend className={labelClass}>Loại đề</legend>
              <div className="grid grid-cols-2 gap-2">
                {[['TOPIC', 'Theo chủ đề'], ['PLACEMENT', 'Kiểm tra đầu vào']].map(([value, label]) => <label key={value} className={choiceClass(form.examType === value)}>
                  <input type="radio" name="exam-type" value={value} checked={form.examType === value} onChange={() => setForm(previous => ({ ...previous, examType: value }))} className="sr-only" />
                  {label}
                </label>)}
              </div>
            </fieldset>
            <div>
              <label htmlFor="exam-topic" className={labelClass}>Chủ đề</label>
              {form.examType === 'TOPIC' ? <select id="exam-topic" value={form.topicId} onChange={event => setForm(previous => ({ ...previous, topicId: event.target.value }))} disabled={loadingTopics} className={fieldClass}>
                {loadingTopics && <option value="">Đang tải chủ đề…</option>}
                {!loadingTopics && !topics.length && <option value="">Chưa có chủ đề</option>}
                {topics.map(topic => <option key={topic.id} value={topic.id}>{topic.title}{topic.difficulty ? ` · ${tierLabels[topic.difficulty] || topic.difficulty}` : ''}</option>)}
              </select> : <p id="exam-topic" className="py-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">Kết hợp câu hỏi từ cơ bản đến nâng cao.</p>}
            </div>
            <div>
              <label htmlFor="exam-title" className={labelClass}>Tên đề <span className="font-normal text-gray-500 dark:text-gray-400">(tùy chọn)</span></label>
              <input id="exam-title" type="text" value={form.title} placeholder="Ví dụ: Ôn tập chủ đề gia đình" onChange={event => setForm(previous => ({ ...previous, title: event.target.value }))} className={fieldClass} />
            </div>
            <div>
              <label htmlFor="exam-source" className={labelClass}>Cách tạo câu hỏi</label>
              <select id="exam-source" value={form.method} onChange={event => setForm(previous => ({ ...previous, method: event.target.value }))} className={fieldClass}>
                <option value="AUTO">Tự động (đề xuất)</option>
                <option value="AI">Tạo mới bằng AI</option>
                <option value="DATABASE">Dùng câu hỏi có sẵn</option>
              </select>
            </div>
            <fieldset>
              <legend className={labelClass}>Số câu hỏi</legend>
              <div className="grid grid-cols-3 gap-2">
                {examPolicy.questionCountOptions.map(count => <button key={count} type="button" aria-pressed={form.count === count} onClick={() => setForm(previous => ({ ...previous, count, duration: getExamPlan(count).minimumDurationMinutes }))} className={choiceClass(form.count === count)}>{count} câu</button>)}
              </div>
              <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">Từ {examPolicy.minQuestions} đến {examPolicy.maxQuestions} câu mỗi đề.</p>
            </fieldset>
            <div>
              <label htmlFor="exam-duration" className={labelClass}>Thời gian làm bài</label>
              <div className="relative">
                <input id="exam-duration" type="number" min={plan.minimumDurationMinutes} max={examPolicy.maxDurationMinutes} step="1" required value={form.duration} onChange={event => setForm(previous => ({ ...previous, duration: event.target.value }))} aria-describedby="exam-duration-hint" className={`${fieldClass} pr-16`} />
                <span className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 text-sm text-gray-500 dark:text-gray-400">phút</span>
              </div>
              <p id="exam-duration-hint" className="mt-2 text-xs leading-relaxed text-gray-600 dark:text-gray-400">Đề {form.count} câu cần ít nhất {plan.minimumDurationMinutes} phút. Bạn có thể tăng thêm.</p>
            </div>
          </div>
          <aside aria-label="Cơ cấu đề dự kiến" className="border-t border-study-border pt-5 dark:border-gray-700 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <h2 className="mb-4 text-sm font-semibold text-gray-900 dark:text-white">Cơ cấu đề</h2>
            <dl className="divide-y divide-data-divider text-sm">
              {examPolicy.types.map(type => <div key={type} className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                <dt className="text-gray-600 dark:text-gray-300">{examPolicy.labels[type]}</dt>
                <dd className="shrink-0 font-medium text-gray-900 dark:text-gray-100">{plan.distribution[type]} câu <span className="ml-1 text-xs font-normal text-gray-500 dark:text-gray-400">{examPolicy.ratios[type]}%</span></dd>
              </div>)}
            </dl>
            <p className="mt-3 text-xs leading-relaxed text-gray-600 dark:text-gray-400">Trong phần chọn nhiều: {plan.multipleSelections[2]} câu chọn 2 đáp án, {plan.multipleSelections[3]} câu chọn 3 đáp án.</p>
          </aside>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-study-border pt-4 dark:border-gray-700 lg:col-span-2">
            <p className="text-sm text-gray-600 dark:text-gray-400">{form.count} câu · {form.duration || plan.minimumDurationMinutes} phút</p>
            <button type="submit" disabled={generating || loadingTopics} aria-busy={generating} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-admin-accent-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-admin-accent-700 disabled:cursor-wait disabled:opacity-60">
              {generating && <RotateCw aria-hidden="true" className="h-4 w-4 animate-spin" />}{generating ? "Đang tạo đề…" : "Tạo đề thi"}
            </button>
          </div>
        </form>
      </div>


      {showPreviewModal && recentGeneratedExam && <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="max-w-3xl w-full max-h-[85vh] rounded-3xl border-2 border-study-border dark:border-gray-700 bg-study-sidebar dark:bg-[#18232c] shadow-2xl flex flex-col overflow-hidden">

            <div className="p-5 border-b border-study-border dark:border-gray-800 flex items-center justify-between bg-study-surface dark:bg-gray-900">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center">
                  <FileQuestion className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-gray-950 dark:text-white">
                    {recentGeneratedExam.title}
                  </h3>
                  <p className="text-xs text-gray-500">
                    ID {recentGeneratedExam.id} • {recentGeneratedExam.questions?.length || 0} câu hỏi trắc nghiệm • {recentGeneratedExam.duration} phút
                  </p>
                </div>
              </div>

              <button type="button" onClick={() => setShowPreviewModal(false)} className="p-2 rounded-xl text-gray-400 hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>


            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {recentGeneratedExam.questions?.map((q, idx) => <div key={idx} className="p-4 rounded-2xl border border-data-divider bg-study-surface dark:bg-gray-900">
                  <div className="flex items-baseline gap-2 mb-3">
                    <span className="w-6 h-6 rounded-lg bg-admin-accent-500/15 text-admin-accent-700 dark:text-admin-accent-400 font-black text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <p className="text-sm font-black text-gray-900 dark:text-white leading-relaxed">
                      {q.question_text}
                    </p>
                  </div>


                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                    {[{
                key: "A",
                text: q.question_type === "FILL_BLANK" ? `Điền từ: ${q.correct_option}` : q.option_a
              }, {
                key: "B",
                text: q.option_b
              }, {
                key: "C",
                text: q.option_c
              }, {
                key: "D",
                text: q.option_d
              }].filter(opt => (q.question_type !== "FILL_BLANK" || opt.key === "A") && (q.question_type !== "TRUE_FALSE" || ["A", "B"].includes(opt.key))).map(opt => {
                const isCorrect = q.question_type !== "FILL_BLANK" && q.correct_option.split(",").includes(opt.key);
                return <div key={opt.key} className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between ${isCorrect ? "bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-300 font-black" : "border-study-border/60 dark:border-gray-800 text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/40"}`}>
                          <div className="flex items-center gap-2">
                            <span className="font-mono">{opt.key}.</span>
                            <span>{opt.text}</span>
                          </div>
                          {isCorrect && <span className="text-[10px] uppercase font-black px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                              Đúng
                            </span>}
                        </div>;
              })}
                  </div>
                </div>)}
            </div>


            <div className="p-4 border-t border-study-border dark:border-gray-800 flex items-center justify-between bg-study-surface dark:bg-gray-900">
              <button type="button" onClick={() => {
            setShowPreviewModal(false);
            navigate("/admin/exams");
          }} className="px-4 py-2 rounded-xl bg-admin-accent-600 hover:bg-admin-accent-700 text-white text-xs font-black uppercase tracking-wider transition-colors cursor-pointer shadow-xs">
                Đi đến danh sách đề thi
              </button>

              <button type="button" onClick={() => setShowPreviewModal(false)} className="px-5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 text-xs font-black uppercase text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer">
                Đóng
              </button>
            </div>
          </div>
        </div>}
    </AdminLayout>;
}
