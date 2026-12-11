const { VIETNAMESE_ACCENTS } = require("../constants/dictionary.constants");
const { getExamPlan, policy } = require("../constants/exam-question.constants");
const vietnameseText = new RegExp(`[${VIETNAMESE_ACCENTS}]`, "iu");
const ambiguousTemplate = /(?:importance of _+ in our|focused on ['"]?_+|concept of _+ before continuing)/i;

function isEnglishExamQuestion(question) {
  if (!question || typeof question !== "object") return false;
  const { types, maxAnswerLength } = require("../../../shared/exam-question-policy.json");
  const type = question.question_type || types[0];
  if (!types.includes(type) || typeof question.question_text !== "string" || !question.question_text.trim() || vietnameseText.test(question.question_text) || ambiguousTemplate.test(question.question_text)) return false;
  if (type === "FILL_BLANK") {
    return typeof question.correct_option === "string" && question.correct_option.trim().length > 0 && question.correct_option.length <= maxAnswerLength && !vietnameseText.test(question.correct_option)
      && (question.accepted_answers === undefined || (Array.isArray(question.accepted_answers) && question.accepted_answers.every(answer => typeof answer === "string" && answer.trim() && answer.length <= maxAnswerLength && !vietnameseText.test(answer))));
  }
  if (type === "TRUE_FALSE") {
    return question.option_a === "True" && question.option_b === "False"
      && !question.option_c && !question.option_d && /^[AB]$/.test(question.correct_option);
  }
  const options = [question.option_a, question.option_b, question.option_c, question.option_d];
  const answers = typeof question.correct_option === "string" ? question.correct_option.split(",") : [];
  return options.every(text => typeof text === "string" && text.trim() && !vietnameseText.test(text))
    && answers.every(answer => /^[ABCD]$/.test(answer))
    && answers.length === new Set(answers).size
    && (type === "MULTIPLE_CHOICE" ? policy.multipleAnswerCounts.includes(answers.length) : answers.length === 1)
    && new Set(options.map(option => option.trim().toLowerCase())).size === 4;
}

function hasMixedQuestionTypes(questions) {
  return require("../../../shared/exam-question-policy.json").types.every(type => questions.some(question => question.question_type === type));
}
function normalizeGeneratedQuestions(parsed) {
  if (!Array.isArray(parsed?.questions)) return [];
  return parsed.questions.map(question => {
    if (!question || typeof question !== "object") return question;
    const type = typeof question.question_type === "string" ? question.question_type.trim().toUpperCase() : "SINGLE_CHOICE";
    const answer = type === "FILL_BLANK" ? question.correct_option : (Array.isArray(question.correct_option) ? question.correct_option.join(",") : String(question.correct_option || "")).split(",").map(value => value.trim().toUpperCase()).sort().join(",");
    return { ...question, question_type: type, correct_option: answer };
  }).filter(isEnglishExamQuestion);
}
function selectGeneratedQuestions(parsed, count) {
  const questions = normalizeGeneratedQuestions(parsed);
  if (!count) return questions;
  const plan = getExamPlan(count);
  const selected = [];
  for (const type of policy.types) {
    const candidates = questions.filter(question => question.question_type === type);
    if (type === "MULTIPLE_CHOICE") {
      for (const answers of policy.multipleAnswerCounts) selected.push(...candidates.filter(question => question.correct_option.split(",").length === answers).slice(0, plan.multipleSelections[answers]));
    } else selected.push(...candidates.slice(0, plan.distribution[type]));
  }
  return selected;

}
module.exports = { isEnglishExamQuestion, hasMixedQuestionTypes, selectGeneratedQuestions, normalizeGeneratedQuestions };
