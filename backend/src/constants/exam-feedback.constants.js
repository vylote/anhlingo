module.exports = Object.freeze({
  CACHE_PREFIX: "exam:ai_feedback:v3:",
  RECOVERY_PREFIX: "exam:ai_feedback_recovery:v3:",
  CACHE_TTL_SECONDS: 7 * 24 * 3600,
  RECOVERY_TTL_SECONDS: 60,
  FAILED_TTL_SECONDS: 60,
  BATCH_SIZE: 5,
  BATCH_CONCURRENCY: 3,
  AI_TIMEOUT_MS: 15000,
});
