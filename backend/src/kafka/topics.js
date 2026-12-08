const kafka = require("./client");
const { safeErrorSummary } = require("../utils/safe-error");
const TOPIC_NAMES = {
  EXAM_SUBMITTED: "exam.submissions",
  LEARNING_ACTIVITY_COMPLETED: "learning.activity.completed",
  VOCAB_EVENTS: "vocab.learning.events",
};
async function ensureTopicsExist() {
  const admin = kafka.admin();
  try {
    await admin.connect();
    const existingTopics = await admin.listTopics();
    const requiredTopics = [
      {
        topic: TOPIC_NAMES.EXAM_SUBMITTED,
        numPartitions: 3,
        replicationFactor: 3,
      },
      {
        topic: TOPIC_NAMES.LEARNING_ACTIVITY_COMPLETED,
        numPartitions: 3,
        replicationFactor: 3,
      },
      {
        topic: TOPIC_NAMES.VOCAB_EVENTS,
        numPartitions: 3,
        replicationFactor: 3,
      },
    ];
    const topicsToCreate = requiredTopics.filter(
      (t) => !existingTopics.includes(t.topic),
    );
    if (topicsToCreate.length > 0) {
      console.log(
        `[Kafka Admin] Đang tự động tạo ${topicsToCreate.length} topic: ${topicsToCreate.map((t) => t.topic).join(", ")}...`,
      );
      await admin.createTopics({
        topics: topicsToCreate,
        waitForLeaders: true,
      });
      console.log(
        "[Kafka Admin] Đã tạo topic thành công và bầu Leader partitions xong!",
      );
    }
  } catch (err) {
    console.error(
      "[Kafka Admin] Kiểm tra/tạo topic thất bại:",
      safeErrorSummary(err),
    );
    throw err;
  } finally {
    try {
      await admin.disconnect();
    } catch (_) {}
  }
}
module.exports = {
  ...TOPIC_NAMES,
  ensureTopicsExist,
};
