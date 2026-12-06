const topicLessonService = require("../services/topic-lesson.service");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");
const AppException = require("../exceptions/app.exception");

class LessonController {
  async getTopicLesson(req, res, next) {
    try {
      const { topicId } = req.params;
      const userId = req.user?.id;
      const lesson = await topicLessonService.getLesson(topicId, userId);
      return ApiResponse.send(res, ApplicationCode.LESSON_FETCHED, lesson);
    } catch (error) {
      next(error);
    }
  }

  async completeLesson(req, res, next) {
    try {
      const userId = req.user.id;
      const { topicId } = req.params;
      const { question_ids, quiz_answers, pronunciation_results, timezone_offset } = req.body || {};

      if (!Array.isArray(question_ids) || !Array.isArray(quiz_answers) || !Array.isArray(pronunciation_results)) {
        throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
      }

      const timezoneOffsetMinutes = Number.isInteger(timezone_offset) ? timezone_offset : null;

      const result = await topicLessonService.completeLesson({
        userId,
        topicId,
        questionIds: question_ids,
        quizAnswers: quiz_answers,
        pronunciationResults: pronunciation_results,
        timezoneOffsetMinutes,
      });

      return ApiResponse.send(res, ApplicationCode.LESSON_COMPLETED, result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new LessonController();