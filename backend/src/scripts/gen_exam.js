const {
  mapSeries
} = require("../utils/async-series");
const {
  setTimeout: sleep
} = require("node:timers/promises");
const {
  requestAiJson
} = require("../utils/ai-json-request");
const {
  generatePlannedQuestions
} = require("../utils/generate-exam-questions");
const {
  policy: examPolicy,
  getExamPlan
} = require("../constants/exam-question.constants");
require("../config/env");
const {
  safeErrorSummary
} = require("../utils/safe-error");
const db = require("../config/db");
const {
  isEnglishExamQuestion,
  hasMixedQuestionTypes,
  selectGeneratedQuestions
} = require("../utils/exam-question-validation");
const examRepository = require("../repositories/exam.repository");
const topicRepository = require("../repositories/topic.repository");
const GROQ_API_KEY = process.env.GROQ_API_KEY;
function parseArgs() {
  const args = Object.fromEntries(process.argv.slice(2).map(a => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  }));
  const isPlacement = !!args.placement;
  let topicIds = [];
  if (!isPlacement) {
    if (args.topics && args.topics !== true) {
      if (args.topics.includes("-")) {
        const [from, to] = args.topics.split("-").map(Number);
        topicIds = Array.from({
          length: to - from + 1
        }, (_, i) => from + i);
      } else {
        topicIds = args.topics.split(",").map(Number);
      }
    } else {
      topicIds = Array.from({
        length: 36
      }, (_, i) => i + 1);
    }
  }
  return {
    isPlacement,
    topicIds,
    count: Number(args.count) || (isPlacement ? 30 : examPolicy.minQuestions),
    duration: args.duration ? Number(args.duration) : null,
    force: !!args.force,
    sets: Math.max(1, Number(args.sets || args["exams-per-topic"]) || 1)
  };
}
const callGroq = requestAiJson;
function validateQuestions(parsed, expectedCount) {
  const selected = selectGeneratedQuestions(parsed, expectedCount);
  parsed = {
    questions: selected
  };
  if (!Array.isArray(parsed?.questions) || !parsed.questions.length || !parsed.questions.every(isEnglishExamQuestion) || expectedCount && parsed.questions.length !== expectedCount || expectedCount >= 3 && !hasMixedQuestionTypes(parsed.questions)) {
    throw new Error("Đề phải đủ số câu, các câu hỏi và lựa chọn bằng tiếng Anh, không dùng mẫu thiếu ngữ cảnh.");
  }
  return parsed.questions;
}
async function examExistsForTopic(topicId) {
  const {
    rows
  } = await db.query("SELECT id FROM exams WHERE topic_id = $1 AND exam_type = 'TOPIC' LIMIT 1", [topicId]);
  return rows[0] || null;
}
async function placementExamExists() {
  const {
    rows
  } = await db.query("SELECT id FROM exams WHERE exam_type = 'PLACEMENT' LIMIT 1");
  return rows[0] || null;
}
async function saveExam({
  topicId,
  title,
  duration,
  examType,
  questions
}) {
  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    const examRes = await client.query(`INSERT INTO exams (topic_id, title, duration, exam_type) VALUES ($1, $2, $3, $4) RETURNING id`, [topicId, title, duration, examType]);
    const examId = examRes.rows[0].id;
    await mapSeries(questions, async q => {
      await client.query(`INSERT INTO questions (exam_id, question_text, option_a, option_b, option_c, option_d, question_type, accepted_answers, correct_option)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`, [examId, q.question_text, q.option_a ?? "", q.option_b ?? "", q.option_c ?? "", q.option_d ?? "", q.question_type || "SINGLE_CHOICE", JSON.stringify(q.accepted_answers || []), q.correct_option]);
    });
    await client.query("COMMIT");
    return examId;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
async function runPlacementGeneration({
  count,
  duration,
  force
}) {
  if (!force) {
    const existing = await placementExamExists();
    if (existing) {
      console.log(`Bài Placement đã tồn tại (id=${existing.id}), bỏ qua. Dùng --force để tạo lại.`);
      return;
    }
  }
  console.log("Đang lấy mẫu chủ đề theo từng mức độ khó...");
  const [beginnerTopics, intermediateTopics, advancedTopics] = await Promise.all([topicRepository.findSampleByDifficulty("BEGINNER", 5), topicRepository.findSampleByDifficulty("INTERMEDIATE", 5), topicRepository.findSampleByDifficulty("ADVANCED", 5)]);
  const topicsByTier = {
    BEGINNER: beginnerTopics,
    INTERMEDIATE: intermediateTopics,
    ADVANCED: advancedTopics
  };
  if (beginnerTopics.length === 0 && intermediateTopics.length === 0 && advancedTopics.length === 0) {
    console.error("Không tìm thấy topic nào có difficulty được gán. Chạy migration + UPDATE topics.difficulty trước.");
    return;
  }
  console.log(`Đang sinh ${count} câu hỏi Placement qua Groq (${process.env.GROQ_MODEL || "mặc định nhà cung cấp"})...`);
  try {
    const questions = validateQuestions({
      questions: await generatePlannedQuestions(`Placement test covering A1 to C2. Topics: ${JSON.stringify(topicsByTier)}`, count, callGroq)
    }, count);
    const examId = await saveExam({
      topicId: null,
      title: "Bài kiểm tra đầu vào (Placement Test)",
      duration,
      examType: "PLACEMENT",
      questions
    });
    console.log(`Tạo bài Placement id=${examId} với ${questions.length} câu hỏi.`);
  } catch (err) {
    console.error("Lỗi sinh bài Placement:", safeErrorSummary(err));
  }
}
async function generateQuestionsFromDb(topic, count) {
  const candidates = await examRepository.findReusableQuestionsByTopic(topic.id);
  const questions = selectGeneratedQuestions({
    questions: candidates.sort(() => Math.random() - 0.5)
  }, count);
  if (questions.length !== count) throw new Error("Ngân hàng chưa đủ câu hỏi tiếng Anh hợp lệ. Cấu hình AI để sinh đề mới.");
  return questions;
}
async function runTopicGeneration({
  topicIds,
  count,
  duration,
  force,
  sets = 1
}) {
  let okCount = 0;
  let failCount = 0;
  await mapSeries(topicIds, async topicId => {
    const topic = await topicRepository.findById(topicId);
    if (!topic) {
      console.warn(`[Topic ${topicId}] Không tồn tại, bỏ qua.`);
      return;
    }
    if (!force) {
      const {
        rows: existingExams
      } = await db.query("SELECT id FROM exams WHERE topic_id = $1 AND exam_type = 'TOPIC'", [topicId]);
      if (existingExams.length >= sets) {
        console.log(`[Topic ${topicId}] "${topic.title}" đã có ${existingExams.length} đề thi, bỏ qua. Dùng --force để tạo lại.`);
        return;
      }
    } else {
      const {
        rows: existingExams
      } = await db.query("SELECT id FROM exams WHERE topic_id = $1 AND exam_type = 'TOPIC'", [topicId]);
      await mapSeries(existingExams, async ex => {
        await db.query("DELETE FROM questions WHERE exam_id = $1", [ex.id]);
        await db.query("DELETE FROM exam_answers WHERE session_id IN (SELECT id FROM exam_sessions WHERE exam_id = $1)", [ex.id]).catch(() => {});
        await db.query("DELETE FROM exam_results WHERE exam_id = $1", [ex.id]).catch(() => {});
        await db.query("DELETE FROM exam_sessions WHERE exam_id = $1", [ex.id]).catch(() => {});
        await db.query("DELETE FROM exams WHERE id = $1", [ex.id]);
      });
    }
    await mapSeries(Array.from({
      length: sets
    }, (_, index) => index + 1), async setIdx => {
      try {
        let questions;
        if (GROQ_API_KEY) {
          console.log(`[Topic ${topicId}] "${topic.title}" (Bộ đề ${setIdx}/${sets}): đang gọi Groq...`);
          questions = validateQuestions({
            questions: await generatePlannedQuestions(`${topic.title}. ${topic.description || ""}`, count, callGroq)
          }, count);
        } else {
          console.log(`[Topic ${topicId}] "${topic.title}" (Bộ đề ${setIdx}/${sets}): đang lấy câu hỏi tiếng Anh có sẵn từ DB...`);
          questions = await generateQuestionsFromDb(topic, count);
        }
        const title = sets > 1 ? `Đề số ${setIdx}: ${topic.title}` : `Đề thi: ${topic.title}`;
        const examId = await saveExam({
          topicId: topic.id,
          title,
          duration,
          examType: "TOPIC",
          questions
        });
        console.log(`Tạo đề id=${examId}"${title}"với ${questions.length} câu hỏi tiếng Anh chuẩn.`);
        okCount++;
      } catch (err) {
        console.error(`Lỗi tạo bộ đề ${setIdx}:`, safeErrorSummary(err));
        failCount++;
      }
      if (GROQ_API_KEY) {
        await sleep(2500);
      }
    });
  });
  console.log(`\nHoàn tất. Thành công: ${okCount}, thất bại: ${failCount}.`);
}
async function main() {
  const {
    isPlacement,
    topicIds,
    count,
    duration,
    force,
    sets
  } = parseArgs();
  const plan = getExamPlan(count);
  const effectiveDuration = duration ?? plan.minimumDurationMinutes;
  if (!Number.isInteger(effectiveDuration) || effectiveDuration < plan.minimumDurationMinutes || effectiveDuration > examPolicy.maxDurationMinutes) throw new Error(`Đề ${count} câu cần từ ${plan.minimumDurationMinutes} đến ${examPolicy.maxDurationMinutes} phút.`);
  if (isPlacement) {
    await runPlacementGeneration({
      count,
      duration: effectiveDuration,
      force
    });
  } else {
    console.log(`Sinh câu hỏi cho ${topicIds.length} chủ đề, mỗi chủ đề ${sets} bộ đề, mỗi đề ${count} câu (model: ${process.env.GROQ_MODEL || "mặc định nhà cung cấp"})...\n`);
    await runTopicGeneration({
      topicIds,
      count,
      duration: effectiveDuration,
      force,
      sets
    });
  }
  await db.pool.end();
  process.exit(0);
}
main().catch(async err => {
  console.error("Lỗi không xử lý được:", safeErrorSummary(err));
  try {
    await db.pool.end();
  } catch (_) {}
  process.exit(1);
});
