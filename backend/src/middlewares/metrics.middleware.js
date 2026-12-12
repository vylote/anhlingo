const { performance } = require("node:perf_hooks");
const startedAt = new Date().toISOString();
let completed = 0;
let serverErrors = 0;
let aborted = 0;
let totalDurationMs = 0;
function metricsMiddleware(req, res, next) {
  const started = performance.now();
  let finished = false;
  res.once("finish", () => {
    finished = true;
    completed++;
    if (res.statusCode >= 500) serverErrors++;
    totalDurationMs += performance.now() - started;
  });
  res.once("close", () => { if (!finished) aborted++; });
  next();
}
function getApiMetrics() {
  return { startedAt, completed, serverErrors, aborted, averageResponseMs: completed ? Math.round(totalDurationMs / completed) : null, serverErrorRatePercent: completed ? Math.round(serverErrors / completed * 10000) / 100 : null };
}
module.exports = { metricsMiddleware, getApiMetrics };
