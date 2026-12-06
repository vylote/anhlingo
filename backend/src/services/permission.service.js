const roleRepository = require("../repositories/role.repository");
const redisClient = require("../config/redis");
const ROLE_PERMISSIONS_KEY_PREFIX = "role_permissions:";
const ROLE_PERMISSIONS_TTL = 3600;
class PermissionService {
  async getRolePermissions(roleCode) {
    const cacheKey = `${ROLE_PERMISSIONS_KEY_PREFIX}${roleCode}`;
    const cached = await redisClient.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }
    const permissions = await roleRepository.findPermissionCodesByRoleCode(roleCode);
    await redisClient.set(cacheKey, JSON.stringify(permissions), {
      EX: ROLE_PERMISSIONS_TTL
    });
    return permissions;
  }
  async clearRolePermissionsCache(roleCode) {
    await redisClient.del(`${ROLE_PERMISSIONS_KEY_PREFIX}${roleCode}`);
  }
}
module.exports = new PermissionService();
