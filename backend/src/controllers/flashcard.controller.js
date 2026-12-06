const streakService = require("../services/streak.service");
const flashcardService = require("../services/flashcard.service");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");

class FlashcardController {
  async getMyFlashcards(req, res, next) {
    try {
      const userId = req.user.id;
      const flashcards = await flashcardService.getFlashcardsByUser(userId);
      return ApiResponse.send(res, ApplicationCode.FLASHCARDS_FETCHED, flashcards.map((f) => f.toJSON()));
    } catch (error) {
      next(error);
    }
  }

  async getDaily(req, res, next) {
    try {
      const userId = req.user.id;
      const items = await flashcardService.getDailySet(userId);
      return ApiResponse.send(res, ApplicationCode.DAILY_FLASHCARDS_FETCHED, items.map((f) => f.toJSON()));
    } catch (error) {
      next(error);
    }
  }

  async updateFlashcard(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      const { status, timezone_offset } = req.body;

      const flashcard = await flashcardService.updateStatus(userId, id, status);

      let streakData = null;

      if (timezone_offset !== undefined && timezone_offset !== null) {
        const isCompleted = await flashcardService.checkDailyCompletion(
          userId,
          Number(timezone_offset),
        );

        if (isCompleted) {
          streakData = await streakService.recordActivity(
            userId,
            Number(timezone_offset),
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
      const { id } = req.params;

      await flashcardService.deleteFlashcard(userId, id);
      return ApiResponse.send(res, ApplicationCode.FLASHCARD_DELETED, null);
    } catch (error) {
      next(error);
    }
  }

  async getPracticeSet(req, res, next) {
    try {
      const userId = req.user.id;
      const { topicId } = req.params;

      const items = await flashcardService.getPracticeSet(userId, topicId);
      return ApiResponse.send(res, ApplicationCode.PRACTICE_FLASHCARDS_FETCHED, items.map((f) => f.toJSON()));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new FlashcardController();
