import ExamTimingNotice from "../components/ExamTimingNotice";
import { useState, useRef, useEffect, useLayoutEffect, useCallback } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { CircleCheck, CircleX, Target, Timer } from "lucide-react";
import { useDialog } from "../context/dialogContext";
import api from "../api/api";
import ExamLayout from "../layouts/ExamLayout";
import ExamAnswerReview from "../components/ExamAnswerReview";
import ExamAiFeedback from "../components/ExamAiFeedback";
import { getBackendTimezoneOffset } from "../utils/timezone";
import { getReturnTo } from "../utils/navigation";
import { useSelector } from "react-redux";
import { EXAM_PAGE_SIZE as PAGE_SIZE, getAttempt, saveAttempt, selectAttemptAnswer, clearAttempt, startAttempt, recoverAttemptResult, submitAttempt } from "../utils/examAttempt";

export default function ExamTakingPage() {
  const { id } = useParams();
  const userId = useSelector(state => state.auth.user?.id);
  return <ExamAttemptPage key={`${userId}:${id}`} id={id} attemptKey={`exam_attempt:${userId}:${id}`} />;
}

function ExamAttemptPage({ id, attemptKey }) {
  const attempt = getAttempt(attemptKey);
  const clearCachedResult = () => clearAttempt(attemptKey);
  const navigate = useNavigate();
  const {
    openDialog,
    dismissDialog
  } = useDialog();
  const [searchParams] = useSearchParams();
  const returnTo = getReturnTo(searchParams);
  const [sessionInfo, setSessionInfo] = useState(null);
  const [examDetails, setExamDetails] = useState(null);
  const [currentPage, setCurrentPage] = useState(null);
  const [answers, setAnswers] = useState(() => attempt.answers);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [visitedQuestionIds, setVisitedQuestionIds] = useState({});
  const [loadError, setLoadError] = useState("");
  const [pageLoading, setPageLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(() => attempt.result || null);
  const [timeLeft, setTimeLeft] = useState(null);
  const timerIntervalRef = useRef(null);
  const resultRef = useRef(attempt.result || null);
  const answersRef = useRef(attempt.answers);
  const confirmRef = useRef(false);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);
  const autoSubmitRef = useRef(false);
  const [submitError, setSubmitError] = useState(false);
  const sessionActionRef = useRef(false);
  const handleSubmitRef = useRef(null);
  const pendingScrollQuestionRef = useRef(null);
  const [highlightedQuestionNum, setHighlightedQuestionNum] = useState(null);
  const highlightQuestion = useCallback(questionNum => {
    setHighlightedQuestionNum(questionNum);
    setTimeout(() => {
      setHighlightedQuestionNum(prev => prev === questionNum ? null : prev);
    }, 1500);
  }, []);
  useEffect(() => {
    resultRef.current = result;
  }, [result]);
  const applyPageData = useCallback(pageData => {
    setCurrentPage(pageData);
    if (pageData?.data) {
      setVisitedQuestionIds(prev => ({
        ...prev,
        [pageData.currentPage]: pageData.data.map(q => q.id)
      }));
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    api.get(`/exams/${id}`, {
      signal: controller.signal
    }).then(({
      data
    }) => {
      if (!controller.signal.aborted && data?.result?.title) {
        setExamDetails({
          id,
          title: data.result.title
        });
      }
    }).catch(() => {});
    return () => controller.abort();
  }, [id]);
  useEffect(() => {
    if (result) return;
    let cancelled = false;
    (async () => {
      if (attempt.submitPromise) {
        return { recovered: await attempt.submitPromise };
      }
      if (attempt.payload) {
        const recovered = await recoverAttemptResult(attemptKey);
        if (recovered) return { recovered };
      }
      return startAttempt(attemptKey, id);
    })().then(data => {
      if (cancelled) return;
      if (data.recovered) {
        resultRef.current = data.recovered;
        setResult(data.recovered);
        return;
      }
      if (attempt.payload) {
        setSubmitError(true);
        setLoadError("Lần nộp trước chưa có kết quả xác nhận. Đáp án được giữ nguyên; bấm Thử lại để kiểm tra và nộp lại.");
      }
      setSessionInfo(attempt.session);
      applyPageData(data.questions);
    }).catch(error => {
      if (!cancelled) setLoadError(error.response?.data?.message || "Không thể khôi phục bài thi. Câu trả lời đã được giữ lại; hãy tải lại trang khi có mạng.");
    });
    return () => {
      cancelled = true;
    };
  }, [id, attemptKey, attempt, applyPageData, result]);
  useEffect(() => {
    if (!sessionInfo) return;
    const deadline = new Date(sessionInfo.started_at).getTime() + sessionInfo.duration * 60 * 1000;
    const tick = () => {
      if (resultRef.current) {
        clearInterval(timerIntervalRef.current);
        return;
      }
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0) {
        clearInterval(timerIntervalRef.current);
        if (!autoSubmitRef.current && !attempt.payload) {
          autoSubmitRef.current = true;
          handleSubmitRef.current?.(true);
        }
      }
    };
    timerIntervalRef.current = setInterval(tick, 1000);
    tick();
    return () => clearInterval(timerIntervalRef.current);
  }, [sessionInfo, attempt]);
  function formatTime(totalSeconds) {
    if (totalSeconds == null) return "--:--";
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }
  const handleSelect = (questionId, option, questionIndex) => {
    if (sessionActionRef.current || resultRef.current || timeLeft === 0) return;
    const nextAnswers = selectAttemptAnswer(attemptKey, questionId, option);
    if (!nextAnswers) return;
    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);
    if (typeof questionIndex === "number") {
      setActiveQuestionIndex(questionIndex);
    }
  };
  const handleExit = async () => {
    if (!sessionInfo) return navigate(-1);
    if (sessionActionRef.current || resultRef.current) return;
    const choice = await openDialog({
      title: "Thoát bài thi?",
      message: attempt.payload ? "Bài đang chờ xác nhận nộp. Đáp án sẽ được giữ lại để khôi phục khi quay lại." : "Thoát sẽ hủy phiên làm bài hiện tại.",
      actions: [{
        value: "stay",
        label: "Tiếp tục làm bài"
      }, {
        value: "leave",
        label: "Thoát bài thi",
        variant: "danger"
      }]
    });
    if (!mountedRef.current || choice !== "leave" || sessionActionRef.current || resultRef.current) return;
    if (attempt.payload) {
      navigate(returnTo || `/exams/${id}`);
      return;
    }
    sessionActionRef.current = true;
    try {
      await api.post(`/exams/${id}/cancel`, {
        session_id: sessionInfo.session_id
      });
      clearAttempt(attemptKey);
      navigate(returnTo || `/exams/${id}`);
    } catch (error) {
      sessionActionRef.current = false;
      setLoadError(error.response?.data?.message || "Chưa xác nhận hủy được phiên. Bài làm vẫn được giữ lại.");
    }
  };
  const goToPage = useCallback(async pageNumber => {
    if (pageLoading) return;
    if (currentPage && pageNumber === currentPage.currentPage) return;
    setPageLoading(true);
    setLoadError("");
    try {
      const res = await api.get(`/exams/${id}/questions`, {
        params: {
          session_id: sessionInfo?.session_id,
          page: pageNumber,
          pageSize: PAGE_SIZE
        }
      });
      applyPageData(res.data?.result);
      if (!pendingScrollQuestionRef.current) {
        setActiveQuestionIndex((pageNumber - 1) * PAGE_SIZE);
        const mainEl = document.getElementById("exam-main-scroll");
        if (mainEl) mainEl.scrollTo({
          top: 0,
          behavior: "smooth"
        });else window.scrollTo({
          top: 0,
          behavior: "smooth"
        });
      }
    } catch (error) {
      setLoadError(error.response?.data?.message || "Không thể tải trang câu hỏi.");
    } finally {
      setPageLoading(false);
    }
  }, [sessionInfo, currentPage, pageLoading, id, applyPageData]);
  const jumpToQuestion = useCallback(async targetIndex => {
    setActiveQuestionIndex(targetIndex);
    const pageOfIndex = Math.floor(targetIndex / PAGE_SIZE) + 1;
    const questionNumber = targetIndex + 1;
    if (currentPage?.currentPage === pageOfIndex) {
      const el = document.getElementById(`question-${questionNumber}`);
      if (el) {
        el.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
        highlightQuestion(questionNumber);
      }
    } else {
      pendingScrollQuestionRef.current = questionNumber;
      await goToPage(pageOfIndex);
    }
  }, [currentPage, goToPage, highlightQuestion]);
  useEffect(() => {
    if (pendingScrollQuestionRef.current && currentPage) {
      const targetNum = pendingScrollQuestionRef.current;
      pendingScrollQuestionRef.current = null;
      const timer = setTimeout(() => {
        const el = document.getElementById(`question-${targetNum}`);
        if (el) {
          el.scrollIntoView({
            behavior: "smooth",
            block: "start"
          });
          highlightQuestion(targetNum);
        }
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [currentPage, highlightQuestion]);
  const handleSubmit = useCallback(async (auto = false) => {
    if (!sessionInfo || sessionActionRef.current || resultRef.current || (!auto && confirmRef.current)) return;
    if (auto) dismissDialog();
    const totalElements = currentPage?.totalElements ?? 0;
    const answeredCount = Object.keys(answers).length;
    if (!auto && !attempt.payload && answeredCount < totalElements) {
      confirmRef.current = true;
      const choice = await openDialog({
        title: "Nộp bài khi còn câu chưa trả lời?",
        message: `Bạn đã trả lời ${answeredCount}/${totalElements} câu.`,
        actions: [{
          value: "stay",
          label: "Làm tiếp"
        }, {
          value: "submit",
          label: "Nộp bài",
          variant: "primary"
        }]
      });
      confirmRef.current = false;
      if (!mountedRef.current || choice !== "submit" || sessionActionRef.current || resultRef.current) return;
    }
    sessionActionRef.current = true;
    setSubmitting(true);
    setSubmitError(false);
    setLoadError("");
    const answerList = Object.entries(answersRef.current).map(([question_id, selected_option]) => ({
      question_id: Number(question_id),
      selected_option
    }));
    try {
      const submittedResult = await submitAttempt(attemptKey, id, {
        session_id: sessionInfo.session_id,
        answers: answerList,
        timezone_offset: getBackendTimezoneOffset()
      });
      resultRef.current = submittedResult;
      setResult(resultRef.current);
      autoSubmitRef.current = true;
    } catch (error) {
      setSubmitError(true);
      setLoadError(error.response?.data?.message || "Chưa xác nhận nộp bài. Đáp án đã được giữ nguyên; kết nối lại rồi thử nộp lại.");
    } finally {
      sessionActionRef.current = false;
      setSubmitting(false);
    }
  }, [sessionInfo, answers, id, currentPage, openDialog, dismissDialog, attempt, attemptKey]);
  useLayoutEffect(() => {
    handleSubmitRef.current = handleSubmit;
  }, [handleSubmit]);
  useEffect(() => {
    const guard = event => {
      if (!resultRef.current && attempt.session) {
        saveAttempt(attemptKey);
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [attempt, attemptKey]);
  if (loadError && !sessionInfo) {
    return <ExamLayout title="Lỗi" onExit={() => navigate(-1)}>
        <p role="alert" className="text-sm text-red-500 dark:text-red-400 py-10 text-center">
          {loadError}
        </p>
      </ExamLayout>;
  }
  if (!sessionInfo && !result) {
    return <ExamLayout title="Đang chuẩn bị...">
        <p role="status" className="text-sm text-gray-400 dark:text-gray-500 py-10 text-center">
          Đang tải câu hỏi...
        </p>
      </ExamLayout>;
  }
  if (result) {
    const totalQuestions = result.total_questions ?? result.review?.length ?? 0;
    const correctCount = result.correct_count ?? 0;
    const wrongCount = totalQuestions - correctCount;
    const accuracy = totalQuestions > 0 ? Math.round(correctCount / totalQuestions * 100) : null;
    const grade = {
      title: "Đã ghi nhận kết quả",
      desc: "Xem điểm và đáp án bên dưới. Tiến độ chủ đề được cập nhật trên lộ trình học.",
      badge: "bg-sky-700 text-white",
    };
    return <ExamLayout title="Báo cáo kết quả bài thi" onExit={() => {
      clearCachedResult(id);
      navigate(returnTo || `/exams/${id}`);
    }}>
        <div className="max-w-[840px] mx-auto py-6 sm:py-10 text-left">

          <div className="relative overflow-hidden rounded-3xl p-6 sm:p-10 mb-8 bg-study-surface dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 shadow-sm text-gray-900 dark:text-white">
            <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6 text-center sm:text-left">
              <div className="max-w-md">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shadow-2xs mb-3 ${grade.badge}`}>
                  {grade.title}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mb-2">
                  Tổng kết bài làm của bạn
                </h2>
                <p className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm leading-relaxed">
                  {grade.desc}
                </p>
              </div>


              <div className="shrink-0 flex flex-col items-center justify-center w-36 h-36 sm:w-40 sm:h-40 rounded-3xl bg-[#58cc02]/10 border-2 border-[#58cc02]/30 p-4 shadow-xs">
                <div className="text-4xl sm:text-5xl font-black text-[#58cc02] tracking-tight">
                  {result.score}
                </div>
                <div className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mt-1">
                  Thang điểm 10
                </div>
              </div>
            </div>
          </div>


          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-8">
            <div className="p-4 rounded-2xl bg-study-surface dark:bg-gray-800/90 border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <CircleCheck aria-hidden="true" className="mb-1.5 h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Số câu đúng</div>
              <div className="text-lg sm:text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {correctCount} / {totalQuestions}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-study-surface dark:bg-gray-800/90 border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <CircleX aria-hidden="true" className="mb-1.5 h-6 w-6 text-rose-600 dark:text-rose-400" />
              <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Số câu sai</div>
              <div className="text-lg sm:text-xl font-extrabold text-rose-500 dark:text-rose-400">
                {wrongCount} câu
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-study-surface dark:bg-gray-800/90 border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <Timer aria-hidden="true" className="mb-1.5 h-6 w-6 text-gray-600 dark:text-gray-300" />
              <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Thời gian hoàn thành</div>
              <div className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white">
                {Math.floor(result.time_spent / 60)}p {result.time_spent % 60}s
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-study-surface dark:bg-gray-800/90 border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
              <Target aria-hidden="true" className="mb-1.5 h-6 w-6 text-cyan-600 dark:text-cyan-400" />
              <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Độ chính xác</div>
              <div className="text-lg sm:text-xl font-extrabold text-cyan-600 dark:text-cyan-400">
                {accuracy == null ? "—" : `${accuracy}%`}
              </div>
            </div>
          </div>


          <div className="mb-8">
            <ExamAiFeedback sessionId={result.session_id || sessionInfo?.session_id} />
          </div>


          <div className="flex flex-wrap gap-3.5 mb-10">
            <button onClick={() => {
            clearCachedResult(id);
            navigate(returnTo || `/exams/${id}`);
          }} className="flex-1 min-w-[200px] py-3.5 px-6 rounded-2xl font-extrabold text-sm sm:text-base text-white bg-[#58cc02] hover:bg-[#4cb001] shadow-md shadow-[#58cc02]/20 hover:shadow-lg hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer">
              <span>{returnTo ? "Về lộ trình học" : "Danh sách đề thi"}</span>
              <span>→</span>
            </button>
            <button onClick={() => {
            clearCachedResult(id);
            window.location.reload();
          }} className="py-3.5 px-6 rounded-2xl font-bold text-sm bg-study-surface dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs">
              <span>Làm lại đề này</span>
            </button>
          </div>

          <ExamAnswerReview review={result.review || []} />
        </div>
      </ExamLayout>;
  }
  const pageQuestions = currentPage?.data ?? [];
  const totalElements = currentPage?.totalElements ?? 0;
  const answeredCountThisPage = pageQuestions.filter(q => answers[q.id]).length;
  const totalAnsweredCount = Object.keys(answers).length;
  const progressPercent = totalElements > 0 ? Math.round(totalAnsweredCount / totalElements * 100) : 0;
  const examRightSidebar = <div className="h-full flex flex-col justify-between p-4 sm:p-5 space-y-4">

      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto scrollbar-thin space-y-4 pr-0.5">

        <div className={`px-4 py-3 rounded-2xl border-2 transition-all shadow-sm ${timeLeft !== null && timeLeft <= 60 ? "bg-rose-50/90 dark:bg-rose-950/50 border-rose-400 dark:border-rose-600 shadow-rose-500/10" : timeLeft !== null && timeLeft <= 300 ? "bg-amber-50/90 dark:bg-amber-950/50 border-amber-300 dark:border-amber-600 shadow-amber-500/10" : "bg-gray-50/90 dark:bg-gray-800/90 border-gray-200 dark:border-gray-700"}`}>
          <div className="flex items-center justify-between gap-1.5 mb-1">
            <div className="flex items-center gap-2">
              <span className="text-lg">⏱</span>
              <span className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Thời gian còn lại
              </span>
            </div>
            {timeLeft !== null && timeLeft <= 300 && <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-rose-500 text-white animate-pulse">
                Sắp hết
              </span>}
          </div>
          <div className="text-center py-1">
            <span role="timer" aria-live="off" aria-label="Thời gian còn lại" className={`text-3xl sm:text-4xl font-black tabular-nums tracking-wider ${timeLeft !== null && timeLeft <= 60 ? "text-rose-600 dark:text-rose-400 animate-pulse" : timeLeft !== null && timeLeft <= 300 ? "text-amber-600 dark:text-amber-400" : "text-gray-900 dark:text-white"}`}>
              {formatTime(timeLeft)}
            </span>
          </div>
        </div>


        <div className="flex-1 flex flex-col">

          <div className="grid grid-cols-5 gap-2 mb-4">
            {Array.from({
            length: totalElements
          }, (_, index) => {
            const pageOfIndex = Math.floor(index / PAGE_SIZE) + 1;
            const indexWithinPage = index % PAGE_SIZE;
            const questionId = visitedQuestionIds[pageOfIndex]?.[indexWithinPage];
            const isAnswered = questionId != null && !!answers[questionId];
            const isCurrent = activeQuestionIndex === index;
            return <button key={index} type="button" onClick={() => jumpToQuestion(index)} disabled={pageLoading} title={`Nhảy tới câu ${index + 1}: ${isAnswered ? "Đã trả lời" : "Chưa làm"}`} className={`h-10 sm:h-11 flex items-center justify-center rounded-xl text-sm sm:text-base font-black transition-all disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-600 ${isCurrent && isAnswered ? "bg-[#58cc02] text-white inset-ring-2 inset-ring-[#1cb0f6]" : isCurrent ? "border-2 border-[#1cb0f6] text-[#0284c7] dark:text-[#38bdf8] bg-[#1cb0f6]/20 inset-ring-2 inset-ring-[#1cb0f6]/30" : isAnswered ? "bg-[#58cc02] hover:bg-[#4cb001] text-white shadow-sm border-b-2 border-[#3b8702]" : "border-2 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-gray-400 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-750"}`}>
                  <span>{index + 1}</span>
                  {isAnswered}
                </button>;
          })}
          </div>

          <ExamTimingNotice />
          <div className="pt-3 border-t border-gray-200 dark:border-gray-800 text-xs text-gray-600 dark:text-gray-400 space-y-2 leading-relaxed mt-auto">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-md bg-[#58cc02] inline-flex items-center justify-center text-[9px] text-white font-black shadow-2xs">✓</span>
              <span className="font-semibold text-gray-800 dark:text-gray-200">Đã trả lời ({totalAnsweredCount})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-md border-2 border-[#1cb0f6] bg-[#1cb0f6]/25 inset-ring-1 inset-ring-[#1cb0f6]/40" />
              <span className="font-semibold text-gray-800 dark:text-gray-200">Đang chọn (Câu {activeQuestionIndex + 1})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-md border-2 border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800" />
              <span className="font-semibold text-gray-800 dark:text-gray-200">Chưa làm ({totalElements - totalAnsweredCount})</span>
            </div>
          </div>
        </div>
      </div>


      <div className="pt-3 border-t border-gray-200 dark:border-gray-800">
        <button aria-busy={submitting} onClick={() => handleSubmit()} disabled={submitting || pageLoading} className="w-full py-3.5 px-4 rounded-2xl font-black text-sm sm:text-base text-white bg-[#58cc02] hover:bg-[#4cb001] border-b-4 border-[#3b8702] active:border-b-0 active:translate-y-1 shadow-lg shadow-[#58cc02]/25 hover:shadow-xl disabled:opacity-50 transition-all cursor-pointer flex items-center justify-center gap-2 uppercase tracking-wide">
          <span>{submitting ? "Đang nộp bài..." : "NỘP BÀI THI"}</span>
          {!submitting && <span className="text-lg">➔</span>}
        </button>
      </div>
    </div>;
  return <ExamLayout title={examDetails?.id === id ? examDetails.title : `Đề thi #${id}`} onExit={handleExit} rightSidebar={examRightSidebar} headerCenter={<div className="flex w-full items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700 dark:text-gray-300 shrink-0">
            <span>Tiến độ:</span>
            <span className="text-[#58cc02] font-black">{totalAnsweredCount}/{totalElements}</span>
            <span className="hidden text-gray-500 dark:text-gray-400 font-normal sm:inline">({progressPercent}%)</span>
          </div>

          <div role="progressbar" aria-label="Tiến độ trả lời" aria-valuemin={0} aria-valuemax={totalElements || 1} aria-valuenow={totalAnsweredCount} className="flex-1 max-w-xs sm:max-w-sm h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden border border-gray-200/60 dark:border-gray-700">
            <div className="h-full bg-[#58cc02] transition-all duration-300 rounded-full" style={{
        width: `${progressPercent}%`
      }} />
          </div>

          <span className="text-[11px] text-gray-400 dark:text-gray-500 font-semibold shrink-0 hidden sm:inline">
            Trang {currentPage?.currentPage || 1}/{currentPage?.totalPages || 1}
          </span>
        </div>} headerRight={<div className="lg:hidden flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-black tabular-nums shadow-2xs">
          <span className="text-xs">⏱</span>
          <span className={timeLeft !== null && timeLeft <= 60 ? "text-rose-500 animate-pulse" : timeLeft !== null && timeLeft <= 300 ? "text-amber-500" : "text-gray-900 dark:text-white"}>
            {formatTime(timeLeft)}
          </span>
        </div>}>
      <div className="w-full text-left">

        <div className="w-full space-y-3">
          {pageQuestions.map((q, index) => {
          const globalIndex = (currentPage.currentPage - 1) * PAGE_SIZE + index;
          const questionNumber = globalIndex + 1;
          const isAnswered = !!answers[q.id];
          const isHighlighted = highlightedQuestionNum === questionNumber;
          return <div key={q.id} id={`question-${questionNumber}`} className={`scroll-mt-4 bg-study-surface dark:bg-gray-800/95 border rounded-2xl p-3.5 sm:px-5 sm:py-4 transition-all duration-300 ${isHighlighted ? "ring-4 ring-[#58cc02] shadow-xl border-[#58cc02] dark:ring-[#58cc02]" : isAnswered ? "border-emerald-200/90 dark:border-emerald-900/60 shadow-xs" : "border-gray-200/90 dark:border-gray-700/80 shadow-xs hover:border-gray-300 dark:hover:border-gray-600"}`}>

                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    Câu {questionNumber}
                  </span>
                  {isAnswered && <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <span>✓</span> Đã chọn đáp án
                    </span>}
                </div>

                <p className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white mb-3 leading-relaxed">
                  {q.question_text}
                </p>


                <div className="grid gap-2 sm:grid-cols-2">
                  {["A", "B", "C", "D"].map(opt => {
                const isSelected = answers[q.id] === opt;
                const optionText = q[`option_${opt.toLowerCase()}`];
                return <button key={opt} type="button" aria-pressed={isSelected} disabled={submitting || Boolean(attempt.payload) || timeLeft === 0} onClick={() => handleSelect(q.id, opt, globalIndex)} className={`group flex min-h-11 min-w-0 items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left cursor-pointer transition-all duration-150 ${isSelected ? "border-[#58cc02] bg-[#58cc02]/10 dark:bg-[#58cc02]/15 shadow-xs ring-2 ring-[#58cc02]/20" : "border-data-divider bg-study-surface dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-100/70 dark:hover:bg-gray-700"}`}>
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${isSelected ? "bg-[#58cc02] text-white shadow-xs" : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 group-hover:bg-gray-200 dark:group-hover:bg-gray-600"}`}>
                          {opt}
                        </div>
                        <span className={`min-w-0 wrap-break-word text-sm font-medium flex-1 ${isSelected ? "text-gray-900 dark:text-white font-semibold" : "text-gray-700 dark:text-gray-300"}`}>
                          {optionText}
                        </span>
                      </button>;
              })}
                </div>
              </div>;
        })}


          <div className="flex items-center justify-between p-4 bg-study-surface dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
            <span className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">
              Đã trả lời {answeredCountThisPage}/{pageQuestions.length} câu ở trang này
            </span>

            {currentPage && currentPage.currentPage < currentPage.totalPages && <button onClick={() => goToPage(currentPage.currentPage + 1)} disabled={pageLoading} className="px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-gray-100 dark:bg-gray-700 hover:bg-[#58cc02] hover:text-white text-gray-800 dark:text-gray-200 transition-all disabled:opacity-50 cursor-pointer shadow-2xs">
                {pageLoading ? "Đang tải..." : "Trang kế tiếp →"}
              </button>}
          </div>

          {loadError && <div role="alert" className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-center space-y-2 mt-4">
              <p className="text-sm font-bold text-red-600 dark:text-red-400">
                ⚠️ {loadError}
              </p>
              <button type="button" onClick={() => submitError ? handleSubmit(true) : goToPage(currentPage?.currentPage || 1)} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition-all cursor-pointer shadow-xs">
                Thử lại
              </button>
            </div>}
        </div>
      </div>
    </ExamLayout>;
}
