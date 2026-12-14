const { resolveXpSettings } = require("../constants/xp-settings");
const settings = require("./system-setting.service");
const { weeklyRankingKey } = require("../utils/weekly-ranking");
const masteryRewards = require("./mastery-reward.service");
const redisClient = require("../config/redis");
const userRepository = require("../repositories/user.repository");
const { safeErrorSummary } = require("../utils/safe-error");
class GamificationService {
  async getWeeklyLeaderboard(limit = 10) {
    const xpPerLevel = resolveXpSettings(await settings.getSettingsMap())["xp.per_level"];
    const leaderboardKey = weeklyRankingKey();
    let rawEntries = [];
    try {
      rawEntries = await redisClient.zRangeWithScores(
        leaderboardKey,
        0,
        limit - 1,
        {
          REV: true,
        },
      );
    } catch (err) {
      console.warn(
        "[Gamification] Lỗi lấy BXH từ Redis:",
        safeErrorSummary(err),
      );
    }
    if (!rawEntries || rawEntries.length === 0) {
      return [];
    }
    const leaderboard = [];
    for (let i = 0; i < rawEntries.length; i++) {
      const entry = rawEntries[i];
      const userId = Number.parseInt(entry.value, 10);
      const exp = Math.round(entry.score);
      const level = Math.floor(exp / xpPerLevel) + 1;
      let username = `Học viên #${userId}`;
      let tier = "BEGINNER";
      try {
        const user = await userRepository.findById(userId);
        if (user) {
          username = user.username || user.email?.split("@")[0] || username;
          tier = user.tier || tier;
        }
      } catch (error) {
        console.warn("[Gamification] Không thể đọc tên người học:", safeErrorSummary(error));
      }
      leaderboard.push({
        rank: i + 1,
        userId,
        username,
        tier,
        exp,
        level,
      });
    }
    return leaderboard;
  }
  async getUserStats(userId) {
    const xpPerLevel = resolveXpSettings(await settings.getSettingsMap())["xp.per_level"];
    await masteryRewards.sync(userId);
    const leaderboardKey = weeklyRankingKey();
    const userExpKey = `user:exp:${userId}`;
    let totalExp = 0;
    let weeklyExp = 0;
    let rank = null;
    try {
      const expStr = await redisClient.get(userExpKey);
      totalExp = expStr ? Number.parseInt(expStr, 10) : 0;
      const score = await redisClient.zScore(leaderboardKey, String(userId));
      weeklyExp = score !== null ? Math.round(score) : 0;
      const revRank = await redisClient.zRevRank(
        leaderboardKey,
        String(userId),
      );
      rank = revRank !== null ? revRank + 1 : null;
    } catch (err) {
      console.warn(
        "[Gamification] Lỗi đọc stats từ Redis:",
        safeErrorSummary(err),
      );
    }
    const level = Math.floor(totalExp / xpPerLevel) + 1;
    const expInCurrentLevel = totalExp % xpPerLevel;
    const expNeededForNextLevel = xpPerLevel - expInCurrentLevel;
    return {
      userId,
      totalExp,
      weeklyExp,
      level,
      rank: rank || "Chưa xếp hạng",
      expInCurrentLevel,
      expNeededForNextLevel,
    };
  }
}
module.exports = new GamificationService();
