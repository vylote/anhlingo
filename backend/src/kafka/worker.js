require("../config/env");
const { safeErrorSummary } = require("../utils/safe-error");
const { ensureTopicsExist } = require("./topics");
const {
  startExamGradingConsumer,
} = require("./consumers/exam-grading.consumer");
const {
  startStreakTrackerConsumer,
} = require("./consumers/streak-tracker.consumer");
const {
  startGamificationExpConsumer,
} = require("./consumers/gamification-exp.consumer");
const {
  startSmartFlashcardConsumer,
} = require("./consumers/smart-flashcard.consumer");
const {
  startVocabAnalyticsConsumer,
} = require("./consumers/vocab-analytics.consumer");
const {
  runLessonAiPregenConsumer,
} = require("./consumers/lesson-pregen.consumer");
const consumerModules = [
  require("./consumers/exam-grading.consumer"),
  require("./consumers/streak-tracker.consumer"),
  require("./consumers/gamification-exp.consumer"),
  require("./consumers/smart-flashcard.consumer"),
  require("./consumers/vocab-analytics.consumer"),
  require("./consumers/lesson-pregen.consumer"),
];
const db = require("../config/db");
const redisClient = require("../config/redis");
const { startWorkerHeartbeat } = require("../services/monitoring.service");
const stopHeartbeat = startWorkerHeartbeat(consumerModules);
let stopRelay = async () => {};
let shuttingDown = false;
console.log("=======================================================");
console.log("KHOI DONG KAFKA BACKGROUND WORKER (ANHLINGO EVENT RUNNER)");
console.log("=======================================================\n");
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\nNhan ${signal}, dang dung Kafka Worker...`);
  await stopHeartbeat();
  await stopRelay();
  const cleanup = [
    ...consumerModules.map(({ consumer }) => consumer.disconnect()),
    db.pool.end(),
    redisClient.isOpen ? redisClient.quit() : Promise.resolve(),
  ];
  const results = await Promise.allSettled(cleanup);
  const failures = results.filter((result) => result.status === "rejected");
  if (failures.length > 0) {
    console.error(`[Kafka Worker] ${failures.length} tác vụ cleanup thất bại.`);
    process.exitCode = 1;
  }
}
async function runWorker() {
  try {
    await ensureTopicsExist();
    stopRelay = require("./producers/event.producer").startOutboxRelay();
    console.log("Connecting consumers to Kafka brokers...");
    await Promise.all([
      startExamGradingConsumer(),
      startStreakTrackerConsumer(),
      startGamificationExpConsumer(),
      startSmartFlashcardConsumer(),
      startVocabAnalyticsConsumer(),
      runLessonAiPregenConsumer(),
    ]);
    console.log("\nTat ca Kafka Consumers da san sang tiep nhan su kien!\n");
  } catch (err) {
    console.error("Khong the khoi dong Kafka Worker:", safeErrorSummary(err));
    process.exitCode = 1;
    await shutdown("startup error");
  }
}
runWorker().catch(error => {
  console.error("Tác vụ thất bại:", error?.name || "Error");
  process.exitCode = 1;
});
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
