const { supermemo } = require("supermemo");
const policy = require("../../../shared/flashcard-policy.json");
function calculateFlashcardSchedule(card, quality) {
  const schedule = supermemo({ repetition: card.repetition, interval: card.interval_days, efactor: Number(card.ease_factor) }, quality);
  const status = schedule.repetition >= policy.masteryRepetitions ? "MASTERED" : "LEARNING";
  const intervalHours = quality === policy.forgottenQuality ? policy.forgottenReviewDelayHours : Math.min(policy.maxReviewIntervalHours, schedule.interval * policy.hoursPerSm2Unit);
  return { ...schedule, status, intervalHours };
}
module.exports = { calculateFlashcardSchedule };
