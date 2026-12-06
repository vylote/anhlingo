const gamificationService = require("../services/gamification.service");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");

class GamificationController {
  async getLeaderboard(req, res, next) {
    try {
      const limit = parseInt(req.query.limit, 10) || 10;
      const leaderboard = await gamificationService.getWeeklyLeaderboard(limit);

      return ApiResponse.send(res, ApplicationCode.WEEKLY_LEADERBOARD_FETCHED, leaderboard);
    } catch (error) {
      next(error);
    }
  }

  async getMyStats(req, res, next) {
    try {
      const userId = req.user.id;
      const stats = await gamificationService.getUserStats(userId);

      return ApiResponse.send(res, ApplicationCode.LEARNING_STATS_FETCHED, stats);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new GamificationController();

