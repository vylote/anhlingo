const { getExamPlan, policy, generationTypeRequirements } = require("../constants/exam-question.constants");
const { normalizeGeneratedQuestions } = require("./exam-question-validation");
const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");

async function generatePlannedQuestions(context, count, request) {
  const plan = getExamPlan(count);
  const result = [];
  const seen = new Set();
  for (const type of policy.types) {
    const groups = type === "MULTIPLE_CHOICE" ? policy.multipleAnswerCounts.map(answers => ({ answers, count: plan.multipleSelections[answers] })) : [{ count: plan.distribution[type] }];
    for (const group of groups) {
      const selected = [];
      for (let attempt = 0; selected.length < group.count && attempt < 2; attempt++) {
        const prompt = generationTypeRequirements(context, type, group.count - selected.length, group.answers);
        const parsed = await request(prompt);
        for (const question of normalizeGeneratedQuestions(parsed)) {
          if (selected.length === group.count) break;
          if (question.question_type !== type || (group.answers && question.correct_option.split(",").length !== group.answers)) continue;
          const key = question.question_text.toLowerCase().trim();
          if (seen.has(key)) continue;
          seen.add(key);
          selected.push(question);
        }
      }
      if (selected.length !== group.count) throw new AppException(ApplicationCode.AI_QUESTIONS_INVALID);
      result.push(...selected);
    }
  }
  return result;
}
module.exports = { generatePlannedQuestions };
