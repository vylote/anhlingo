const { createClient } = require("redis");
const kafka = require("../kafka/client");
const repository = require("../repositories/dashboard.repository");
const monitoringRepository = require("../repositories/monitoring.repository");
const { bounded, measure } = require("./monitoring.service");
const policy = require("../constants/monitoring.constants");
let cachedHealth;
let healthRequest;
class DashboardService {
  async getOverview(days) {
    const [overview, community, leaderboard, learning] = await Promise.all([repository.getOverview(days), repository.getCommunity(days), repository.getLeaderboard(), repository.getLearningDetails(days)]);
    return { generatedAt: new Date().toISOString(), days, timezone: "UTC", ...overview, community: { ...community, leaderboard }, learning };
  }
  async getHealth(days) {
    if (cachedHealth && cachedHealth.days === days && Date.now() - cachedHealth.at < policy.HEALTH_CACHE_MS) return cachedHealth.value;
    if (healthRequest) { await healthRequest; return this.getHealth(days); }
    healthRequest = this._health(days).then(value => { cachedHealth = { at: Date.now(), days, value }; return value; }).finally(() => { healthRequest = null; });
    return healthRequest;
  }
  async _health(days) {
    const client = createClient({ url: process.env.REDIS_URL, socket: { connectTimeout: policy.PROBE_TIMEOUT_MS, reconnectStrategy: false }, disableOfflineQueue: true });
    client.on("error", () => {});
    const broker = kafka.admin({ retry: { retries: 0 } });
    let worker = { status: "unknown", instances: [], checkedAt: null };
    let ai = null;
    let consumers = [];
    let lag = [];
    const [postgres, redis, kafkaHealth] = await Promise.all([
      measure(() => repository.probe()),
      (async () => {
        const availability = await measure(async () => { await client.connect(); await monitoringRepository.ping(client); });
        if (availability.status !== "ok") return availability;
        try { await bounded((async () => {
        const snapshot = await monitoringRepository.readSnapshot(client, days);
        worker = snapshot.worker;
        ai = snapshot.ai;
        consumers = await monitoringRepository.readConsumers(client, days);
        })()); } catch {}
        return availability;
      })().finally(() => { if (client.isOpen) client.destroy(); }),
      measure(async () => { try { await bounded(broker.connect()); await bounded(broker.describeCluster()); lag = await bounded(monitoringRepository.readLag(broker)); } finally { broker.disconnect().catch(() => {}); } }),
    ]);
    let delivery = null;
    try { delivery = await repository.getDeliveryHealth(); } catch {}
    return { delivery, outboxWarningSeconds: policy.OUTBOX_WARNING_SECONDS, generatedAt: new Date().toISOString(), timezone: "UTC", days, uptimeSeconds: Math.floor(process.uptime()), memoryRssBytes: process.memoryUsage().rss, api: require("../middlewares/metrics.middleware").getApiMetrics(), services: { postgres, redis, kafka: kafkaHealth, worker }, ai, consumers, consumerLag: lag };
  }
}
module.exports = new DashboardService();
