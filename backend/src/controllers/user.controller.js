const { ApplicationCode } = require("../common/application-code");
const userService = require("../services/user.service");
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
      const data = await userService.getUsers({
        search,
        role,
        tier,
        sortBy,
        order,
        page: page ? parseInt(page, 10) : 1,
        limit: limit ? parseInt(limit, 10) : 10
      });
      return ApiResponse.send(res, ApplicationCode.USERS_FETCHED, data);
    } catch (error) {
      next(error);
    }
  }
  async getUserStats(req, res, next) {
    try {
      const stats = await userService.getUserStats();
      return ApiResponse.send(res, ApplicationCode.USER_STATS_FETCHED, stats);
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
      const updatedUser = await userService.updateUserRole(currentAdminId, targetUserId, role_id);
      return ApiResponse.send(res, ApplicationCode.USER_ROLE_UPDATED, updatedUser);
    } catch (error) {
      next(error);
    }
  }
}
module.exports = new UserController();
