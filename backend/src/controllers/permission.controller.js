const { ApplicationCode } = require("../common/application-code");
const permissionService = require("../services/permission.service");
const ApiResponse = require("../common/api-response");
const AppException = require("../exceptions/app.exception");
const { parseBoundedInteger } = require("../utils/request-validation");
class PermissionController {
  async getRolePermissionsData(req, res, next) {
    try {
      const data = await permissionService.getRolePermissionsData();
      return ApiResponse.send(
        res,
        ApplicationCode.PERMISSION_MATRIX_FETCHED,
        data,
      );
    } catch (error) {
      next(error);
    }
  }
  async updateRolePermissions(req, res, next) {
    try {
      const roleId = parseBoundedInteger(req.params.roleId, {
        errorCode: ApplicationCode.ROLE_ID_INVALID,
      });
      const { permissionIds } = req.body || {};
      if (!Array.isArray(permissionIds)) {
        throw new AppException(ApplicationCode.INVALID_DATA);
      }
      const parsedPermissionIds = [
        ...new Set(permissionIds.map((id) => parseBoundedInteger(id))),
      ];
      const result = await permissionService.updateRolePermissions(
        roleId,
        parsedPermissionIds,
      );
      return ApiResponse.send(
        res,
        ApplicationCode.ROLE_PERMISSIONS_UPDATED,
        result,
      );
    } catch (error) {
      next(error);
    }
  }
}
module.exports = new PermissionController();
