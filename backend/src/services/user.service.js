const userRepository = require("../repositories/user.repository");
class UserService {
  async completeOnboarding(userId, {
    experience_level,
    learning_purpose
  }) {
    let tier = null;
    if (experience_level === "BEGINNER") {
      tier = "BEGINNER";
    }
    const updatedUser = await userRepository.updateOnboarding(userId, {
      experience_level,
      learning_purpose,
      tier
    });
    return updatedUser;
  }
}
module.exports = new UserService();
