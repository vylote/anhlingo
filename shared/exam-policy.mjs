export function createExamPolicy(policy) {
  function getExamPlan(count) {
    count = Number(count);
    if (!Number.isInteger(count) || count < policy.minQuestions || count > policy.maxQuestions) throw new RangeError("Invalid exam question count");
    const entries = policy.types.map((type, order) => ({ type, order, exact: count * policy.ratios[type] / 100 }));
    const distribution = Object.fromEntries(entries.map(entry => [entry.type, Math.floor(entry.exact)]));
    let remaining = count - Object.values(distribution).reduce((sum, value) => sum + value, 0);
    for (const entry of [...entries].sort((a, b) => (b.exact % 1) - (a.exact % 1) || a.order - b.order)) {
      if (remaining-- <= 0) break;
      distribution[entry.type]++;
    }
    const minimumDurationMinutes = Math.ceil(policy.types.reduce((sum, type) => sum + distribution[type] * policy.secondsPerQuestion[type], 0) / 60);
    const multipleSelections = Object.fromEntries(policy.multipleAnswerCounts.map((answers, index) => [answers, Math.floor(distribution.MULTIPLE_CHOICE / policy.multipleAnswerCounts.length) + (index < distribution.MULTIPLE_CHOICE % policy.multipleAnswerCounts.length ? 1 : 0)]));
    return { count, distribution, minimumDurationMinutes, multipleSelections };
  }
  return { getExamPlan };
}
