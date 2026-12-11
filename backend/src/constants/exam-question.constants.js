const policy = require("../../../shared/exam-question-policy.json");
const { createExamPolicy } = require("../../../shared/exam-policy.mjs");
const { getExamPlan } = createExamPolicy(policy);
const GENERATION_RULES = `Every question must include question_type and correct_option.
SINGLE_CHOICE: four distinct English choices, exactly one correct; correct_option is one letter A-D.
MULTIPLE_CHOICE: four distinct choices; exactly 2 or exactly 3 correct choices as requested. correct_option is a sorted comma-separated set like "A,C". State "Select TWO correct answers" or "Select THREE correct answers" in the question.
FILL_BLANK: one blank in a contextual English sentence; option_a through option_d are empty strings. correct_option is the expected English word/phrase, maximum ${policy.maxAnswerLength} characters. accepted_answers is an optional array of English alternatives. Never reveal the answer in question_text.
TRUE_FALSE: an English statement about vocabulary, usage or grammar. option_a is "True", option_b is "False", option_c and option_d are empty strings. correct_option is "A" for True, "B" for False.
accepted_answers must be [] except for FILL_BLANK. Type-specific rules override single-choice examples.`;
function generationTypeRequirements(context, type, count, answers) {
  return `Create exactly ${count} English exam questions. Context: ${context}.
Return ONLY questions with question_type="${type}".${answers ? ` Every question must have exactly ${answers} correct options.` : ""}
${GENERATION_RULES}
All question text and nonempty answer options must be English only. Use meaningful contexts with an unambiguous answer key; never use vague generic study sentences. For TRUE_FALSE, balance True/False answers roughly equally. Vary the positions of correct choices. Do not repeat questions.
Only the requested type is allowed in this response. For FILL_BLANK use empty option fields; for TRUE_FALSE use only True/False.
Return JSON only: {"questions":[{"question_type":"${type}","question_text":"...","option_a":"...","option_b":"...","option_c":"...","option_d":"...","correct_option":"...","accepted_answers":[]}]}`;
}
module.exports = { policy, getExamPlan, generationTypeRequirements };
