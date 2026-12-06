const userRepository = require("../repositories/user.repository");
const roleRepository = require("../repositories/role.repository");
const AppException = require("../exceptions/app.exception");
const {
  ErrorCode
} = require("../common/error-code");
class AdminUserService {
  async getUsers(params) {
    return await userRepository.findUsers(params);
  }
  async getUserStats() {
    return await userRepository.getUserStats();
  }
  async getRoles() {
    return await roleRepository.findAll();
  }
  async updateUserRole(currentAdminId, targetUserId, roleId) {
    const roleIdNum = parseInt(roleId, 10);
    const targetUserIdNum = parseInt(targetUserId, 10);
    if (isNaN(roleIdNum)) {
      throw new AppException(ErrorCode.INVALID_DATA, "Mã vai trò không hợp lệ.");
    }
    const targetRole = await roleRepository.findById(roleIdNum);
    if (!targetRole) {
      throw new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Vai trò được chọn không tồn tại trong hệ thống.");
    }
    const targetUser = await userRepository.findById(targetUserIdNum);
    if (!targetUser) {
      throw new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng mục tiêu.");
    }
    if (Number(currentAdminId) === targetUserIdNum && targetRole.code !== "ADMIN") {
      throw new AppException(ErrorCode.INVALID_DATA, "Bạn không thể tự thu hồi quyền Quản trị viên của chính tài khoản đang đăng nhập.");
    }
    const updatedUser = await userRepository.updateUserRole(targetUserIdNum, roleIdNum);
    return updatedUser;
  }
}
module.exports = new AdminUserService();
