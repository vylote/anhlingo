const topics = require("../kafka/topics");
module.exports = Object.freeze({
  PREFIX: "monitor:consumer:",
  GROUPS: [
  {
    "groupId": "vocab-analytics-group",
    "topic": topics.VOCAB_EVENTS
  },
  {
    "groupId": "streak-tracker-group",
    "topic": topics.LEARNING_ACTIVITY_COMPLETED
  },
  {
    "groupId": "smart-flashcard-enqueue-group",
    "topic": topics.VOCAB_EVENTS
  },
  {
    "groupId": "exam-ai-evaluation-group",
    "topic": topics.EXAM_SUBMITTED
  },
  {
    "groupId": "lesson-ai-pregen-group",
    "topic": topics.LEARNING_ACTIVITY_COMPLETED
  },
  {
    "groupId": "gamification-exp-group",
    "topic": topics.LEARNING_ACTIVITY_COMPLETED
  }
]
});
