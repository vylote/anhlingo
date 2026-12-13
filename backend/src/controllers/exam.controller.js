const { maxAnswerLength } = require("../../../shared/exam-question-policy.json");
const examService = require("../services/exam.service");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");
const AppException = require("../exceptions/app.exception");

function parsePositiveInteger(value, errorCode, defaultValue = null) {
  if (value === undefined || value === null || value === "") {
    if (defaultValue !== null) return defaultValue;
    throw new AppException(errorCode);
  }
  const text = String(value);
  if (!/^\d+$/.test(text)) throw new AppException(errorCode);
  const parsed = Number(text);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > 2147483647) {
    throw new AppException(errorCode);
  }
  return parsed;
}

function parsePagination(query) {
  return {
    page: parsePositiveInteger(query.page, ApplicationCode.PAGE_INVALID, 1),
    pageSize: parsePositiveInteger(
      query.pageSize,
      ApplicationCode.PAGE_SIZE_INVALID,
      10,
    ),
  };
}

function validateAnswers(answers) {
  if (!Array.isArray(answers)) return false;
  const questionIds = new Set();
  return answers.every((answer) => {
    if (!answer || typeof answer !== "object" || Array.isArray(answer))
      return false;
    let questionId;
    try {
      questionId = parsePositiveInteger(
        answer.question_id,
        ApplicationCode.EXAM_SUBMISSION_INVALID,
      );
    } catch {
      return false;
    }
    if (questionIds.has(questionId) || (typeof answer.selected_option !== "string" || !answer.selected_option.trim() || answer.selected_option.length > maxAnswerLength))
      return false;
    questionIds.add(questionId);
    return true;
  });
}

class ExamController {
  async getPlacementExam(req, res, next) {
    try {
      const exam = await examService.getPlacementExam();
      return ApiResponse.send(
        res,
        ApplicationCode.PLACEMENT_EXAM_FETCHED,
        exam.toJSON(),
      );
    } catch (error) {
      next(error);
    }
  }

  async getExams(req, res, next) {
    try {
      const { topic_id, title, duration, page, pageSize } = req.query;

      const { page: parsedPage, pageSize: parsedPageSize } = parsePagination({
        page,
        pageSize,
      });
      if (parsedPageSize < 1 || parsedPageSize > 100) {
        throw new AppException(ApplicationCode.PAGE_SIZE_INVALID);
      }

      const result = await examService.searchExams({
        topicId: topic_id
          ? parsePositiveInteger(topic_id, ApplicationCode.EXAM_ID_INVALID)
          : null,
        title: title,
        duration: duration
          ? parsePositiveInteger(duration, ApplicationCode.INVALID_DATA)
          : null,
        page: parsedPage,
        pageSize: parsedPageSize,
      });

      return ApiResponse.send(
        res,
        ApplicationCode.EXAMS_FETCHED,
        result.toJSON(),
      );
    } catch (error) {
      next(error);
    }
  }

  async getDetailExam(req, res, next) {
    try {
      const id = parsePositiveInteger(
        req.params.id,
        ApplicationCode.EXAM_ID_INVALID,
      );

      const data = await examService.getDetailExam(id);

      return ApiResponse.send(
        res,
        ApplicationCode.EXAM_DETAIL_FETCHED,
        data.toJSON(),
      );
    } catch (error) {
      next(error);
    }
  }

  async getHistory(req, res, next) {
    try {
      const userId = req.user.id;
      const history = await examService.getHistory(userId);
      return ApiResponse.send(
        res,
        ApplicationCode.EXAM_HISTORY_FETCHED,
        history,
      );
    } catch (error) {
      next(error);
    }
  }

  async getHistoryDetail(req, res, next) {
    try {
      const resultId = Number(req.params.resultId);
      if (
        !/^\d+$/.test(req.params.resultId) ||
        resultId < 1 ||
        resultId > 2147483647
      ) {
        throw new AppException(ApplicationCode.EXAM_RESULT_ID_INVALID);
      }
      const result = await examService.getHistoryDetail(req.user.id, resultId);
      return ApiResponse.send(
        res,
        ApplicationCode.EXAM_HISTORY_DETAIL_FETCHED,
        result,
      );
    } catch (error) {
      next(error);
    }
  }

  async start(req, res, next) {
    try {
      const userId = req.user.id;
      const id = parsePositiveInteger(
        req.params.id,
        ApplicationCode.EXAM_ID_INVALID,
      );
      const { page, pageSize } = parsePagination(req.query);
      if (pageSize > 100)
        throw new AppException(ApplicationCode.PAGE_SIZE_INVALID);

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
      const id = parsePositiveInteger(
        req.params.id,
        ApplicationCode.EXAM_ID_INVALID,
      );
      const { session_id } = req.query;
      const { page, pageSize } = parsePagination(req.query);
      if (pageSize > 100)
        throw new AppException(ApplicationCode.PAGE_SIZE_INVALID);

      if (!session_id) {
        throw new AppException(ApplicationCode.EXAM_SESSION_ID_REQUIRED);
      }
      const sessionId = parsePositiveInteger(
        session_id,
        ApplicationCode.EXAM_SESSION_INVALID,
      );

      const pageResult = await examService.getQuestionsPage({
        userId,
        examId: id,
        sessionId,
        page,
        pageSize,
      });
      return ApiResponse.send(
        res,
        ApplicationCode.EXAM_QUESTIONS_PAGE_FETCHED,
        pageResult.toJSON(),
      );
    } catch (error) {
      next(error);
    }
  }

  async submit(req, res, next) {
    try {
      const userId = req.user.id;
      const id = parsePositiveInteger(
        req.params.id,
        ApplicationCode.EXAM_ID_INVALID,
      );
      const { session_id, answers, timezone_offset } = req.body || {};

      if (session_id === undefined || !validateAnswers(answers)) {
        throw new AppException(ApplicationCode.EXAM_SUBMISSION_INVALID);
      }
      const sessionId = parsePositiveInteger(
        session_id,
        ApplicationCode.EXAM_SUBMISSION_INVALID,
      );

      let timezoneOffsetMinutes;
      if (timezone_offset !== undefined && timezone_offset !== null) {
        const timezoneText = String(timezone_offset);
        if (!/^-?\d+$/.test(timezoneText)) {
          throw new AppException(ApplicationCode.TIMEZONE_OFFSET_INVALID);
        }
        timezoneOffsetMinutes = Number(timezoneText);
        if (
          !Number.isSafeInteger(timezoneOffsetMinutes) ||
          timezoneOffsetMinutes < -840 ||
          timezoneOffsetMinutes > 840
        ) {
          throw new AppException(ApplicationCode.TIMEZONE_OFFSET_INVALID);
        }
      }

      const result = await examService.submitExam({
        userId,
        examId: id,
        sessionId,
        answers,
        timezoneOffsetMinutes,
      });

      return ApiResponse.send(
        res,
        ApplicationCode.EXAM_SUBMITTED,
        result.toJSON(),
      );
    } catch (error) {
      next(error);
    }
  }

  async cancel(req, res, next) {
    try {
      const userId = req.user.id;
      const id = parsePositiveInteger(
        req.params.id,
        ApplicationCode.EXAM_ID_INVALID,
      );
      const { session_id } = req.body || {};

      if (!session_id) {
        throw new AppException(ApplicationCode.EXAM_SESSION_ID_REQUIRED);
      }
      const sessionId = parsePositiveInteger(
        session_id,
        ApplicationCode.EXAM_SESSION_INVALID,
      );

      const result = await examService.cancelExam(userId, id, sessionId);
      return ApiResponse.send(
        res,
        result.cancelled
          ? ApplicationCode.EXAM_CANCELLATION_COMPLETED
          : ApplicationCode.EXAM_CANCELLATION_SKIPPED,
        result,
      );
    } catch (error) {
      next(error);
    }
  }

  async getAiFeedback(req, res, next) {
    try {
      const userId = req.user.id;
      const sessionId = parsePositiveInteger(
        req.params.sessionId,
        ApplicationCode.EXAM_SESSION_INVALID,
      );
      const feedback = await examService.getAiFeedback(userId, sessionId, { retry: req.query.retry === "true" });

      return ApiResponse.send(
        res,
        ApplicationCode.EXAM_AI_FEEDBACK_FETCHED,
        feedback,
      );
    } catch (error) {
      next(error);
    }
  }

  async getManagedExams(req, res, next) {
    try {
      const { page, limit, search, topicId, examType, sortBy, order, createdDays } =
        req.query;
      const data = await examService.getManagedExams({
        page,
        limit,
        search,
        topicId,
        examType,
        createdDays,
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
      const examId = parsePositiveInteger(
        req.params.id,
        ApplicationCode.EXAM_ID_INVALID,
      );
      const exam = await examService.getManagedExamDetail(examId);
      return ApiResponse.send(
        res,
        ApplicationCode.EXAM_WITH_QUESTIONS_FETCHED,
        exam,
      );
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
      const examId = parsePositiveInteger(
        req.params.id,
        ApplicationCode.EXAM_ID_INVALID,
      );
      const deleted = await examService.deleteExam(examId);
      return ApiResponse.send(res, ApplicationCode.EXAM_DELETED, deleted);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ExamController();
