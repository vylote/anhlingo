const { types, maxAnswerLength } = require("../../../shared/exam-question-policy.json");
const normalizeText = value => String(value ?? "").normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
const normalizeOptions = value => String(value || "").split(",").map(v => v.trim()).filter(Boolean).sort((a, b) => a.localeCompare(b)).join(",");
function isValidAnswer(question, value) {
  if (typeof value !== "string" || value.length > maxAnswerLength) return false;
  const type = question.question_type || types[0];
  if (type === "FILL_BLANK") return Boolean(normalizeText(value));
  if (type === "TRUE_FALSE") return /^[AB]$/.test(value);
  if (type === "MULTIPLE_CHOICE") return /^[ABCD](,[ABCD])*$/.test(value) && new Set(value.split(",")).size === value.split(",").length;
  return /^[ABCD]$/.test(value);
}
function isCorrectAnswer(question, answer) {
  if (!isValidAnswer(question, answer)) return false;
  if (question.question_type === "FILL_BLANK") {
    return [question.correct_option, ...(question.accepted_answers || [])].some(value => normalizeText(value) === normalizeText(answer));
  }
  return normalizeOptions(question.correct_option) === normalizeOptions(answer);
}
function answerText(question, answer) {
  if (!answer) return "Không trả lời";
  if (question.question_type === "FILL_BLANK") return answer;
  return answer.split(",").map(option => question[`option_${option.toLowerCase()}`] || option).join("; ");
}
module.exports = { isValidAnswer, isCorrectAnswer, answerText };
