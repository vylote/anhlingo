const redis = require("../config/redis");
const policy = require("../constants/monitoring.constants");
class MonitoringRepository {
  recordConsumer(groupId, event) {
    const config = require("../constants/worker-monitoring.constants");
    const key = `${config.PREFIX}${groupId}:${event.at.slice(0, 10)}`;
    const batch = redis.multi().hIncrBy(key, event.outcome === "FAILED" ? "failed" : "completed", 1).hIncrBy(key, "durationMs", event.durationMs).expire(key, policy.METRIC_TTL_SECONDS).set(`${config.PREFIX}${groupId}:last`, JSON.stringify(event), { EX: policy.METRIC_TTL_SECONDS });
    if (event.error) batch.set(`${config.PREFIX}${groupId}:error`, JSON.stringify(event), { EX: policy.METRIC_TTL_SECONDS });
    return batch.exec();
  }
  async readConsumers(client, days) {
    const config = require("../constants/worker-monitoring.constants");
    return Promise.all(config.GROUPS.map(async group => {
      const daily = await Promise.all(Array.from({ length: days }, (_, offset) => {
        const date = new Date(); date.setUTCDate(date.getUTCDate() - offset);
        return client.hGetAll(`${config.PREFIX}${group.groupId}:${date.toISOString().slice(0, 10)}`);
      }));
      const total = daily.reduce((sum, day) => ({ completed: sum.completed + Number(day.completed || 0), failed: sum.failed + Number(day.failed || 0), durationMs: sum.durationMs + Number(day.durationMs || 0) }), { completed: 0, failed: 0, durationMs: 0 });
      const [last, error] = await client.mGet([`${config.PREFIX}${group.groupId}:last`, `${config.PREFIX}${group.groupId}:error`]);
      return { ...group, ...total, averageMs: total.completed + total.failed ? Math.round(total.durationMs / (total.completed + total.failed)) : null, last: last ? JSON.parse(last) : null, lastError: error ? JSON.parse(error) : null };
    }));
  }
  async readLag(admin) {
    const { GROUPS } = require("../constants/worker-monitoring.constants");
    return Promise.all(GROUPS.map(async group => {
      try {
        const [latest, offsets] = await Promise.all([admin.fetchTopicOffsets(group.topic), admin.fetchOffsets({ groupId: group.groupId, topics: [group.topic] })]);
        const committed = offsets.find(item => item.topic === group.topic)?.partitions || [];
        const partitions = latest.map(part => {
          const offset = committed.find(item => item.partition === part.partition)?.offset;
          const lag = offset == null || BigInt(offset) < 0n ? null : String(BigInt(part.high) > BigInt(offset) ? BigInt(part.high) - BigInt(offset) : 0n);
          return { partition: part.partition, lag };
        });
        return { groupId: group.groupId, partitions, lag: partitions.some(item => item.lag === null) ? null : String(partitions.reduce((sum, item) => sum + BigInt(item.lag), 0n)) };
      } catch { return { groupId: group.groupId, lag: null, partitions: [] }; }
    }));
  }
  ping(client) { return client.ping(); }
  recordAiTask(kind, success, durationMs) {
    const key = `${policy.AI_PREFIX}${new Date().toISOString().slice(0, 10)}`;
    return redis.multi().hIncrBy(key, success ? "success" : "failed", 1).hIncrBy(key, "durationMs", Math.round(durationMs)).hIncrBy(key, `kind:${kind}`, 1).expire(key, policy.METRIC_TTL_SECONDS).exec();
  }
  writeWorker(key, value) { return redis.set(key, JSON.stringify(value), { EX: policy.HEARTBEAT_TTL_SECONDS }); }
  removeWorker(key) { return redis.del(key); }
  async readSnapshot(client, days) {
        let ai = null;
        const keys = [];
        for await (const batch of client.scanIterator({ MATCH: `${policy.WORKER_PREFIX}*`, COUNT: 20 })) {
          keys.push(...(Array.isArray(batch) ? batch : [batch]));
          if (keys.length >= 20) break;
        }
        const values = keys.length ? await client.mGet(keys.slice(0, 20)) : [];
        const instances = values.filter(Boolean).map(value => JSON.parse(value)).filter(item => Number.isFinite(Date.parse(item.at)));
        const healthy = instances.some(item => Date.now() - Date.parse(item.at) <= policy.HEARTBEAT_MAX_AGE_MS && item.expected > 0 && item.ready === item.expected);
        const worker = { status: healthy ? "ok" : "unknown", instances, checkedAt: new Date().toISOString() };
        const daily = await Promise.all(Array.from({ length: days }, (_, offset) => {
          const date = new Date(); date.setUTCDate(date.getUTCDate() - offset);
          return client.hGetAll(`${policy.AI_PREFIX}${date.toISOString().slice(0, 10)}`);
        }));
        const measured = daily.filter(item => Object.keys(item).length);
        if (measured.length) {
          const totals = measured.reduce((sum, item) => ({ success: sum.success + Number(item.success || 0), failed: sum.failed + Number(item.failed || 0), durationMs: sum.durationMs + Number(item.durationMs || 0) }), { success: 0, failed: 0, durationMs: 0 });
          const count = totals.success + totals.failed;
          ai = { ...totals, tasks: count, averageMs: count ? Math.round(totals.durationMs / count) : null, days };
        }
        return { worker, ai };
  }
}
module.exports = new MonitoringRepository();
