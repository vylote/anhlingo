const {
  mapSeries
} = require("../utils/async-series");
require("../config/env");
const {
  safeErrorSummary
} = require("../utils/safe-error");
const db = require("../config/db");
const PLACEMENT_QUESTIONS = require("../constants/placement-questions.json");
async function seedPlacementExam() {
  const client = await db.pool.connect();
  try {
    console.log("Bắt đầu quá trình seed bài kiểm tra đầu vào (Placement Test)...");
    await client.query("BEGIN");
    const existing = await client.query("SELECT id FROM exams WHERE exam_type = 'PLACEMENT'");
    if (existing.rows.length > 0) {
      const oldId = existing.rows[0].id;
      console.log(`Phát hiện bài Placement cũ (ID: ${oldId}). Đang làm mới...`);
      await client.query("DELETE FROM exams WHERE id = $1", [oldId]);
    }
    const examRes = await client.query(`INSERT INTO exams (topic_id, title, duration, exam_type)
       VALUES (NULL, 'Bài kiểm tra đầu vào (Placement Test)', 25, 'PLACEMENT')
       RETURNING id, title, duration, exam_type`);
    const exam = examRes.rows[0];
    console.log(`Đã tạo đề thi: [ID: ${exam.id}]"${exam.title}"(${exam.duration} phút)`);
    await mapSeries(PLACEMENT_QUESTIONS, async q => {
      await client.query(`INSERT INTO questions (exam_id, question_text, option_a, option_b, option_c, option_d, correct_option)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`, [exam.id, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_option]);
    });
    await client.query("COMMIT");
    console.log(`Đã nạp thành công ${PLACEMENT_QUESTIONS.length} câu hỏi trắc nghiệm chuẩn hóa.`);
    console.log("   - 10 câu DỄ (Beginner)");
    console.log("   - 10 câu TRUNG BÌNH (Intermediate)");
    console.log("   - 10 câu KHÓ (Advanced)");
    console.log("\n SEED PLACEMENT EXAM THÀNH CÔNG VÀ SẴN SÀNG SỬ DỤNG!");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Lỗi khi seed bài Placement Test:", safeErrorSummary(err));
    process.exit(1);
  } finally {
    client.release();
    await db.pool.end();
  }
}
seedPlacementExam().catch(error => {
  console.error("Tác vụ thất bại:", error?.name || "Error");
  process.exitCode = 1;
});
