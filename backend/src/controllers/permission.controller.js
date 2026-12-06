const { ApplicationCode } = require("../common/application-code");
const permissionService = require("../services/permission.service");
const ApiResponse = require("../common/api-response");
class PermissionController {
  async getRolePermissionsData(req, res, next) {
    try {
      const data = await permissionService.getRolePermissionsData();
      return ApiResponse.send(res, ApplicationCode.PERMISSION_MATRIX_FETCHED, data);
    } catch (error) {
      next(error);
    }
  }
  async updateRolePermissions(req, res, next) {
    try {
      const {
        roleId
      } = req.params;
      const {
        permissionIds
      } = req.body;
      const result = await permissionService.updateRolePermissions(roleId, permissionIds);
      return ApiResponse.send(res, ApplicationCode.ROLE_PERMISSIONS_UPDATED, result);
    } catch (error) {
      next(error);
    }
  }
}
module.exports = new PermissionController();
