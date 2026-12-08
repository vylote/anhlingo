const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");
const userService = require("../services/user.service");
class OnboardingController {
  async completeInfo(req, res, next) {
    try {
      const userId = req.user.id;
      const { experience_level, learning_purpose } = req.body || {};
      const updatedUser = await userService.completeOnboarding(userId, {
        experience_level,
        learning_purpose,
      });
      return ApiResponse.send(
        res,
        ApplicationCode.ONBOARDING_UPDATED,
        updatedUser.toJSON(),
      );
    } catch (error) {
      next(error);
    }
  }
}
module.exports = new OnboardingController();
