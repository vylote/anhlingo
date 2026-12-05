const flashcardRepository = require("../repositories/flashcard.repository");
const wordRepository = require("../repositories/word.repository");
const topicRepository = require("../repositories/topic.repository");
const systemSettingService = require("./system-setting.service");
const { ErrorCode } = require("../common/error-code");
const AppException = require("../exceptions/app.exception");

const DEFAULT_DAILY_TARGET = 10;
const VALID_STATUSES = ["NEW", "LEARNING", "MASTERED"];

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
    const anyTopicExists = await topicRepository.existsAny();
    if (!anyTopicExists) {
      throw new AppException(
        ErrorCode.SYSTEM_ERROR,
        "Hệ thống chưa có chủ đề học tập nào được cấu hình. Vui lòng liên hệ quản trị viên.",
      );
    }

    const topicInProgress =
      await topicRepository.findRandomTopicInProgress(userId);

    if (topicInProgress) {
      return this._buildDailySetForTopic(userId, topicInProgress);
    }

    const freshTopic =
      await topicRepository.findRandomTopicWithUnownedWords(userId);
    if (!freshTopic) {
      return []; //TODO: user học hết từ của toàn bộ hệ thống
    }

    return this._buildDailySetForTopic(userId, freshTopic);
  }

  async _buildDailySetForTopic(userId, topic) {
    const dailyTarget = await this._getDailyTarget();
    const client = await flashcardRepository.getClient();
    try {
      await client.query("BEGIN");
      // Hai lần mở cùng một chủ đề phải dùng chung bộ thẻ vừa được tạo.
      await client.query("SELECT pg_advisory_xact_lock($1::int, $2::int)", [userId, topic.id]);

      let current = await flashcardRepository.findByUserAndTopic(userId, topic.id, client);
      if (current.length === 0) {
        const words = await wordRepository.findRandomByTopicExcludingOwned(
          topic.id, userId, dailyTarget, client,
        );
        if (words.length > 0) {
          await flashcardRepository.bulkInsertNew(userId, topic.id, words, client);
          current = await flashcardRepository.findByUserAndTopic(userId, topic.id, client);
        }
      }

      await client.query("COMMIT");
      return current.slice(0, dailyTarget);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async getPracticeSet(userId, topicId) {
    const topic = await topicRepository.findById(topicId);
    if (!topic) {
      throw new AppException(
        ErrorCode.RESOURCE_NOT_FOUND,
        "Không tìm thấy chủ đề này",
      );
    }

    return this._buildDailySetForTopic(userId, topic);
  }

  async updateStatus(userId, flashcardId, newStatus) {
    if (!VALID_STATUSES.includes(newStatus)) {
      throw new AppException(
        ErrorCode.INVALID_DATA,
        `Trạng thái không hợp lệ: ${newStatus}`,
      );
    }

    const updated = await flashcardRepository.updateStatus(
      flashcardId,
      userId,
      newStatus,
    );
    if (!updated) {
      throw new AppException(
        ErrorCode.RESOURCE_NOT_FOUND,
        "Không tìm thấy thẻ ghi nhớ hoặc bạn không có quyền chỉnh sửa",
      );
    }
    return updated;
  }

  async deleteFlashcard(userId, flashcardId) {
    const deleted = await flashcardRepository.deleteById(flashcardId, userId);
    if (!deleted) {
      throw new AppException(
        ErrorCode.RESOURCE_NOT_FOUND,
        "Không tìm thấy thẻ ghi nhớ hoặc bạn không có quyền xóa",
      );
    }
  }

  async checkDailyCompletion(userId, timezoneOffsetMinutes) {
    const dailyTarget = await this._getDailyTarget();
    const masteredCount = await flashcardRepository.countTodayMastered(
      userId,
      timezoneOffsetMinutes,
    );
    return masteredCount >= dailyTarget;
  }
}

module.exports = new FlashcardService();
