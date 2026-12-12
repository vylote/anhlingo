const AppException = require("../exceptions/app.exception");
const streakService = require("../services/streak.service");
const flashcardService = require("../services/flashcard.service");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");
const {
  parseBoundedInteger,
  parseTimezoneOffset,
} = require("../utils/request-validation");

class FlashcardController {
  async getMyFlashcards(req, res, next) {
    try {
      const userId = req.user.id;
      const flashcards = await flashcardService.getFlashcardsByUser(userId);
      return ApiResponse.send(
        res,
        ApplicationCode.FLASHCARDS_FETCHED,
        flashcards.map((f) => f.toJSON()),
      );
    } catch (error) {
      next(error);
    }
  }

  async getDaily(req, res, next) {
    try {
      const userId = req.user.id;
      const items = await flashcardService.getDailySet(userId);
      return ApiResponse.send(
        res,
        ApplicationCode.DAILY_FLASHCARDS_FETCHED,
        items.map((f) => f.toJSON()),
      );
    } catch (error) {
      next(error);
    }
  }

  async updateFlashcard(req, res, next) {
    try {
      const userId = req.user.id;
      const id = parseBoundedInteger(req.params.id);
      const { status, remembered, timezone_offset } = req.body || {};
      if (remembered !== undefined && typeof remembered !== "boolean") throw new AppException(ApplicationCode.INVALID_DATA);
      const timezoneOffset =
        timezone_offset === undefined || timezone_offset === null
          ? null
          : parseTimezoneOffset(timezone_offset);

      const flashcard = await flashcardService.updateStatus(userId, id, remembered === undefined ? status : remembered);

      let streakData = null;

      if (timezoneOffset !== null) {
        const isCompleted = await flashcardService.checkDailyCompletion(
          userId,
          timezoneOffset,
        );

        if (isCompleted) {
          streakData = await streakService.recordActivity(
            userId,
            timezoneOffset,
          );
        }
      }

      return ApiResponse.send(res, ApplicationCode.FLASHCARD_PROGRESS_UPDATED, {
        flashcard: flashcard.toJSON(),
        streak: streakData ? streakData.toJSON() : null,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteFlashcard(req, res, next) {
    try {
      const userId = req.user.id;
      const id = parseBoundedInteger(req.params.id);

      await flashcardService.deleteFlashcard(userId, id);
      return ApiResponse.send(res, ApplicationCode.FLASHCARD_DELETED, null);
    } catch (error) {
      next(error);
    }
  }

  async getPracticeSet(req, res, next) {
    try {
      const userId = req.user.id;
      const topicId = parseBoundedInteger(req.params.topicId);

      const items = await flashcardService.getPracticeSet(userId, topicId);
      return ApiResponse.send(
        res,
        ApplicationCode.PRACTICE_FLASHCARDS_FETCHED,
        items.map((f) => f.toJSON()),
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new FlashcardController();
