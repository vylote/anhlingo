const kafka = require("../client");
const topics = require("../topics");
const { safeErrorSummary } = require("../../utils/safe-error");
const streakService = require("../../services/streak.service");
const redisClient = require("../../config/redis");
const { createMonitoredConsumer, markMessageFailure } = require("../monitored-consumer");
const consumer = createMonitoredConsumer(kafka, {
  groupId: "streak-tracker-group",
  allowAutoTopicCreation: true,
});
async function startStreakTrackerConsumer() {
  await consumer.connect();
  console.log(
    "[Kafka Consumer] Đã kết nối Consumer Group: 'streak-tracker-group'",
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
        const { userId, timezoneOffsetMinutes = 0, activityType } = payload;
        console.log(
          `\n[Kafka Consumer: Streak] Nhận sự kiện từ Topic: ${topic} | Partition: ${partition} | Offset: ${message.offset}`,
        );
        console.log(`   - Học viên ID: ${userId} | Hoạt động: ${activityType}`);
        const streakStatus = await streakService.recordActivity(
          userId,
          timezoneOffsetMinutes,
        );
        const cacheKey = `streak:cache:${userId}`;
        await redisClient.set(cacheKey, JSON.stringify(streakStatus), {
          EX: 24 * 3600,
        });
        console.log(
          `[Kafka Consumer: Streak Xong] User ID: ${userId} đạt chuỗi: ${streakStatus.currentStreak} ngày liên tiếp (Đã cache vào Redis '${cacheKey}')`,
        );
      } catch (err) {
        markMessageFailure(err);
        console.error(
          "[Kafka Consumer: Streak Error] Lỗi khi xử lý tính chuỗi Streak:",
          safeErrorSummary(err),
        );
        if (!(err instanceof SyntaxError)) throw err;
      }
    },
  });
}
module.exports = {
  consumer,
  startStreakTrackerConsumer,
};
