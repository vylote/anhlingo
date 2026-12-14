const { WEEKLY_PREFIX } = require("../constants/gamification.constants");
function weeklyRankingKey(at = new Date()) {
  const date = new Date(at);
  if (!Number.isFinite(date.getTime())) throw new TypeError("Invalid ranking date");
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return `${WEEKLY_PREFIX}${date.toISOString().slice(0, 10)}`;
}
async function rankWeeklyEntries(entries, weekKey, db) {
  if (entries.length < 2) return entries.map(entry => ({ ...entry, rank: 1 }));

  const { rows } = await db.query(
    `SELECT user_id, count(*)::int AS active_days
     FROM streak_logs
     WHERE user_id = ANY($1::int[])
       AND activity_date >= $2::date
       AND activity_date < $2::date + 7
     GROUP BY user_id`,
    [entries.map(entry => Number(entry.value)), weekKey.slice(-10)],
  );
  const activeDaysByUser = new Map(rows.map(row => [row.user_id, row.active_days]));
  const ranked = entries.map(entry => ({
    ...entry,
    activeDays: activeDaysByUser.get(Number(entry.value)) ?? 0,
  })).sort((a, b) => b.score - a.score || b.activeDays - a.activeDays);
  return ranked.map((entry, index) => {
    const previous = ranked[index - 1];
    entry.rank = previous?.score === entry.score && previous.activeDays === entry.activeDays
      ? previous.rank
      : index + 1;
    return entry;
  });
}

module.exports = { weeklyRankingKey, rankWeeklyEntries };
