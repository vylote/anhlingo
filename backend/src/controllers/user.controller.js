const { ApplicationCode } = require("../common/application-code");
const userService = require("../services/user.service");
const ApiResponse = require("../common/api-response");
const { parseBoundedInteger } = require("../utils/request-validation");
class UserController {
  async getUsers(req, res, next) {
    try {
      const { search, role, tier, page, limit, sortBy, order, createdDays } = req.query;
      const data = await userService.getUsers({
        search,
        role,
        tier,
        createdDays,
        sortBy,
        order,
        page: parseBoundedInteger(page, {
          min: 1,
          errorCode: ApplicationCode.PAGE_INVALID,
          defaultValue: 1,
        }),
        limit: parseBoundedInteger(limit, {
          min: 1,
          max: 100,
          errorCode: ApplicationCode.PAGE_SIZE_INVALID,
          defaultValue: 10,
        }),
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
      const targetUserId = parseBoundedInteger(req.params.id);
      const { role_id } = req.body || {};
      const roleId = parseBoundedInteger(role_id, {
        errorCode: ApplicationCode.ROLE_ID_INVALID,
      });
      const currentAdminId = req.user.id;
      const updatedUser = await userService.updateUserRole(
        currentAdminId,
        targetUserId,
        roleId,
      );
      return ApiResponse.send(
        res,
        ApplicationCode.USER_ROLE_UPDATED,
        updatedUser,
      );
    } catch (error) {
      next(error);
    }
  }
}
module.exports = new UserController();
