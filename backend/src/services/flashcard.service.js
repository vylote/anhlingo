const { resolveXpSettings } = require("../constants/xp-settings");
const masteryRewards = require("./mastery-reward.service");
const policy = require("../../../shared/flashcard-policy.json");
const flashcardRepository = require("../repositories/flashcard.repository");
const topicRepository = require("../repositories/topic.repository");
const systemSettingService = require("./system-setting.service");
const { ApplicationCode } = require("../common/application-code");
const AppException = require("../exceptions/app.exception");
const DEFAULT_DAILY_TARGET = 10;
const VALID_STATUSES = new Set(["NEW", "LEARNING", "MASTERED"]);
class FlashcardService {
  async _getDailyTarget() {
    return await systemSettingService.get(
      "learning.flashcard_daily_target",
      DEFAULT_DAILY_TARGET,
    );
  }
  async getFlashcardsByUser(userId) {
    return flashcardRepository.findByUser(userId);
  }
  async getDailySet(userId) {
    await masteryRewards.sync(userId);
    const anyTopicExists = await topicRepository.existsAny();
    if (!anyTopicExists) {
      throw new AppException(ApplicationCode.TOPICS_NOT_CONFIGURED);
    }
    const topicInProgress =
      await topicRepository.findRandomTopicInProgress(userId);
    if (topicInProgress) {
      return this._buildDailySetForTopic(userId, topicInProgress);
    }
    const freshTopic =
      await topicRepository.findRandomTopicWithUnownedWords(userId);
    if (!freshTopic) {
      return [];
    }
    return this._buildDailySetForTopic(userId, freshTopic);
  }
  async _buildDailySetForTopic(userId, topic) {
    const dailyTarget = await this._getDailyTarget();
    const cards = await flashcardRepository.findOrCreateUnmasteredSet(
      userId,
      topic.id,
      dailyTarget,
    );
    return cards.slice(0, dailyTarget);
  }
  async getPracticeSet(userId, topicId) {
    await masteryRewards.sync(userId);
    const topic = await topicRepository.findById(topicId);
    if (!topic) {
      throw new AppException(ApplicationCode.TOPIC_NOT_FOUND);
    }
    return this._buildDailySetForTopic(userId, topic);
  }
  async updateStatus(userId, flashcardId, newStatus) {
    if (typeof newStatus !== "boolean" && !VALID_STATUSES.has(newStatus)) {
      throw new AppException(ApplicationCode.FLASHCARD_STATUS_INVALID, {
        status: newStatus,
      });
    }
    const remembered = newStatus === true || newStatus === "MASTERED";
    const quality = remembered ? policy.rememberedQuality : policy.forgottenQuality;
    const xp = resolveXpSettings(await systemSettingService.getSettingsMap());
    const updated = await flashcardRepository.reviewCard(
      flashcardId,
      userId,
      quality,
      xp["xp.flashcard_mastery"],
    );
    if (updated?.notDue) {
      throw new AppException(ApplicationCode.FLASHCARD_NOT_DUE);
    }
    if (!updated) {
      throw new AppException(ApplicationCode.FLASHCARD_NOT_ACCESSIBLE);
    }
    await masteryRewards.sync(userId);
    return updated;
  }
  async deleteFlashcard(userId, flashcardId) {
    const deleted = await flashcardRepository.deleteById(flashcardId, userId);
    if (!deleted) {
      throw new AppException(ApplicationCode.FLASHCARD_NOT_ACCESSIBLE);
    }
  }
  async checkDailyCompletion(userId, timezoneOffsetMinutes) {
    const dailyTarget = await this._getDailyTarget();
    const reviewedCount = await flashcardRepository.countTodayMastered(
      userId,
      timezoneOffsetMinutes,
    );
    return reviewedCount >= dailyTarget;
  }
}
module.exports = new FlashcardService();
