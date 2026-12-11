const { Partitioners } = require("kafkajs");
const kafka = require("../client");
const { safeErrorSummary } = require("../../utils/safe-error");
let connection = null;
function getProducer() {
  if (!connection) {
    const candidate = kafka.producer({
      createPartitioner: Partitioners.DefaultPartitioner,
      allowAutoTopicCreation: true,
      transactionTimeout: 30000,
    });
    connection = candidate.connect().then(() => candidate).catch(async error => {
      connection = null;
      await candidate.disconnect().catch(() => false);
      throw error;
    });
  }
  return connection;
}
async function publishEvents(topic, events, defaultEventType) {
  if (!events?.length) return true;
  try {
    const producer = await getProducer();
    await producer.send({
      topic,
      messages: events.map(payload => ({
        key: String(payload.userId),
        value: JSON.stringify(payload),
        headers: {
          "event-type": payload.eventType || defaultEventType,
          source: "anhlingo-api",
          timestamp: Date.now().toString(),
        },
      })),
    });
    console.log("[Kafka Producer] Đã gửi sự kiện học tập.");
    return true;
  } catch (error) {
    console.warn("[Kafka Producer] Không thể gửi sự kiện:", safeErrorSummary(error));
    return false;
  }
}
module.exports = { publishEvents };
