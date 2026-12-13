const { randomUUID } = require("node:crypto");
const apiLog = require("../repositories/api-log.repository");
const { performance } = require("node:perf_hooks");
const policy = require("../constants/monitoring.constants");
const startedAt = new Date().toISOString();
let completed = 0;
let serverErrors = 0;
let aborted = 0;
let active = 0;
let totalDurationMs = 0;
const samples = [];
const routes = new Map();
const sync = { saved: 0, conflicts: 0, failed: 0 };
function metricsMiddleware(req, res, next) {
  const started = performance.now();
  const at = new Date();
  const requestId = randomUUID();
  const responseId = randomUUID();
  res.setHeader?.("X-Request-ID", requestId);
  res.setHeader?.("X-Response-ID", responseId);
  const path = req.originalUrl?.split("?", 1)[0]?.slice(0, 512);
  active++;
  let settled = false;
  const settle = finished => {
    if (settled) return;
    settled = true;
    active--;
    const duration = performance.now() - started;
    const route = req.route?.path;
    const base = req.baseUrl;
    void apiLog.record({
      at,
      requestId,
      responseId: res.headersSent ? responseId : null,
      requestContentType: req.headers?.["content-type"]?.split(";")[0]?.slice(0, 100) ?? null,
      requestBytes: req.headers?.["content-length"] ?? null,
      responseContentType: res.getHeader?.("content-type") ?? null,
      responseBytes: res.getHeader?.("content-length") ?? null,
      path,
      method: req.method,
      route: typeof route === "string" ? `${base}${route}` : null,
      username: req.user?.username ?? null,
      code: res.locals?.applicationCode ?? null,
      userId: req.user?.id ?? null,
      status: finished ? res.statusCode : null,
      durationMs: Math.round(duration),
    });
    if (!finished) { aborted++; return; }
    completed++;
    if (res.statusCode >= 500) serverErrors++;
    totalDurationMs += duration;
    samples.push(duration);
    if (samples.length > policy.API_SAMPLE_LIMIT) samples.shift();
    const key = route ? `${req.method} ${req.baseUrl}${route}` : "Không khớp tuyến";
    const bucket = routes.has(key) || routes.size < policy.API_ROUTE_LIMIT ? key : "Các tuyến khác";
    const item = routes.get(bucket) || { route: bucket, completed: 0, failed: 0, totalMs: 0 };
    item.completed++;
    item.failed += Number(res.statusCode >= 500);
    item.totalMs += duration;
    routes.set(bucket, item);
    if (req.method === "PUT" && route === "/topics/:topicId/progress") {
      if (res.statusCode < 300) sync.saved++;
      else if (res.statusCode === 409) sync.conflicts++;
      else sync.failed++;
    }
  };
  res.once("finish", () => settle(true));
  res.once("close", () => settle(false));
  next();
}
function getApiMetrics() {
  const ordered = [...samples].sort((a, b) => a - b);
  return { startedAt, completed, serverErrors, aborted, active, sync: { ...sync },
    sampleCount: ordered.length,
    p95Ms: ordered.length ? Math.round(ordered[Math.ceil(ordered.length * 0.95) - 1]) : null,
    topRoutes: [...routes.values()].map(item => ({ route: item.route, completed: item.completed, failed: item.failed, averageMs: Math.round(item.totalMs / item.completed) })).sort((a,b) => b.failed - a.failed || b.averageMs - a.averageMs).slice(0, policy.API_TOP_ROUTES),
    averageResponseMs: completed ? Math.round(totalDurationMs / completed) : null,
    serverErrorRatePercent: completed ? Math.round(serverErrors / completed * 10000) / 100 : null };
}
module.exports = { metricsMiddleware, getApiMetrics };
