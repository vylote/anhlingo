const topicRepository = require("../repositories/topic.repository");
const userRepository = require("../repositories/user.repository");
const systemSettingService = require("./system-setting.service");
const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");
const { DIFFICULTY_ORDER } = require("../utils/tier-classifier");
const DEFAULT_VOCAB_WEIGHT = 0.3;
const DEFAULT_EXAM_WEIGHT = 0.45;
const DEFAULT_LESSON_WEIGHT = 0.25;
const DEFAULT_UNLOCK_THRESHOLD = 60;
class LearningPathService {
  async _getLearningPolicy() {
    const [vocabWeight, examWeight, lessonWeight, unlockThreshold] =
      await Promise.all([
        systemSettingService.get("learning.vocab_weight", DEFAULT_VOCAB_WEIGHT),
        systemSettingService.get("learning.exam_weight", DEFAULT_EXAM_WEIGHT),
        systemSettingService.get(
          "learning.lesson_weight",
          DEFAULT_LESSON_WEIGHT,
        ),
        systemSettingService.get(
          "learning.unlock_threshold",
          DEFAULT_UNLOCK_THRESHOLD,
        ),
      ]);
    const weights = [vocabWeight, examWeight, lessonWeight];
    const validWeights = weights.every(
      (weight) => Number.isFinite(weight) && weight >= 0 && weight <= 1,
    );
    const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
    if (!validWeights || Math.abs(weightTotal - 1) > 0.000001) {
      throw new AppException(ApplicationCode.SETTINGS_INVALID);
    }
    if (
      !Number.isFinite(unlockThreshold) ||
      unlockThreshold < 0 ||
      unlockThreshold > 100
    ) {
      throw new AppException(ApplicationCode.SETTINGS_INVALID);
    }
    return {
      weights: { vocabWeight, examWeight, lessonWeight },
      unlockThreshold,
    };
  }

  calculateMastery(
    { totalWords, masteredWords, bestExamScore, bestLessonScore },
    weights = {},
  ) {
    const vocabWeight = weights.vocabWeight ?? DEFAULT_VOCAB_WEIGHT;
    const examWeight = weights.examWeight ?? DEFAULT_EXAM_WEIGHT;
    const lessonWeight = weights.lessonWeight ?? DEFAULT_LESSON_WEIGHT;
    const lessonPercent = bestLessonScore !== null ? bestLessonScore : 0;
    const examPercent = bestExamScore !== null ? (bestExamScore / 10) * 100 : 0;
    const vocabPercent =
      totalWords > 0 ? (masteredWords / totalWords) * 100 : 0;
    const rawMastery =
      lessonPercent * lessonWeight +
      examPercent * examWeight +
      vocabPercent * vocabWeight;
    return Math.min(100, Math.round((rawMastery + Number.EPSILON) * 100) / 100);
  }
  async getLearningPath(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw new AppException(ApplicationCode.USER_NOT_EXISTED);
    const isAdmin = user.role === "ADMIN";
    const tier = user.tier || (isAdmin ? "ADVANCED" : null);
    const rawProgress = await topicRepository.getProgressForUser(userId);
    const maxAllowedIndex = isAdmin
      ? DIFFICULTY_ORDER.length - 1
      : tier === null
        ? 0
        : DIFFICULTY_ORDER.indexOf(tier);
    const relevantTopics = rawProgress.filter(
      (t) => DIFFICULTY_ORDER.indexOf(t.difficulty) <= maxAllowedIndex,
    );
    const learningPurpose =
      user.learning_purpose === "COMMUNICATION"
        ? "DAILY_COMMUNICATION"
        : user.learning_purpose;
    const priorityTopicIds =
      await topicRepository.findPriorityTopicIdsByGoal(learningPurpose);
    const sorted = [...relevantTopics].sort((a, b) => {
      const tierDiff =
        DIFFICULTY_ORDER.indexOf(a.difficulty) -
        DIFFICULTY_ORDER.indexOf(b.difficulty);
      if (tierDiff !== 0) return tierDiff;
      const aPriority = priorityTopicIds.includes(a.id) ? 0 : 1;
      const bPriority = priorityTopicIds.includes(b.id) ? 0 : 1;
      if (aPriority !== bPriority) return aPriority - bPriority;
      return a.orderIndex - b.orderIndex;
    });
    const { weights, unlockThreshold } = await this._getLearningPolicy();
    const topicsWithMastery = sorted.map((topic) => ({
      ...topic,
      masteryPercent: this.calculateMastery(topic, weights),
    }));
    const path = topicsWithMastery.map((topic, index) => {
      const prevTopic = topicsWithMastery[index - 1];
      const isPrevPassed =
        prevTopic && prevTopic.masteryPercent >= unlockThreshold;
      const isUnlocked = isAdmin || index === 0 || Boolean(isPrevPassed);
      return {
        ...topic,
        unlockThreshold,
        isUnlocked,
        isCurrent: isUnlocked && topic.masteryPercent < 100,
      };
    });
    return {
      tier,
      needsPlacement: !isAdmin && tier === null,
      unlockThreshold,
      path,
    };
  }
}
module.exports = new LearningPathService();
