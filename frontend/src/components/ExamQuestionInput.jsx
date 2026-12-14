import { useId } from "react";
import policy from "../../../shared/exam-question-policy.json";
export default function ExamQuestionInput({
  question,
  value = "",
  onChange,
  disabled = false
}) {
  const inputGroup = useId();
  const type = question.question_type || policy.types[0];
  if (type === "FILL_BLANK") return <label className="block space-y-2 text-sm">
    <span>Enter your answer</span>
    <input type="text" aria-label="Enter your answer" autoComplete="off" spellCheck={false} maxLength={policy.maxAnswerLength} value={value} disabled={disabled} onChange={event => onChange(event.target.value)} className="w-full rounded-xl border border-data-divider bg-study-surface px-3 py-2.5 text-gray-900 dark:bg-gray-800 dark:text-white" />
  </label>;
  const multiple = type === "MULTIPLE_CHOICE";
  const selected = value.split(",").filter(Boolean);
  const requiredCount = question.selection_count || (question.correct_option ? question.correct_option.split(",").length : null);
  const options = type === "TRUE_FALSE" ? ["A", "B"] : ["A", "B", "C", "D"];
  function getInstruction() {
    if (multiple) {
      const progress = requiredCount ? ` (${selected.length}/${requiredCount})` : "";
      return `Select ${requiredCount || "all"} correct answers${progress}`;
    }
    if (type === "TRUE_FALSE") {
      return "Choose True or False";
    }
    return "Select one correct answer";
  }
  function getOptionLabel(option) {
    if (type === "TRUE_FALSE") {
      if (option === "A") {
        return "True";
      }
      return "False";
    }
    const key = `option_${option.toLowerCase()}`;
    return `${option}. ${question[key]}`;
  }
  return <fieldset disabled={disabled}>
    <legend className="mb-2 text-xs text-gray-600 dark:text-gray-300">{getInstruction()}</legend>
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map(option => {
        const checked = selected.includes(option);
        const limitReached = multiple && requiredCount > 0 && selected.length >= requiredCount;
        const locked = disabled || (!checked && limitReached);

        return <label key={option} className={`flex min-h-11 items-center gap-2 rounded-xl border p-3 text-left text-sm ${checked ? "border-emerald-500 bg-emerald-500/15" : "border-data-divider"} ${locked ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
          <input type={multiple ? "checkbox" : "radio"} name={inputGroup} value={option} checked={checked} disabled={locked}
            onChange={() => {
              if (locked) return;
              const next = multiple
                ? (checked ? selected.filter(item => item !== option) : [...selected, option]).sort().join(",")
                : option;
              onChange(next);
            }} className="h-4 w-4 shrink-0 accent-emerald-600" />
          <span>{getOptionLabel(option)}</span>
        </label>;
      })}
    </div>
  </fieldset>;
}
