const roleRepository = require("../repositories/role.repository");
const AppException = require("../exceptions/app.exception");
const {
  ApplicationCode
} = require("../common/application-code");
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

  async getUsers(params) {
    return await userRepository.findUsers(params);
  }

  async getUserStats() {
    return await userRepository.getUserStats();
  }

  async updateUserRole(currentAdminId, targetUserId, roleId) {
    const roleIdNum = parseInt(roleId, 10);
    const targetUserIdNum = parseInt(targetUserId, 10);
    if (isNaN(roleIdNum)) {
      throw new AppException(ApplicationCode.ROLE_ID_INVALID);
    }
    const targetRole = await roleRepository.findById(roleIdNum);
    if (!targetRole) {
      throw new AppException(ApplicationCode.ROLE_NOT_FOUND);
    }
    const targetUser = await userRepository.findById(targetUserIdNum);
    if (!targetUser) {
      throw new AppException(ApplicationCode.USER_NOT_EXISTED);
    }
    if (Number(currentAdminId) === targetUserIdNum && targetRole.code !== "ADMIN") {
      throw new AppException(ApplicationCode.SELF_ADMIN_ROLE_REVOKE_FORBIDDEN);
    }
    const updatedUser = await userRepository.updateUserRole(targetUserIdNum, roleIdNum);
    return updatedUser;
  }
}
module.exports = new UserService();
