const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");
const permissionService = require("../services/permission.service");
const authorize = (permissionCode) => {
  return async (req, res, next) => {
    try {
      if (!req.user?.role) {
        return next(new AppException(ApplicationCode.USER_ROLE_MISSING));
      }
      const rolePermissions = await permissionService.getRolePermissions(
        req.user.role,
      );
      if (!rolePermissions.includes(permissionCode)) {
        return next(
          new AppException(ApplicationCode.PERMISSION_REQUIRED, {
            permissionCode,
          }),
        );
      }
      next();
    } catch (error) {
      next(error);
    }
  };
};
module.exports = authorize;
