const learningPathService = require("../services/learning-path.service");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");

class LearningPathController {
  async updateGoal(req, res, next) {
    try {
      const userService = require("../services/user.service");
      const user = await userService.updateLearningPurpose(req.user.id, req.body?.learning_purpose);
      return ApiResponse.send(res, ApplicationCode.LEARNING_GOAL_UPDATED, user.toJSON());
    } catch (error) { next(error); }
  }

  async getMyLearningPath(req, res, next) {
    try {
      const userId = req.user.id;
      const path = await learningPathService.getLearningPath(userId);

      return ApiResponse.send(res, ApplicationCode.LEARNING_PATH_FETCHED, path);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new LearningPathController();
