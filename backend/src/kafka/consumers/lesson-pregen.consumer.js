const { generateLessonQuestions } = require("../../utils/generate-lesson-questions");
const kafka = require("../client");
const { LEARNING_ACTIVITY_COMPLETED } = require("../topics");
const wordQuestionRepository = require("../../repositories/word-question.repository");
const { safeErrorSummary } = require("../../utils/safe-error");
const { createMonitoredConsumer, markMessageFailure } = require("../monitored-consumer");
const consumer = createMonitoredConsumer(kafka, {
  groupId: "lesson-ai-pregen-group",
  sessionTimeout: 30000,
  heartbeatInterval: 3000,
});
async function runLessonAiPregenConsumer() {
  await consumer.connect();
  await consumer.subscribe({
    topic: LEARNING_ACTIVITY_COMPLETED,
    fromBeginning: false,
  });
  console.log(
    `[Kafka Consumer] lesson-ai-pregen-group da san sang lang nghe topic: ${LEARNING_ACTIVITY_COMPLETED}`,
  );
  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      try {
        const payload = JSON.parse(message.value.toString());
        if (payload.activityType !== "LESSON_COMPLETED") return;
        const currentTopicId = Number(payload.referenceId);
        const { path } = await require("../../services/learning-path.service").getLearningPath(payload.userId);
        const currentIndex = path.findIndex(topic => Number(topic.id) === currentTopicId);
        const nextTopicId = currentIndex >= 0 ? path[currentIndex + 1]?.id : null;
        if (!nextTopicId) return;
        const missingWords =
          await wordQuestionRepository.findWordsWithoutQuestions(
            nextTopicId,
            10,
          );
        if (!missingWords || missingWords.length === 0) {
          console.log(
            `[Kafka AI Pregen] Chu de ${nextTopicId} da co du cau hoi AI.`,
          );
          return;
        }
        console.log(
          `[Kafka AI Pregen] Phat hien ${missingWords.length} tu cua chu de ${nextTopicId} chua co cau hoi. Dang goi AI sinh ngam...`,
        );
        const generated = await generateLessonQuestions(missingWords);
        if (generated.length > 0) {
          await wordQuestionRepository.saveBatch(generated);
          console.log(
            `[Kafka AI Pregen] Da sinh ngam thanh cong ${generated.length} cau hoi AI cho chu de tiep theo ${nextTopicId}!`,
          );
        }
      } catch (err) {
        markMessageFailure(err);
        console.warn("[Kafka AI Pregen Warning]", safeErrorSummary(err));
        if (!(err instanceof SyntaxError)) throw err;
      }
    },
  });
}
module.exports = {
  consumer,
  runLessonAiPregenConsumer,
};
