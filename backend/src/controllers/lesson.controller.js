const topicLessonService = require("../services/topic-lesson.service");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");
const AppException = require("../exceptions/app.exception");
const {
  parseBoundedInteger,
  parseTimezoneOffset,
} = require("../utils/request-validation");

class LessonController {
  async getTopicLesson(req, res, next) {
    try {
      const topicId = parseBoundedInteger(req.params.topicId);
      const userId = req.user?.id;
      const lesson = await topicLessonService.getLesson(topicId, userId);
      return ApiResponse.send(res, ApplicationCode.LESSON_FETCHED, lesson);
    } catch (error) {
      next(error);
    }
  }

  async saveProgress(req, res, next) {
    try {
      const data = await topicLessonService.saveProgress(req.user.id, parseBoundedInteger(req.params.topicId), req.body);
      return ApiResponse.send(res, ApplicationCode.LESSON_PROGRESS_SAVED, data);
    } catch (error) { next(error); }
  }
  async completeLesson(req, res, next) {
    try {
      const userId = req.user.id;
      const topicId = parseBoundedInteger(req.params.topicId);
      const {
        question_ids,
        quiz_answers,
        pronunciation_results,
        timezone_offset,
      } = req.body || {};

      if (
        !Array.isArray(question_ids) ||
        !Array.isArray(quiz_answers) ||
        !Array.isArray(pronunciation_results)
      ) {
        throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
      }

      const questionIds = question_ids.map((questionId) =>
        parseBoundedInteger(questionId),
      );
      if (new Set(questionIds).size !== questionIds.length) {
        throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
      }
      const answerIds = quiz_answers.map((answer) => {
        if (!answer || typeof answer !== "object" || Array.isArray(answer)) {
          throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
        }
        if (
          answer.selected_option !== null &&
          !/^[ABCD]$/.test(answer.selected_option)
        ) {
          throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
        }
        return parseBoundedInteger(answer.question_id);
      });
      if (
        answerIds.length !== questionIds.length ||
        answerIds.some((id) => !questionIds.includes(id)) ||
        new Set(answerIds).size !== answerIds.length
      ) {
        throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
      }
      if (
        pronunciation_results.some(
          (result) =>
            !result ||
            typeof result.word !== "string" ||
            typeof result.isCorrect !== "boolean",
        )
      ) {
        throw new AppException(ApplicationCode.LESSON_COMPLETION_INVALID);
      }

      const timezoneOffsetMinutes =
        timezone_offset === undefined || timezone_offset === null
          ? null
          : parseTimezoneOffset(timezone_offset);

      const result = await topicLessonService.completeLesson({
        userId,
        topicId,
        sessionId: req.body.session_id,
        questionIds,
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
