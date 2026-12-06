const flashcardRepository = require("../repositories/flashcard.repository");
const topicRepository = require("../repositories/topic.repository");
const systemSettingService = require("./system-setting.service");
const {
  ErrorCode
} = require("../common/error-code");
const AppException = require("../exceptions/app.exception");
const DEFAULT_DAILY_TARGET = 10;
const VALID_STATUSES = ["NEW", "LEARNING", "MASTERED"];
class FlashcardService {
  async _getDailyTarget() {
    return await systemSettingService.get("learning.flashcard_daily_target", DEFAULT_DAILY_TARGET);
  }
  async getFlashcardsByUser(userId) {
    return flashcardRepository.findByUser(userId);
  }
  async getDailySet(userId) {
    const anyTopicExists = await topicRepository.existsAny();
    if (!anyTopicExists) {
      throw new AppException(ErrorCode.TOPICS_NOT_CONFIGURED);
    }
    const topicInProgress = await topicRepository.findRandomTopicInProgress(userId);
    if (topicInProgress) {
      return this._buildDailySetForTopic(userId, topicInProgress);
    }
    const freshTopic = await topicRepository.findRandomTopicWithUnownedWords(userId);
    if (!freshTopic) {
      return [];
    }
    return this._buildDailySetForTopic(userId, freshTopic);
  }
  async _buildDailySetForTopic(userId, topic) {
    const dailyTarget = await this._getDailyTarget();
    const cards = await flashcardRepository.findOrCreateUnmasteredSet(userId, topic.id, dailyTarget);
    return cards.slice(0, dailyTarget);
  }
  async getPracticeSet(userId, topicId) {
    const topic = await topicRepository.findById(topicId);
    if (!topic) {
      throw new AppException(ErrorCode.TOPIC_NOT_FOUND);
    }
    return this._buildDailySetForTopic(userId, topic);
  }
  async updateStatus(userId, flashcardId, newStatus) {
    if (!VALID_STATUSES.includes(newStatus)) {
      throw new AppException(ErrorCode.FLASHCARD_STATUS_INVALID, { status: newStatus });
    }
    const updated = await flashcardRepository.updateStatus(flashcardId, userId, newStatus);
    if (!updated) {
      throw new AppException(ErrorCode.FLASHCARD_NOT_ACCESSIBLE);
    }
    return updated;
  }
  async deleteFlashcard(userId, flashcardId) {
    const deleted = await flashcardRepository.deleteById(flashcardId, userId);
    if (!deleted) {
      throw new AppException(ErrorCode.FLASHCARD_NOT_ACCESSIBLE);
    }
  }
  async checkDailyCompletion(userId, timezoneOffsetMinutes) {
    const dailyTarget = await this._getDailyTarget();
    const masteredCount = await flashcardRepository.countTodayMastered(userId, timezoneOffsetMinutes);
    return masteredCount >= dailyTarget;
  }
}
module.exports = new FlashcardService();
