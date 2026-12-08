const roleRepository = require("../repositories/role.repository");
const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");
const userRepository = require("../repositories/user.repository");
const { parseBoundedInteger } = require("../utils/request-validation");
const LEARNING_PURPOSE_ALIASES = {
  COMMUNICATION: "DAILY_COMMUNICATION",
};
const LEARNING_PURPOSES = new Set([
  "DAILY_COMMUNICATION",
  "CAREER",
  "TRAVEL",
  "HOBBY",
]);
class UserService {
  async completeOnboarding(userId, { experience_level, learning_purpose }) {
    if (!new Set(["BEGINNER", "EXPERIENCED"]).has(experience_level)) {
      throw new AppException(ApplicationCode.INVALID_DATA);
    }
    const normalizedPurpose =
      learning_purpose == null
        ? null
        : LEARNING_PURPOSE_ALIASES[learning_purpose] || learning_purpose;
    if (
      normalizedPurpose !== null &&
      !LEARNING_PURPOSES.has(normalizedPurpose)
    ) {
      throw new AppException(ApplicationCode.INVALID_DATA);
    }
    let tier = null;
    if (experience_level === "BEGINNER") {
      tier = "BEGINNER";
    }
    const updatedUser = await userRepository.updateOnboarding(userId, {
      experience_level,
      learning_purpose: normalizedPurpose,
      tier,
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
    const roleIdNum = parseBoundedInteger(roleId, {
      errorCode: ApplicationCode.ROLE_ID_INVALID,
    });
    const targetUserIdNum = parseBoundedInteger(targetUserId);
    const targetRole = await roleRepository.findById(roleIdNum);
    if (!targetRole) {
      throw new AppException(ApplicationCode.ROLE_NOT_FOUND);
    }
    const targetUser = await userRepository.findById(targetUserIdNum);
    if (!targetUser) {
      throw new AppException(ApplicationCode.USER_NOT_EXISTED);
    }
    if (
      Number(currentAdminId) === targetUserIdNum &&
      targetRole.code !== "ADMIN"
    ) {
      throw new AppException(ApplicationCode.SELF_ADMIN_ROLE_REVOKE_FORBIDDEN);
    }
    const updatedUser = await userRepository.updateUserRole(
      targetUserIdNum,
      roleIdNum,
    );
    return updatedUser;
  }
}
module.exports = new UserService();
