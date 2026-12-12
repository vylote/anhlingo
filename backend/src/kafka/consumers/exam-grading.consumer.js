const kafka = require("../client");
const topics = require("../topics");
const { safeErrorSummary } = require("../../utils/safe-error");
const redisClient = require("../../config/redis");
const { CACHE_PREFIX, CACHE_TTL_SECONDS, FAILED_TTL_SECONDS } = require("../../constants/exam-feedback.constants");
const { generateExamFeedback } = require("../../utils/generate-exam-feedback");
const { createMonitoredConsumer, markMessageFailure } = require("../monitored-consumer");
const consumer = createMonitoredConsumer(kafka, {
  groupId: "exam-ai-evaluation-group",
  allowAutoTopicCreation: true,
  sessionTimeout: 60000,
});
async function startExamGradingConsumer() {
  await consumer.connect();
  console.log(
    "[Kafka Consumer] Đã kết nối Consumer Group:'exam-ai-evaluation-group'",
  );
  await consumer.subscribe({
    topic: topics.EXAM_SUBMITTED,
    fromBeginning: false,
  });
  await consumer.run({
    eachMessage: async ({ topic, partition, message, heartbeat }) => {
      const rawValue = message.value.toString();
      try {
        const payload = JSON.parse(rawValue);
        const cacheKey = `${CACHE_PREFIX}${payload.sessionId}`;
        if (await redisClient.get(cacheKey)) return;
        console.log(
          `\n[Kafka Consumer Nhận Việc] Topic: ${topic} | Partition: ${partition} | Offset: ${message.offset}`,
        );
        console.log(`   - Học viên ID: ${payload.userId}`);
        console.log(`   - Phiên làm bài ID: ${payload.sessionId}`);
        console.log(
          `   - Điểm số: ${payload.score}/10 (Số câu sai: ${payload.wrongQuestions?.length || 0})`,
        );
        console.log("   Đang tạo giải thích đáp án...");
        const feedback = await generateExamFeedback(payload, heartbeat);
        if (feedback.status === "FAILED") markMessageFailure({ code: "AI_FEEDBACK_FAILED" });
        await redisClient.set(cacheKey, JSON.stringify(feedback), {
          EX: feedback.status === "FAILED" ? FAILED_TTL_SECONDS : CACHE_TTL_SECONDS,
        });
        console.log(
          `[Kafka Consumer Xong Việc] ${feedback.status} — đã lưu phản hồi vào Redis:'${cacheKey}'`,
        );
      } catch (err) {
        markMessageFailure(err);
        console.error(
          "[Kafka Consumer Error] Xử lý message thất bại:",
          safeErrorSummary(err),
        );
        if (!(err instanceof SyntaxError)) throw err;
      }
    },
  });
}
module.exports = {
  consumer,
  startExamGradingConsumer,
};
