const kafka = require("../client");
const topics = require("../topics");
const { safeErrorSummary } = require("../../utils/safe-error");
const redisClient = require("../../config/redis");
const { createMonitoredConsumer, markMessageFailure } = require("../monitored-consumer");
const consumer = createMonitoredConsumer(kafka, {
  groupId: "vocab-analytics-group",
  allowAutoTopicCreation: true,
});
async function startVocabAnalyticsConsumer() {
  await consumer.connect();
  console.log(
    "[Kafka Consumer] Đã kết nối Consumer Group: 'vocab-analytics-group'",
  );
  await consumer.subscribe({
    topic: topics.VOCAB_EVENTS,
    fromBeginning: false,
  });
  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      const rawValue = message.value.toString();
      try {
        const payload = JSON.parse(rawValue);
        const { userId, wordId, word = "", eventType } = payload;
        if (!wordId) return;
        console.log(
          `\n[Kafka Consumer: Analytics] Nhận sự kiện từ Topic: ${topic} | Partition: ${partition} | Offset: ${message.offset}`,
        );
        const userWeakKey = `analytics:weak_words:user:${userId}`;
        const userFailCount = await redisClient.zIncrBy(
          userWeakKey,
          1,
          String(wordId),
        );
        const globalWeakKey = "analytics:weak_words:global";
        const globalFailCount = await redisClient.zIncrBy(
          globalWeakKey,
          1,
          String(wordId),
        );
        if (word) {
          await redisClient.hSet(`word:meta:${wordId}`, {
            id: String(wordId),
            word: String(word),
          });
        }
        console.log(
          `[Kafka Consumer: Analytics Xong] Từ '${word || wordId}' | Loại lỗi: ${eventType} | Lần sai cá nhân: ${userFailCount} | Toàn hệ thống: ${globalFailCount}`,
        );
      } catch (err) {
        markMessageFailure(err);
        console.error(
          "[Kafka Consumer: Analytics Error] Lỗi khi xử lý thống kê từ vựng:",
          safeErrorSummary(err),
        );
        if (!(err instanceof SyntaxError)) throw err;
      }
    },
  });
}
module.exports = {
  consumer,
  startVocabAnalyticsConsumer,
};
