const {
  mapSeries
} = require("../utils/async-series");
const db = require("../config/db");
const Role = require("../models/role.model");
class RoleRepository {
  async findByCode(code) {
    const query = "SELECT id, code, name FROM roles WHERE code = $1 LIMIT 1";
    const result = await db.query(query, [code]);
    if (result.rows.length === 0) return null;
    return result.rows[0];
  }
  async findById(id) {
    const query = "SELECT id, code, name FROM roles WHERE id = $1 LIMIT 1";
    const result = await db.query(query, [id]);
    if (result.rows.length === 0) return null;
    return result.rows[0];
  }
  async findPermissionCodesByRoleCode(roleCode) {
    const query = `
      SELECT p.code
      FROM permissions p
      JOIN role_permissions rp ON rp.permission_id = p.id
      JOIN roles r ON r.id = rp.role_id
      WHERE r.code = $1
      ORDER BY p.id ASC
    `;
    const result = await db.query(query, [roleCode]);
    return result.rows.map(row => row.code);
  }
  async findAll() {
    const query = `SELECT id, code, name, description FROM roles ORDER BY id ASC`;
    const result = await db.query(query);
    return result.rows.map(row => new Role(row));
  }
  async getAllPermissions() {
    const query = `SELECT id, code, name, description FROM permissions ORDER BY id ASC`;
    const result = await db.query(query);
    return result.rows;
  }
  async getRolePermissionsMatrix() {
    const query = `
      SELECT rp.role_id, rp.permission_id, p.code AS permission_code, r.code AS role_code
      FROM role_permissions rp
      JOIN roles r ON r.id = rp.role_id
      JOIN permissions p ON p.id = rp.permission_id
      ORDER BY rp.role_id ASC, rp.permission_id ASC
    `;
    const result = await db.query(query);
    return result.rows;
  }
  async updateRolePermissions(roleId, permissionIds) {
    const client = await db.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("DELETE FROM role_permissions WHERE role_id = $1", [roleId]);
      if (Array.isArray(permissionIds) && permissionIds.length > 0) {
        await mapSeries(permissionIds, async permId => {
          await client.query("INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [roleId, Number.parseInt(permId, 10)]);
        });
      }
      await client.query("COMMIT");
      return true;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
}
module.exports = new RoleRepository();
