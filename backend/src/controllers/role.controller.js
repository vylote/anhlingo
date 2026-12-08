const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");
const roleRepository = require("../repositories/role.repository");

class RoleController {
  async getAllRoles(req, res, next) {
    try {
      const roles = await roleRepository.findAll();

      return ApiResponse.send(res, ApplicationCode.ROLES_FETCHED, roles);
    } catch (error) {
      next(error);
    }
  }

  async getRoles(req, res, next) {
    try {
      const roles = await roleRepository.findAll();
      return ApiResponse.send(res, ApplicationCode.ROLES_FETCHED, roles);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new RoleController();
