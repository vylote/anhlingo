const { WEEKLY_PREFIX } = require("../constants/gamification.constants");
function weeklyRankingKey(at = new Date()) {
  const date = new Date(at);
  if (!Number.isFinite(date.getTime())) throw new TypeError("Invalid ranking date");
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return `${WEEKLY_PREFIX}${date.toISOString().slice(0, 10)}`;
}
module.exports = { weeklyRankingKey };
