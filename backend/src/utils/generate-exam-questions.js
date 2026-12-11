const { getExamPlan, policy, generationTypeRequirements } = require("../constants/exam-question.constants");
const { normalizeGeneratedQuestions } = require("./exam-question-validation");
const { mapSeries } = require("./async-series");
const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");
function getGroups(plan) {
  return policy.types.flatMap(type => {
    if (type === "MULTIPLE_CHOICE") return policy.multipleAnswerCounts.map(answers => ({ type, answers, count: plan.multipleSelections[answers] }));
    return [{ type, count: plan.distribution[type] }];
  });
}
function selectUnique(parsed, group, seen, selected) {
  for (const question of normalizeGeneratedQuestions(parsed)) {
    if (selected.length >= group.count) break;
    if (question.question_type !== group.type) continue;
    if (group.answers && question.correct_option.split(",").length !== group.answers) continue;
    const key = question.question_text.toLowerCase().trim();
    if (seen.has(key)) continue;
    seen.add(key);
    selected.push(question);
  }
}
async function fillGroup(context, group, request, seen, selected = [], attempt = 0) {
  if (selected.length === group.count) return selected;
  if (attempt >= 2) throw new AppException(ApplicationCode.AI_QUESTIONS_INVALID);
  const prompt = generationTypeRequirements(context, group.type, group.count - selected.length, group.answers);
  selectUnique(await request(prompt), group, seen, selected);
  return fillGroup(context, group, request, seen, selected, attempt + 1);
}
async function generatePlannedQuestions(context, count, request) {
  const seen = new Set();
  const groups = getGroups(getExamPlan(count));
  const questions = await mapSeries(groups, group => fillGroup(context, group, request, seen));
  return questions.flat();
}
module.exports = { generatePlannedQuestions };
