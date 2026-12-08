const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");
const PERMISSION_GROUPS = {
  DICTIONARY: {
    name: "Từ điển & Thành ngữ",
    codes: ["VIEW_DICTIONARY", "MANAGE_WORDS", "VIEW_IDIOMS", "MANAGE_IDIOMS"],
  },
  LEARNING: {
    name: "Học tập & Ghi nhớ",
    codes: ["MANAGE_FLASHCARDS"],
  },
  TESTING: {
    name: "Thi cử & Đề thi",
    codes: ["TAKE_EXAMS", "MANAGE_EXAMS", "VIEW_ALL_RESULTS"],
  },
  SYSTEM: {
    name: "Hệ thống & Quản trị",
    codes: ["MANAGE_USERS"],
  },
};
const roleRepository = require("../repositories/role.repository");
const { parseBoundedInteger } = require("../utils/request-validation");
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
    const permissions =
      await roleRepository.findPermissionCodesByRoleCode(roleCode);
    await redisClient.set(cacheKey, JSON.stringify(permissions), {
      EX: ROLE_PERMISSIONS_TTL,
    });
    return permissions;
  }
  async clearRolePermissionsCache(roleCode) {
    await redisClient.del(`${ROLE_PERMISSIONS_KEY_PREFIX}${roleCode}`);
  }

  async getRolePermissionsData() {
    const [roles, allPermissions, matrixRows] = await Promise.all([
      roleRepository.findAll(),
      roleRepository.getAllPermissions(),
      roleRepository.getRolePermissionsMatrix(),
    ]);
    const permissionsWithGroup = allPermissions.map((perm) => {
      let groupKey = "OTHER";
      let groupName = "Khác";
      for (const [key, grp] of Object.entries(PERMISSION_GROUPS)) {
        if (grp.codes.includes(perm.code)) {
          groupKey = key;
          groupName = grp.name;
          break;
        }
      }
      return {
        ...perm,
        groupKey,
        groupName,
      };
    });
    const rolePermissionsMap = {};
    for (const role of roles) {
      rolePermissionsMap[role.id] = [];
    }
    for (const row of matrixRows) {
      if (rolePermissionsMap[row.role_id]) {
        rolePermissionsMap[row.role_id].push(row.permission_id);
      }
    }
    return {
      roles,
      permissions: permissionsWithGroup,
      rolePermissions: rolePermissionsMap,
      groups: Object.entries(PERMISSION_GROUPS).map(([key, val]) => ({
        key,
        name: val.name,
      })),
    };
  }

  async updateRolePermissions(roleId, permissionIds) {
    const id = parseBoundedInteger(roleId, {
      errorCode: ApplicationCode.ROLE_ID_INVALID,
    });
    const role = await roleRepository.findById(id);
    if (!role) {
      throw new AppException(ApplicationCode.ROLE_NOT_FOUND);
    }
    if (!Array.isArray(permissionIds))
      throw new AppException(ApplicationCode.INVALID_DATA);
    const permIds = [
      ...new Set(
        permissionIds.map((permissionId) => parseBoundedInteger(permissionId)),
      ),
    ];
    await roleRepository.updateRolePermissions(id, permIds);
    await this.clearRolePermissionsCache(role.code);
    return {
      roleId: id,
      roleCode: role.code,
      roleName: role.name,
      updatedPermissionIds: permIds,
    };
  }
}
module.exports = new PermissionService();
