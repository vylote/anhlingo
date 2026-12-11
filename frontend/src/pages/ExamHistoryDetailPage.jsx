import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/api";
import ExamAnswerReview from "../components/ExamAnswerReview";
import ExamLayout from "../layouts/ExamLayout";

export default function ExamHistoryDetailPage() {
  const { resultId } = useParams();
  const userId = useSelector(state => state.auth.user?.id);
  return <HistoryDetail key={`${userId}:${resultId}`} resultId={resultId} />;
}

function HistoryDetail({ resultId }) {
  const navigate = useNavigate();
  const [response, setResponse] = useState(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/exams/history/${resultId}`, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResponse({ resultId, revision, result: data.result });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResponse({
          resultId,
          revision,
          error: error.response?.data?.message || "Không thể tải lần làm bài.",
        });
      });
    return () => controller.abort();
  }, [resultId, revision]);

  const current = response?.resultId === resultId && response?.revision === revision ? response : null;
  const result = current?.result;
  const time = result?.time_spent == null ? null : Number(result.time_spent);
  const unanswered = result?.review?.filter((item) => !item.selected_option).length ?? 0;
  const stats = result ? [
    ["Điểm", result.score != null && Number.isFinite(Number(result.score)) ? `${Number(result.score)}/10` : "Chưa có dữ liệu"],
    ["Thời gian làm", time !== null && Number.isFinite(time) ? `${Math.floor(time / 60)} phút ${Math.floor(time % 60)} giây` : "Chưa có dữ liệu"],
    ...(result.review ? [
      ["Đúng", result.correct_count],
      ["Sai", result.total_questions - result.correct_count - unanswered],
      ["Bỏ trống", unanswered],
    ] : []),
  ] : [];

  return (
    <ExamLayout title={result?.exam_title || "Lịch sử làm đề"} onExit={() => navigate("/profile")} exitLabel="Đóng">
      <div className="mx-auto max-w-[840px] space-y-5">
        {!current && <p role="status">Đang tải lần làm bài…</p>}
        {current?.error && <div><p role="alert">{current.error}</p><button type="button" className="mt-2 rounded-lg border px-3 py-2" onClick={() => setRevision(value => value + 1)}>Thử lại</button></div>}
        {current && !current.error && !result && <p>Không có dữ liệu cho lần làm bài này.</p>}
        {result && (
          <>
            <header>
              <h1 className="text-xl font-bold sm:text-2xl">{result.exam_title}</h1>
              {result.submitted_at && (
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                  Nộp lúc {new Date(result.submitted_at).toLocaleString("vi-VN")}
                </p>
              )}
            </header>
            <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-study-border bg-study-surface p-4 dark:border-gray-700 dark:bg-gray-800 sm:grid-cols-5">
              {stats.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-gray-600 dark:text-gray-400">{label}</dt>
                  <dd className="mt-1 font-bold">{value}</dd>
                </div>
              ))}
            </dl>
            {result.review ? <ExamAnswerReview key={resultId} review={result.review} /> : (
              <p className="text-sm text-gray-600 dark:text-gray-400">Lần làm bài này chỉ có điểm và thời gian. Chi tiết từng câu chưa được lưu.</p>
            )}
          </>
        )}
      </div>
    </ExamLayout>
  );
}
