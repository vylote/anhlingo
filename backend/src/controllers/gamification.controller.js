const gamificationService = require("../services/gamification.service");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");
const { parseBoundedInteger } = require("../utils/request-validation");

class GamificationController {
  async getLeaderboard(req, res, next) {
    try {
      const limit = parseBoundedInteger(req.query.limit, {
        min: 1,
        max: 100,
        defaultValue: 10,
      });
      const leaderboard = await gamificationService.getWeeklyLeaderboard(limit);

      return ApiResponse.send(
        res,
        ApplicationCode.WEEKLY_LEADERBOARD_FETCHED,
        leaderboard,
      );
    } catch (error) {
      next(error);
    }
  }

  async getMyStats(req, res, next) {
    try {
      const userId = req.user.id;
      const stats = await gamificationService.getUserStats(userId);

      return ApiResponse.send(
        res,
        ApplicationCode.LEARNING_STATS_FETCHED,
        stats,
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new GamificationController();
