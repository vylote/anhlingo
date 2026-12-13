const DEFAULT_LIST_ORDER = require("../../../shared/list-order.json");
const db = require("../config/db");
const User = require("../models/user.model");
class UserRepository {
  async findLogUsernames(ids) {
    if (!ids.length) return [];
    const { rows } = await db.query("SELECT id, username FROM users WHERE id = ANY($1::int[])", [ids]);
    return rows;
  }
  async findLogUserIds(search) {
    const { rows } = await db.query("SELECT id FROM users WHERE strpos(lower(username), lower($1)) > 0", [search]);
    return rows.map(row => row.id);
  }
  async findByUsername(username) {
    const query = `
      SELECT u.id, u.username, u.email, u.password_hash, u.created_at, u.tier, u.experience_level, u.learning_purpose, r.code AS role
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.username = $1
      LIMIT 1
    `;
    const result = await db.query(query, [username]);
    if (result.rows.length === 0) return null;
    return new User(result.rows[0]);
  }
  async findByEmail(email) {
    const query = `
      SELECT u.id, u.username, u.email, u.password_hash, u.created_at, u.tier, u.experience_level, u.learning_purpose, r.code AS role
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.email = $1
      LIMIT 1
    `;
    const result = await db.query(query, [email]);
    if (result.rows.length === 0) return null;
    return new User(result.rows[0]);
  }
  async findById(id) {
    const query = `
      SELECT u.id, u.username, u.email, u.created_at, u.tier, u.experience_level, u.learning_purpose, r.code AS role
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = $1
      LIMIT 1
    `;
    const result = await db.query(query, [id]);
    if (result.rows.length === 0) return null;
    return new User(result.rows[0]);
  }
  async create({ username, email, password_hash, role_id }) {
    const query = `
      INSERT INTO users (username, email, password_hash, role_id)
      VALUES ($1, $2, $3, $4)
      RETURNING id
    `;
    const values = [username, email, password_hash, role_id];
    const result = await db.query(query, values);
    return this.findById(result.rows[0].id);
  }
  async updateOnboarding(userId, { experience_level, learning_purpose, tier }) {
    const query = `
      UPDATE users 
      SET experience_level = $1,
          learning_purpose = $2,
          learning_goal = $2,
          tier = $3
      WHERE id = $4
    `;
    await db.query(query, [experience_level, learning_purpose, tier, userId]);
    return this.findById(userId);
  }
  async updateLearningPurpose(userId, purpose) {
    await db.query("UPDATE users SET learning_purpose = $1, learning_goal = $1 WHERE id = $2", [purpose, userId]);
    return this.findById(userId);
  }
  async updateTier(userId, tier) {
    const query = `
      UPDATE users 
      SET tier = $1 
      WHERE id = $2
      RETURNING *;
    `;
    const result = await db.query(query, [tier, userId]);
    return result.rows[0];
  }
  async findUsers({
    search = "",
    createdDays,
    role = "ALL",
    tier = "ALL",
    page = 1,
    limit = 10,
    sortBy = DEFAULT_LIST_ORDER.sortBy,
    order = DEFAULT_LIST_ORDER.order,
  }) {
    const columns = {
      id: "u.id",
      tier: "CASE u.tier WHEN 'BEGINNER' THEN 1 WHEN 'INTERMEDIATE' THEN 2 WHEN 'ADVANCED' THEN 3 END",
      created_at: "u.created_at",
    };
    const sortColumn = Object.hasOwn(columns, sortBy)
      ? columns[sortBy]
      : columns.id;
    const direction = order === "desc" ? "DESC" : "ASC";
    const idTieBreaker = sortColumn === columns.id ? "" : ", u.id ASC";
    const offset = (page - 1) * limit;
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    if (search?.trim()) {
      conditions.push(
        `(u.username ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex} OR u.id::text = $${paramIndex + 1})`,
      );
      params.push(`%${search.trim()}%`, search.trim());
      paramIndex += 2;
    }
    if (role && role !== "ALL") {
      conditions.push(`r.code = $${paramIndex}`);
      params.push(role);
      paramIndex++;
    }
    if (tier === "UNASSESSED") {
      conditions.push("u.tier IS NULL");
    } else if (tier && tier !== "ALL") {
      conditions.push(`u.tier = $${paramIndex}`);
      params.push(tier);
      paramIndex++;
    }
    if (createdDays === "7" || createdDays === "30" || createdDays === "90") {
      conditions.push(`u.created_at >= CURRENT_TIMESTAMP - ($${paramIndex}::int * interval '1 day')`);
      params.push(Number(createdDays));
      paramIndex++;
    }
    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const countQuery = `
      SELECT COUNT(*) AS total
      FROM users u
      JOIN roles r ON u.role_id = r.id
      ${whereClause}
    `;
    const countResult = await db.query(countQuery, params);
    const total = Number.parseInt(countResult.rows[0]?.total || 0, 10);
    const dataQuery = `
      SELECT 
        u.id, 
        u.username, 
        u.email, 
        u.tier, 
        u.experience_level, 
        u.learning_purpose, 
        u.created_at,
        r.id AS role_id,
        r.code AS role_code,
        r.name AS role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      ${whereClause}
      ORDER BY ${sortColumn} ${direction} NULLS LAST${idTieBreaker}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    const dataParams = [...params, limit, offset];
    const dataResult = await db.query(dataQuery, dataParams);
    return {
      users: dataResult.rows,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }
  async updateUserRole(userId, roleId) {
    const query = `
      UPDATE users
      SET role_id = $1
      WHERE id = $2
      RETURNING id, username, email, role_id
    `;
    const result = await db.query(query, [roleId, userId]);
    if (result.rows.length === 0) return null;
    return this.findById(userId);
  }
  async getUserStats() {
    const query = `
      SELECT 
        COUNT(*) AS total_users,
        COUNT(*) FILTER (WHERE r.code = 'STUDENT') AS total_students,
        COUNT(*) FILTER (WHERE r.code = 'ADMIN') AS total_admins,
        COUNT(*) FILTER (WHERE u.created_at >= NOW() - INTERVAL '7 days') AS new_users_week
      FROM users u
      JOIN roles r ON u.role_id = r.id
    `;
    const result = await db.query(query);
    const row = result.rows[0] || {};
    return {
      totalUsers: Number.parseInt(row.total_users || 0, 10),
      totalStudents: Number.parseInt(row.total_students || 0, 10),
      totalAdmins: Number.parseInt(row.total_admins || 0, 10),
      newUsersWeek: Number.parseInt(row.new_users_week || 0, 10),
    };
  }
}
module.exports = new UserRepository();
