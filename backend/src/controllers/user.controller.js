const adminUserService = require("../services/admin-user.service");
const ApiResponse = require("../common/api-response");
class UserController {
  async getUsers(req, res, next) {
    try {
      const {
        search,
        role,
        tier,
        page,
        limit,
        sortBy,
        order
      } = req.query;
      const data = await adminUserService.getUsers({
        search,
        role,
        tier,
        sortBy,
        order,
        page: page ? parseInt(page, 10) : 1,
        limit: limit ? parseInt(limit, 10) : 10
      });
      return res.status(200).json(ApiResponse.success(data, "Lấy danh sách người dùng thành công."));
    } catch (error) {
      next(error);
    }
  }
  async getUserStats(req, res, next) {
    try {
      const stats = await adminUserService.getUserStats();
      return res.status(200).json(ApiResponse.success(stats, "Lấy thống kê người dùng thành công."));
    } catch (error) {
      next(error);
    }
  }
  async updateUserRole(req, res, next) {
    try {
      const targetUserId = req.params.id;
      const {
        role_id
      } = req.body;
      const currentAdminId = req.user.id;
      const updatedUser = await adminUserService.updateUserRole(currentAdminId, targetUserId, role_id);
      return res.status(200).json(ApiResponse.success(updatedUser, "Cập nhật vai trò người dùng thành công."));
    } catch (error) {
      next(error);
    }
  }
}
module.exports = new UserController();
