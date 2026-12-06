const examService = require("../services/exam.service");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");
const AppException = require("../exceptions/app.exception");

class ExamController {
  async getPlacementExam(req, res, next) {
    try {
      const exam = await examService.getPlacementExam();
      return ApiResponse.send(res, ApplicationCode.PLACEMENT_EXAM_FETCHED, exam.toJSON());
    } catch (error) {
      next(error);
    }
  }

  async getExams(req, res, next) {
    try {
      const { topic_id, title, duration, page, pageSize } = req.query;

      const parsedPage = parseInt(page, 10) || 1;
      const parsedPageSize = parseInt(pageSize, 10) || 10;

      if (parsedPage < 1) {
        throw new AppException(ApplicationCode.PAGE_INVALID);
      }
      if (parsedPageSize < 1 || parsedPageSize > 100) {
        throw new AppException(ApplicationCode.PAGE_SIZE_INVALID);
      }

      const result = await examService.searchExams({
        topicId: topic_id ? parseInt(topic_id, 10) : null,
        title: title,
        duration: duration ? parseInt(duration, 10) : null,
        page: parsedPage,
        pageSize: parsedPageSize,
      });

      return ApiResponse.send(res, ApplicationCode.EXAMS_FETCHED, result.toJSON());
    } catch (error) {
      next(error);
    }
  }

  async getDetailExam(req, res, next) {
    try {
      const { id } = req.params;

      const data = await examService.getDetailExam(id);

      return ApiResponse.send(res, ApplicationCode.EXAM_DETAIL_FETCHED, data.toJSON());
    } catch (error) {
      next(error);
    }
  }

  async getHistory(req, res, next) {
    try {
      const userId = req.user.id;
      const history = await examService.getHistory(userId);
      return ApiResponse.send(res, ApplicationCode.EXAM_HISTORY_FETCHED, history);
    } catch (error) {
      next(error);
    }
  }

  async getHistoryDetail(req, res, next) {
    try {
      const resultId = Number(req.params.resultId);
      if (!/^\d+$/.test(req.params.resultId) || resultId < 1 || resultId > 2147483647) {
        throw new AppException(ApplicationCode.EXAM_RESULT_ID_INVALID);
      }
      const result = await examService.getHistoryDetail(req.user.id, resultId);
      return ApiResponse.send(res, ApplicationCode.EXAM_HISTORY_DETAIL_FETCHED, result);
    } catch (error) {
      next(error);
    }
  }

  async start(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      const page = parseInt(req.query.page, 10) || 1;
      const pageSize = parseInt(req.query.pageSize, 10) || 10;

      const data = await examService.startExam({
        userId,
        examId: id,
        page,
        pageSize,
      });

      return ApiResponse.send(res, ApplicationCode.EXAM_STARTED, data);
    } catch (error) {
      next(error);
    }
  }

  async getQuestionsPage(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      const { session_id } = req.query;
      const page = parseInt(req.query.page, 10) || 1;
      const pageSize = parseInt(req.query.pageSize, 10) || 10;

      if (!session_id) {
        throw new AppException(ApplicationCode.EXAM_SESSION_ID_REQUIRED);
      }

      const pageResult = await examService.getQuestionsPage({
        userId,
        examId: id,
        sessionId: session_id,
        page,
        pageSize,
      });
      return ApiResponse.send(res, ApplicationCode.EXAM_QUESTIONS_PAGE_FETCHED, pageResult.toJSON());
    } catch (error) {
      next(error);
    }
  }

  async submit(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      const { session_id, answers, timezone_offset } = req.body || {};

      if (!session_id || !Array.isArray(answers)) {
        throw new AppException(ApplicationCode.EXAM_SUBMISSION_INVALID);
      }

      const timezoneOffsetMinutes = Number.isInteger(timezone_offset)
        ? timezone_offset
        : parseInt(timezone_offset, 10);

      const result = await examService.submitExam({
        userId,
        examId: id,
        sessionId: session_id,
        answers,
        timezoneOffsetMinutes,
      });

      return ApiResponse.send(res, ApplicationCode.EXAM_SUBMITTED, result.toJSON());
    } catch (error) {
      next(error);
    }
  }

  async cancel(req, res, next) {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      const { session_id } = req.body || {};

      if (!session_id) {
        throw new AppException(ApplicationCode.EXAM_SESSION_ID_REQUIRED);
      }

      const result = await examService.cancelExam(userId, id, session_id);
      return ApiResponse.send(res, result.cancelled ? ApplicationCode.EXAM_CANCELLATION_COMPLETED : ApplicationCode.EXAM_CANCELLATION_SKIPPED, result);
    } catch (error) {
      next(error);
    }
  }

  async getAiFeedback(req, res, next) {
    try {
      const userId = req.user.id;
      const { sessionId } = req.params;
      const feedback = await examService.getAiFeedback(userId, sessionId);

      return ApiResponse.send(res, ApplicationCode.EXAM_AI_FEEDBACK_FETCHED, feedback);
    } catch (error) {
      next(error);
    }
  }

  async getManagedExams(req, res, next) {
    try {
      const { page, limit, search, topicId, examType, sortBy, order } = req.query;
      const data = await examService.getManagedExams({
        page,
        limit,
        search,
        topicId,
        examType,
        sortBy,
        order,
      });

      return ApiResponse.send(res, ApplicationCode.EXAMS_FETCHED, data);
    } catch (error) {
      next(error);
    }
  }

  async getManagedExamDetail(req, res, next) {
    try {
      const exam = await examService.getManagedExamDetail(req.params.id);
      return ApiResponse.send(res, ApplicationCode.EXAM_WITH_QUESTIONS_FETCHED, exam);
    } catch (error) {
      next(error);
    }
  }

  async generateExam(req, res, next) {
    try {
      const { topicId, count, duration, title, method, examType } = req.body;
      const createdExam = await examService.generateExam({
        topicId,
        count,
        duration,
        title,
        method,
        examType,
      });

      return ApiResponse.send(res, ApplicationCode.EXAM_GENERATED, createdExam);
    } catch (error) {
      next(error);
    }
  }

  async deleteExam(req, res, next) {
    try {
      const deleted = await examService.deleteExam(req.params.id);
      return ApiResponse.send(res, ApplicationCode.EXAM_DELETED, deleted);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ExamController();
