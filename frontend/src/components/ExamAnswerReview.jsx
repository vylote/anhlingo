import { useState } from "react";
const OPTIONS = ["A", "B", "C", "D"];
const FILTERS = [["all", "Tất cả"], ["correct", "Đúng"], ["incorrect", "Sai"], ["unanswered", "Bỏ trống"]];
const CORRECT_STYLE = "border-emerald-500/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200";
const INCORRECT_STYLE = "border-rose-500/50 bg-rose-500/10 text-rose-800 dark:text-rose-200";
const NEUTRAL_STYLE = "border-data-divider";
function getStatus(item) {
  if (!item.selected_option) return "unanswered";
  return item.is_correct ? "correct" : "incorrect";
}
export default function ExamAnswerReview({
  review
}) {
  const [filter, setFilter] = useState("all");
  const questions = review.map((item, index) => ({
    ...item,
    number: index + 1,
    status: getStatus(item)
  }));
  const counts = questions.reduce((totals, item) => {
    totals[item.status]++;
    return totals;
  }, {
    all: review.length,
    correct: 0,
    incorrect: 0,
    unanswered: 0
  });
  const visible = questions.filter(item => filter === "all" || filter === item.status);
  return <section className="space-y-3" aria-label="Chi tiết các câu trả lời">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold">Xem lại từng câu</h2>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc theo kết quả">
          {FILTERS.map(([value, label]) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold hover:bg-study-hover dark:hover:bg-gray-700 ${filter === value ? "bg-study-hover dark:bg-gray-700" : "text-gray-600 dark:text-gray-300"}`}>
              {label} ({counts[value]})
            </button>)}
        </div>
      </div>
      {visible.length === 0 && <p className="text-sm text-gray-600 dark:text-gray-400">Không có câu nào trong nhóm này.</p>}
      {visible.map(item => {
      return <article key={item.question_id} className="rounded-2xl border border-data-divider bg-study-surface p-4 dark:bg-gray-800">
          <p className="mb-1 text-xs text-gray-600 dark:text-gray-400">
            Câu {item.number} · {FILTERS.find(([value]) => value === item.status)[1]}
          </p>
          <h3 className="mb-3 text-sm font-semibold sm:text-base">{item.question_text}</h3>
          {item.question_type === "FILL_BLANK" ? <ul className="grid gap-2 sm:grid-cols-2">
            <li className={`rounded-lg border px-3 py-2 text-sm ${CORRECT_STYLE}`}>
              <span className="block text-xs font-semibold">Đáp án đúng</span>
              <span className="wrap-break-word">{item.correct_option}</span>
            </li>
            <li className={`rounded-lg border px-3 py-2 text-sm ${item.status === "correct" ? CORRECT_STYLE : item.status === "incorrect" ? INCORRECT_STYLE : NEUTRAL_STYLE}`}>
              <span className="block text-xs font-semibold">Đáp án của bạn · {FILTERS.find(([value]) => value === item.status)[1]}</span>
              {item.selected_option && <span className="wrap-break-word">{item.selected_option}</span>}
            </li>
          </ul> : <ul className="grid gap-2 sm:grid-cols-2">
            {(item.question_type === "TRUE_FALSE" ? OPTIONS.slice(0, 2) : OPTIONS).map(option => {
            const correct = item.correct_option.split(",").includes(option);
            const selected = (item.selected_option || "").split(",").includes(option);
            const style = correct ? CORRECT_STYLE : selected ? INCORRECT_STYLE : NEUTRAL_STYLE;
            function _resolveValue2() {
              if (correct && selected) {
                return "Bạn chọn, đúng";
              }
              if (correct) {
                return "Đáp án đúng";
              }
              return "Bạn chọn";
            }
            return <li key={option} className={`flex flex-wrap items-baseline gap-x-2 rounded-lg border px-3 py-2 text-sm ${style}`}>
                  <strong>{option}.</strong>
                  <span className="min-w-0 wrap-break-word">{item[`option_${option.toLowerCase()}`]}</span>
                  {(correct || selected) && <span className="text-xs font-semibold">
                      {_resolveValue2()}
                    </span>}
                </li>;
          })}
          </ul>}
        </article>;
    })}
    </section>;
}
