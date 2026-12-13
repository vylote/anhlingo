const path = require("node:path");
require("../config/env");
const { safeErrorSummary } = require("../utils/safe-error");
const fs = require("node:fs/promises");
const db = require("../config/db");

const SEEDS = new Map([
  ["seed_learning_path_policy.sql", path.resolve(__dirname, "../../../dbchangelog/seeds/seed_learning_path_policy.sql")],
]);
async function runSqlSeed() {
  try {
    const requested = process.argv[2] || "seed_learning_path_policy.sql";
    const filename = path.basename(requested);
    const approved = SEEDS.get(filename);
    if (!approved) throw new Error("Script SQL không thuộc danh sách seed được phép.");
    const supplied = path.isAbsolute(requested) ? requested : path.resolve(process.cwd(), requested);
    if (requested !== filename && supplied !== approved) throw new Error("Đường dẫn seed không hợp lệ.");
    const sqlContent = await fs.readFile(approved, "utf8");
    await db.query(sqlContent);
    console.log("Thực thi seed SQL thành công.");
  } catch (error) {
    console.error("Lỗi seed SQL:", safeErrorSummary(error));
    process.exitCode = 1;
  } finally {
    await db.pool.end();
  }
}
runSqlSeed().catch(error => {
  console.error("Lỗi đóng kết nối seed:", safeErrorSummary(error));
  process.exitCode = 1;
});
