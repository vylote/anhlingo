const {
  mapSeries
} = require("../utils/async-series");
const db = require("../config/db");
const {
  safeErrorSummary
} = require("../utils/safe-error");
const DEFAULT_SETTINGS = require("../../../shared/default-settings.json");
async function initSettingsTable() {
  console.log("--- Bắt đầu khởi tạo bảng system_settings ---");
  await db.query(`
    CREATE TABLE IF NOT EXISTS system_settings (
      key VARCHAR(100) PRIMARY KEY,
      value TEXT NOT NULL,
      data_type VARCHAR(20) NOT NULL DEFAULT 'string',
      group_name VARCHAR(50) NOT NULL,
      label VARCHAR(255) NOT NULL,
      description TEXT,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );
  `);
  console.log("Bảng system_settings đã sẵn sàng.");
  await mapSeries(DEFAULT_SETTINGS, async item => {
    await db.query(`
      INSERT INTO system_settings (key, value, data_type, group_name, label, description, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
      ON CONFLICT (key) DO UPDATE 
      SET label = EXCLUDED.label,
          description = EXCLUDED.description,
          group_name = EXCLUDED.group_name,
          data_type = EXCLUDED.data_type;
      `, [item.key, item.value, item.data_type, item.group_name, item.label, item.description]);
  });
  console.log(`Đã nạp thành công ${DEFAULT_SETTINGS.length} cấu hình hệ thống ban đầu.`);
}
if (require.main === module) {
  initSettingsTable().then(() => {
    console.log("Khởi tạo cấu hình hoàn tất!");
    process.exit(0);
  }).catch(err => {
    console.error("Lỗi khi khởi tạo cấu hình:", safeErrorSummary(err));
    process.exit(1);
  });
}
module.exports = {
  initSettingsTable,
  DEFAULT_SETTINGS
};
