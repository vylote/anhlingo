const kafka = require("../client");
const topics = require("../topics");
const { safeErrorSummary } = require("../../utils/safe-error");
const repository = require("../../repositories/gamification.repository");
const policy = require("../../constants/gamification.constants");
const { createMonitoredConsumer, markMessageFailure } = require("../monitored-consumer");
const consumer = createMonitoredConsumer(kafka, {
  groupId: "gamification-exp-group",
  allowAutoTopicCreation: true,
});
function calculateExpGained(activityType, score = 0) {
  switch (activityType) {
    case "LESSON_COMPLETED": {
      const baseExp = policy.LESSON_EXP;
      const bonusExp = score >= policy.LESSON_BONUS_SCORE ? policy.LESSON_BONUS_EXP : 0;
      return baseExp + bonusExp;
    }
    case "EXAM_SUBMITTED": {
      return Math.max(policy.MIN_EXAM_EXP, Math.round(Number(score) * 10));
    }
    case "FLASHCARD_REVIEWED": {
      return 0;
    }
    default:
      return 0;
  }
}
async function startGamificationExpConsumer() {
  await consumer.connect();
  console.log(
    "[Kafka Consumer] Đã kết nối Consumer Group: 'gamification-exp-group'",
  );
  await consumer.subscribe({
    topic: topics.LEARNING_ACTIVITY_COMPLETED,
    fromBeginning: false,
  });
  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      const rawValue = message.value.toString();
      try {
        const payload = JSON.parse(rawValue);
        const { userId, activityType, score = 0 } = payload;
        console.log(
          `\n[Kafka Consumer: Gamification] Nhận sự kiện từ Topic: ${topic} | Partition: ${partition} | Offset: ${message.offset}`,
        );
        const expGained = calculateExpGained(activityType, score);
        if (expGained === 0) return;
        const eventId = payload.eventId || `${topic}:${partition}:${message.offset}`;
        const at = payload.occurredAt || (message.timestamp ? new Date(Number(message.timestamp)) : new Date());
        const newTotalExp = await repository.applyActivity({ userId, amount: expGained, eventId, at });
        const level = Math.floor(newTotalExp / policy.EXP_PER_LEVEL) + 1;
        console.log(
          `[Kafka Consumer: Gamification Xong] User ID: ${userId} được cộng +${expGained} EXP | Tổng EXP: ${newTotalExp} (Cấp độ: ${level}) | Đã đồng bộ Bảng xếp hạng tuần`,
        );
      } catch (err) {
        markMessageFailure(err);
        console.error(
          "[Kafka Consumer: Gamification Error] Lỗi khi xử lý tích lũy EXP:",
          safeErrorSummary(err),
        );
        if (!(err instanceof SyntaxError)) throw err;
      }
    },
  });
}
module.exports = {
  consumer,
  startGamificationExpConsumer,
};
