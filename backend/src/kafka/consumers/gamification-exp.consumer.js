const kafka = require("../client");
const topics = require("../topics");
const { safeErrorSummary } = require("../../utils/safe-error");
const repository = require("../../repositories/gamification.repository");
const { calculateExpGained, resolveXpSettings } = require("../../constants/xp-settings");
const settings = require("../../services/system-setting.service");
const { createMonitoredConsumer, markMessageFailure } = require("../monitored-consumer");
const consumer = createMonitoredConsumer(kafka, {
  groupId: "gamification-exp-group",
  allowAutoTopicCreation: true,
});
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
        if (activityType !== "LESSON_COMPLETED" && activityType !== "EXAM_SUBMITTED") return;
        const xp = resolveXpSettings(await settings.getSettingsMap());
        const expGained = calculateExpGained(activityType, score, xp);
        if (expGained === 0) return;
        const eventId = payload.eventId || `${topic}:${partition}:${message.offset}`;
        const at = payload.occurredAt || (message.timestamp ? new Date(Number(message.timestamp)) : new Date());
        const newTotalExp = await repository.applyActivity({ userId, amount: expGained, eventId, at });
        const level = Math.floor(newTotalExp / xp["xp.per_level"]) + 1;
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
