const { randomUUID } = require("node:crypto");
const outbox = require("../../repositories/event-outbox.repository");
const deliveryPolicy = require("../../constants/event-delivery.constants");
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
async function sendEvent(topic, payload) {
  const producer = await getProducer();
  await producer.send({ topic, messages: [{ key: String(payload.userId), value: JSON.stringify(payload), headers: { "event-type": payload.eventType, source: "anhlingo-api", timestamp: payload.occurredAt } }] });
}
async function publishEvents(topic, events, defaultEventType) {
  if (!events?.length) return true;
  const prepared = events.map(payload => ({ ...payload, eventId: payload.eventId || randomUUID(), occurredAt: payload.occurredAt || new Date().toISOString(), eventType: payload.eventType || defaultEventType }));
  await outbox.enqueue(topic, prepared);
  await outbox.deliver(sendEvent, prepared.map(event => event.eventId));
  return true;
}
function startOutboxRelay() {
  let pending = null;
  const flush = () => {
    if (pending) return;
    pending = outbox.deliver(sendEvent).catch(error => console.warn("[Outbox]", safeErrorSummary(error))).finally(() => { pending = null; });
  };
  const timer = setInterval(flush, deliveryPolicy.INTERVAL_MS);
  timer.unref();
  flush();
  return async () => { clearInterval(timer); if (pending) await pending; if (connection) { const producer = await connection.catch(() => null); await producer?.disconnect(); } };
}
module.exports = { publishEvents, startOutboxRelay };
