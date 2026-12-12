const { randomUUID } = require("node:crypto");
const { performance } = require("node:perf_hooks");
const redis = require("../config/redis");
const repository = require("../repositories/monitoring.repository");
const policy = require("../constants/monitoring.constants");
function bounded(promise, milliseconds = policy.PROBE_TIMEOUT_MS) {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Monitoring timeout")), milliseconds); })]).finally(() => clearTimeout(timer));
}
async function recordAiTask(kind, success, durationMs) {
  if (!redis.isReady) return;
  try {
    await bounded(repository.recordAiTask(kind, success, durationMs));
  } catch {}
}
function startWorkerHeartbeat(modules) {
  const id = randomUUID();
  const key = `${policy.WORKER_PREFIX}${id}`;
  const beats = new Map();
  const states = modules.map(({ consumer }) => ({ groupId: consumer.monitorGroupId, status: "starting", lastHeartbeatAt: null }));
  const unsubscribe = [];
  modules.forEach(({ consumer }, index) => {
    unsubscribe.push(consumer.on(consumer.events.HEARTBEAT, () => { beats.set(index, Date.now()); states[index].status = "ready"; states[index].lastHeartbeatAt = new Date().toISOString(); }));
    unsubscribe.push(consumer.on(consumer.events.CRASH, () => { beats.delete(index); states[index].status = "unavailable"; }));
    unsubscribe.push(consumer.on(consumer.events.DISCONNECT, () => { beats.delete(index); states[index].status = "unavailable"; }));
  });
  let busy = false;
  const write = async () => {
    if (busy || !redis.isReady) return;
    busy = true;
    try {
      const now = Date.now();
      const ready = [...beats.values()].filter(time => now - time <= policy.HEARTBEAT_MAX_AGE_MS).length;
      await bounded(repository.writeWorker(key, { at: new Date(now).toISOString(), ready, expected: modules.length, consumers: states.map(state => ({ ...state, status: state.lastHeartbeatAt && now - Date.parse(state.lastHeartbeatAt) <= policy.HEARTBEAT_MAX_AGE_MS && state.status === "ready" ? "ready" : "unavailable" })) }));
    } catch {} finally { busy = false; }
  };
  const timer = setInterval(write, policy.HEARTBEAT_INTERVAL_MS);
  timer.unref();
  return async () => { clearInterval(timer); unsubscribe.forEach(off => off()); if (redis.isReady) await bounded(repository.removeWorker(key)).catch(() => {}); };
}
async function measure(action) {
  const start = performance.now();
  try { await bounded(action()); return { status: "ok", latencyMs: Math.round(performance.now() - start), checkedAt: new Date().toISOString() }; }
  catch { return { status: "unavailable", latencyMs: null, checkedAt: new Date().toISOString() }; }
}
module.exports = { bounded, recordAiTask, startWorkerHeartbeat, measure };
