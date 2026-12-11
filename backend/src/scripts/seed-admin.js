const { BCRYPT_SALT_ROUNDS } = require("../constants/auth.constants");
require("../config/env");
const { safeErrorSummary } = require("../utils/safe-error");
const bcrypt = require("bcryptjs");
const db = require("../config/db");
async function seedAdmin() {
  const client = await db.pool.connect();
  try {
    console.log("Đang khởi tạo tài khoản Quản trị viên (ADMIN)...");
    const roleRes = await client.query(
      "SELECT id FROM roles WHERE code = 'ADMIN'",
    );
    if (roleRes.rows.length === 0) {
      throw new Error(
        "Không tìm thấy vai trò 'ADMIN' trong bảng roles! Hãy chạy seed_permissions.sql trước.",
      );
    }
    const adminRoleId = roleRes.rows[0].id;
    const passwordHash = await bcrypt.hash("admin123", BCRYPT_SALT_ROUNDS);
    const userRes = await client.query(
      `INSERT INTO users (username, email, password_hash, role_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (username) DO UPDATE
       SET role_id = EXCLUDED.role_id,
           password_hash = EXCLUDED.password_hash
       RETURNING id, username, email`,
      ["admin", "admin@anhlingo.com", passwordHash, adminRoleId],
    );
    console.log("Khởi tạo tài khoản ADMIN thành công!");
    console.log(`   - Username: ${userRes.rows[0].username}`);
    console.log(`   - Email: ${userRes.rows[0].email}`);
    console.log("Đăng nhập tại: http://localhost:5173/admin/login");
  } catch (err) {
    console.error("Lỗi khi khởi tạo tài khoản ADMIN:", safeErrorSummary(err));
    process.exit(1);
  } finally {
    client.release();
    await db.pool.end();
  }
}
seedAdmin().catch(error => {
  console.error("Tác vụ thất bại:", error?.name || "Error");
  process.exitCode = 1;
});
