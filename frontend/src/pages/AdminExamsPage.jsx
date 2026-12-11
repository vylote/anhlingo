import ModalDialog from "../components/ModalDialog";
import DEFAULT_LIST_ORDER from "../../../shared/list-order.json";
import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Sparkles, RotateCw, Eye, Trash2, AlertTriangle, X, FileQuestion, FileText } from "lucide-react";
import api from "../api/api";
import FilterBar from "../components/FilterBar";
import SortableTableHeader from "../components/SortableTableHeader";
import Pagination from "../components/Pagination";
import AdminLayout from "../layouts/AdminLayout";
const EXAM_TYPE_LABELS = {
  TOPIC: "Đề theo chủ đề",
  PLACEMENT: "Kiểm tra đầu vào"
};
export default function AdminExamsPage() {
  const [topics, setTopics] = useState([]);
  const [exams, setExams] = useState([]);
  const [listError, setListError] = useState("");
  const [loadingExams, setLoadingExams] = useState(false);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1
  });
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const examsRequest = useRef(null);
  const [filterTopic, setFilterTopic] = useState("ALL");
  const [filterType, setFilterType] = useState("ALL");
  const [{
    sortBy,
    order
  }, setSort] = useState({ ...DEFAULT_LIST_ORDER });
  const [selectedExamDetail, setSelectedExamDetail] = useState(null);
  const [examToDelete, setExamToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/admin/topics", {
      signal: controller.signal
    }).then(res => setTopics(res.data?.result || [])).catch(() => {
      if (!controller.signal.aborted) toast.error("Không thể tải danh sách chủ đề.");
    });
    return () => controller.abort();
  }, []);
  const fetchExams = useCallback(async (targetPage = 1) => {
    examsRequest.current?.abort();
    const controller = new AbortController();
    examsRequest.current = controller;
    setLoadingExams(true);
    setListError("");
    try {
      const res = await api.get("/admin/exams", {
        signal: controller.signal,
        params: {
          page: targetPage,
          limit: 10,
          sortBy,
          order,
          search: appliedSearch || undefined,
          topicId: filterTopic !== "ALL" ? filterTopic : undefined,
          examType: filterType !== "ALL" ? filterType : undefined
        }
      });
      if (controller.signal.aborted) return;
      const data = res.data?.result;
      setExams(data?.exams || []);
      setPagination(data?.pagination || {
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 1
      });
    } catch {
      if (!controller.signal.aborted) setListError("Không thể tải danh sách đề thi. Vui lòng thử lại.");
    } finally {
      if (!controller.signal.aborted) setLoadingExams(false);
    }
  }, [appliedSearch, filterTopic, filterType, sortBy, order]);
  useEffect(() => {
    const timer = setTimeout(() => fetchExams(1), 0);
    return () => {
      clearTimeout(timer);
      examsRequest.current?.abort();
    };
  }, [fetchExams]);
  const handleViewExamDetail = async examId => {
    try {
      setSelectedExamDetail(null);
      const res = await api.get(`/admin/exams/${examId}`);
      setSelectedExamDetail(res.data?.result);
    } catch {
      toast.error("Không thể tải chi tiết câu hỏi của đề thi.");
    }
  };
  const confirmDeleteExam = async () => {
    if (!examToDelete) return;
    try {
      setDeleting(true);
      await api.delete(`/admin/exams/${examToDelete.id}`);
      toast.success(`Đã xóa đề thi "${examToDelete.title}" thành công.`);
      setExamToDelete(null);
      fetchExams(pagination.page);
    } catch {
      toast.error("Xóa đề thi thất bại.");
    } finally {
      setDeleting(false);
    }
  };
  return <AdminLayout>
      <div className="flex flex-col gap-6 pb-12">

        <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-4">
          <h1 className="sr-only">Danh sách đề thi hệ thống</h1>


          <Link to="/admin/exams/generate" className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-b from-admin-accent-600 to-admin-accent-700 hover:from-admin-accent-500 hover:to-admin-accent-600 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-admin-accent-600/30 border-b-4 border-admin-accent-900 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer shrink-0">
            <Sparkles className="w-4 h-4" />
            <span>+ Sinh đề thi mới</span>
          </Link>
        </div>


        <div className="rounded-3xl border-2 border-study-border dark:border-gray-800 bg-study-sidebar dark:bg-[#18232c] p-5 sm:p-7 shadow-lg flex flex-col gap-6">
          <FilterBar search={{
          label: "Tên đề thi",
          placeholder: "Tìm tên đề…",
          value: search,
          onChange: setSearch
        }} onSubmit={() => {
          if (appliedSearch === search.trim()) fetchExams(1);else setAppliedSearch(search.trim());
        }} filters={[{
          id: "topic",
          label: "Chủ đề",
          value: filterTopic,
          onChange: setFilterTopic,
          options: [{
            value: "ALL",
            label: "Tất cả chủ đề"
          }, ...topics.map(topic => ({
            value: topic.id,
            label: topic.title
          }))]
        }, {
          id: "type",
          label: "Loại đề",
          value: filterType,
          onChange: setFilterType,
          options: [{
            value: "ALL",
            label: "Tất cả loại đề"
          }, {
            value: "TOPIC",
            label: EXAM_TYPE_LABELS.TOPIC
          }, {
            value: "PLACEMENT",
            label: EXAM_TYPE_LABELS.PLACEMENT
          }]
        }]} actions={<button type="button" aria-label="Làm mới danh sách đề" disabled={loadingExams} onClick={() => fetchExams(pagination.page)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-study-border hover:bg-study-hover disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-700">
                <RotateCw aria-hidden="true" size={16} />
              </button>} />


          <div role="region" aria-label="Danh sách đề thi" tabIndex={0} aria-busy={loadingExams} className="overflow-x-auto rounded-2xl border border-study-border dark:border-gray-800 bg-study-surface dark:bg-gray-900">
            <table aria-label="Danh sách đề thi" className="data-table w-full text-left border-collapse text-xs">
              <thead className="text-center">
                <tr className="bg-study-background/50 dark:bg-gray-800/50 text-gray-600 dark:text-gray-400 uppercase font-black tracking-wider text-[11px]">
                  <SortableTableHeader label="Mã đề" active={sortBy === "id"} order={order} onSort={next => setSort({
                  sortBy: "id",
                  order: next
                })} className="px-4 py-3" />
                  <th scope="col" className="px-4 py-3">Tên đề thi</th>
                  <th scope="col" className="px-4 py-3">Chủ đề</th>
                  <th scope="col" className="px-4 py-3">Loại đề</th>
                  <SortableTableHeader label="Số câu" active={sortBy === "question_count"} order={order} onSort={next => setSort({
                  sortBy: "question_count",
                  order: next
                })} className="px-4 py-3" />
                  <SortableTableHeader label="Thời gian" active={sortBy === "duration"} order={order} onSort={next => setSort({
                  sortBy: "duration",
                  order: next
                })} className="px-4 py-3" />
                  <SortableTableHeader label="Ngày tạo" active={sortBy === "created_at"} order={order} onSort={next => setSort({
                  sortBy: "created_at",
                  order: next
                })} className="px-4 py-3" />
                  <th scope="col" className="px-4 py-3">Thao tác</th>
                </tr>
              </thead>
              <tbody className="text-gray-800 dark:text-gray-200 font-medium text-left">
                {loadingExams ? <tr>
                    <td colSpan={8} className="py-8 text-center text-gray-500">
                      <div className="flex items-center justify-center gap-2">
                        <RotateCw className="w-4 h-4 animate-spin text-admin-accent-600" />
                        <span role="status">Đang tải danh sách đề thi...</span>
                      </div>
                    </td>
                  </tr> : listError ? <tr><td colSpan={8} className="p-4 text-center"><p role="alert">{listError}</p><button type="button" className="mt-2 rounded-lg border px-3 py-2" onClick={() => fetchExams(pagination.page)}>Thử lại</button></td></tr> : exams.length === 0 ? <tr>
                    <td colSpan={8} className="py-10 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <FileText className="w-8 h-8 text-gray-400 stroke-[1.5]" />
                        <span>Chưa có đề thi nào phù hợp với bộ lọc.</span>
                        <Link to="/admin/exams/generate" className="mt-2 text-xs font-black text-admin-accent-600 hover:underline inline-flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Sinh đề thi mới ngay</span>
                        </Link>
                      </div>
                    </td>
                  </tr> : exams.map(exam => <tr key={exam.id} className="hover:bg-admin-accent-500/5 transition-colors">
                      <td className="py-3 px-4 font-mono text-gray-700 dark:text-gray-300">
                        {exam.id}
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-950 dark:text-white">
                        {exam.title}
                      </td>
                      <td className="py-3 px-4">
                        {exam.topic_title || "—"}
                      </td>
                      <td className="py-3 px-4">
                        {EXAM_TYPE_LABELS[exam.exam_type] || exam.exam_type}
                      </td>
                      <td className="py-3 px-4">
                        {exam.question_count || 0} câu
                      </td>
                      <td className="py-3 px-4">
                        {exam.duration} phút
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400 text-[11px]">
                        {new Date(exam.created_at).toLocaleDateString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric"
                  })}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">

                          <button type="button" onClick={() => handleViewExamDetail(exam.id)} title="Xem chi tiết câu hỏi" aria-label="Xem chi tiết câu hỏi" className="inline-flex h-8 w-8 items-center justify-center rounded text-gray-600 dark:text-gray-300 hover:text-gray-950 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors cursor-pointer">
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </button>


                          <button type="button" onClick={() => setExamToDelete(exam)} title="Xóa đề thi" aria-label="Xóa đề thi" className="inline-flex h-8 w-8 items-center justify-center rounded text-gray-600 dark:text-gray-300 hover:text-rose-700 dark:hover:text-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors cursor-pointer">
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>)}
              </tbody>
            </table>
          </div>

          <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={fetchExams} disabled={loadingExams} maxButtons={3} summary={`${pagination.total} đề thi`} />
        </div>
      </div>


      {selectedExamDetail && <ModalDialog aria-labelledby="exam-detail-title" onClose={() => setSelectedExamDetail(null)} className="max-w-3xl p-0">
          <div className="max-w-3xl w-full max-h-[85dvh] [overflow-wrap:anywhere] rounded-3xl border-2 border-study-border dark:border-gray-700 bg-study-sidebar dark:bg-[#18232c] shadow-2xl flex flex-col overflow-hidden">

            <div className="p-5 border-b border-study-border dark:border-gray-800 flex items-center justify-between bg-study-surface dark:bg-gray-900">
              <div className="flex min-w-0 items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-admin-accent-600 text-white flex items-center justify-center">
                  <FileQuestion className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="exam-detail-title" className="break-words text-base font-black text-gray-950 dark:text-white">
                    {selectedExamDetail.title}
                  </h3>
                  <p className="text-xs text-gray-500">
                    ID {selectedExamDetail.id} • {selectedExamDetail.questions?.length || 0} câu hỏi trắc nghiệm • {selectedExamDetail.duration} phút
                  </p>
                </div>
              </div>

              <button type="button" onClick={() => setSelectedExamDetail(null)} aria-label="Đóng chi tiết đề thi" className="p-2 rounded-xl text-gray-400 hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>


            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {selectedExamDetail.questions?.map((q, idx) => <div key={q.id || idx} className="p-4 rounded-2xl border border-data-divider bg-study-surface dark:bg-gray-900">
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


            <div className="p-4 border-t border-study-border dark:border-gray-800 flex justify-end bg-study-surface dark:bg-gray-900">
              <button type="button" onClick={() => setSelectedExamDetail(null)} className="px-5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-xs font-black uppercase text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer">
                Đóng
              </button>
            </div>
          </div>
        </ModalDialog>}


      {examToDelete && <ModalDialog aria-labelledby="exam-delete-title" onClose={() => !deleting && setExamToDelete(null)} className="max-w-md p-0">
          <div className="max-w-md w-full rounded-3xl border-2 border-study-border dark:border-gray-700 bg-study-sidebar dark:bg-[#18232c] p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 id="exam-delete-title" className="text-base font-black text-gray-950 dark:text-white">
                Xác nhận xóa đề thi?
              </h3>
            </div>

            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed mb-6">
              Bạn có chắc chắn muốn xóa vĩnh viễn đề thi{" "}
              <strong className="text-gray-900 dark:text-white">
                "{examToDelete.title}" (ID {examToDelete.id})
              </strong>
              ? Toàn bộ các câu hỏi trắc nghiệm và phiên làm bài liên quan của học viên sẽ bị xóa.
            </p>

            <div className="flex items-center justify-end gap-3">
              <button type="button" disabled={deleting} onClick={() => setExamToDelete(null)} className="px-4 py-2 rounded-xl border border-study-border dark:border-gray-700 text-xs font-black uppercase text-gray-700 dark:text-gray-300 hover:bg-black/5 transition-colors cursor-pointer">
                Hủy bỏ
              </button>

              <button type="button" disabled={deleting} onClick={confirmDeleteExam} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider transition-colors cursor-pointer shadow-sm disabled:opacity-50">
                {deleting ? "Đang xóa..." : "Xác nhận xóa"}
              </button>
            </div>
          </div>
        </ModalDialog>}
    </AdminLayout>;
}
