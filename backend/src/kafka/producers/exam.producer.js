const {
  Partitioners
} = require("kafkajs");
const kafka = require("../client");
const topics = require("../topics");
const { safeErrorSummary } = require("../../utils/safe-error");
let connection = null;
async function getProducer() {
  if (!connection) {
    const candidate = kafka.producer({
      createPartitioner: Partitioners.DefaultPartitioner,
      allowAutoTopicCreation: true,
      transactionTimeout: 30000
    });
    connection = candidate.connect().then(() => candidate).catch(async error => {
      connection = null;
      await candidate.disconnect().catch(() => false);
      throw error;
    });
  }
  return connection;
}
async function publishExamSubmitted(payload) {
  try {
    const prod = await getProducer();
    await prod.send({
      topic: topics.EXAM_SUBMITTED,
      messages: [{
        key: String(payload.userId),
        value: JSON.stringify(payload),
        headers: {
          "event-type": "EXAM_SUBMITTED",
          "source": "anhlingo-api",
          "timestamp": Date.now().toString()
        }
      }]
    });
    console.log(`[Kafka Producer] Đã bắn event [${topics.EXAM_SUBMITTED}] cho User ID: ${payload.userId}, Session ID: ${payload.sessionId}, Điểm: ${payload.score}/10`);
    return true;
  } catch (err) {
    console.warn(`[Kafka Producer Warning] Không thể gửi message vào topic '${topics.EXAM_SUBMITTED}':`, safeErrorSummary(err));
    return false;
  }
}
module.exports = {
  publishExamSubmitted
};
