export default function AdminExamQuestionPreview({ question: q, number }) {
  return <div className="p-4 rounded-2xl border border-data-divider bg-study-surface admin-field-surface">
                  <div className="flex items-baseline gap-2 mb-3">
                    <span className="w-6 h-6 rounded-lg bg-admin-accent-500/15 text-admin-accent-700 dark:text-admin-accent-400 font-semibold text-xs flex items-center justify-center shrink-0">
                      {number}
                    </span>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white leading-relaxed">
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
      return <div key={opt.key} className={`p-2.5 rounded-xl border text-xs font-medium flex items-center justify-between ${isCorrect ? "bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-300 font-semibold" : "border-study-border/60 border-study-border text-gray-700 dark:text-gray-300 bg-gray-50 admin-field-surface"}`}>
                          <div className="flex items-center gap-2">
                            <span className="font-mono">{opt.key}.</span>
                            <span>{opt.text}</span>
                          </div>
                          {isCorrect && <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                              Đúng
                            </span>}
                        </div>;
    })}
                  </div>
                </div>;
}
