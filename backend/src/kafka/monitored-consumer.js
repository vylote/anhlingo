const { AsyncLocalStorage } = require("node:async_hooks");
const { performance } = require("node:perf_hooks");
const repository = require("../repositories/monitoring.repository");
const redis = require("../config/redis");
const context = new AsyncLocalStorage();
function markMessageFailure(error) {
  const state = context.getStore();
  if (state) state.error = error;
}
function createMonitoredConsumer(kafka, options) {
  const consumer = kafka.consumer(options);
  consumer.monitorGroupId = options.groupId;
  const run = consumer.run.bind(consumer);
  consumer.run = config => run({ ...config, eachMessage: async event => {
    const state = { error: null };
    const start = performance.now();
    try { return await context.run(state, () => config.eachMessage(event)); }
    catch (error) { state.error = error; throw error; }
    finally {
      if (redis.isReady) repository.recordConsumer(options.groupId, {
        at: new Date().toISOString(), topic: event.topic, partition: event.partition,
        offset: event.message.offset, durationMs: Math.round(performance.now() - start),
        outcome: state.error ? "FAILED" : "COMPLETED",
        error: state.error ? String(state.error.code || state.error.name || "Error").slice(0, 100) : null,
      }).catch(() => {});
    }
  } });
  return consumer;
}
module.exports = { createMonitoredConsumer, markMessageFailure };
