const adminExamService = require("../services/admin-exam.service");
const examService = require("../services/exam.service");
const ApiResponse = require("../common/api-response");
const { ErrorCode } = require("../common/error-code");
const AppException = require("../exceptions/app.exception");

class ExamController {
  async getPlacementExam(req, res, next) {
    try {
      const exam = await examService.getPlacementExam();
      return res
        .status(ErrorCode.SUCCESS.statusCode)
        .json(
          ApiResponse.builder()
            .code(ErrorCode.SUCCESS.code)
            .message("Lấy bài kiểm tra đầu vào thành công")
            .result(exam.toJSON())
            .build(),
        );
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
        throw new AppException(ErrorCode.INVALID_DATA, "page phải >= 1");
      }
      if (parsedPageSize < 1 || parsedPageSize > 100) {
        throw new AppException(
          ErrorCode.INVALID_DATA,
          "pageSize phải trong khoảng 1-100",
        );
      }

      const result = await examService.searchExams({
        topicId: topic_id ? parseInt(topic_id, 10) : null,
        title: title,
        duration: duration ? parseInt(duration, 10) : null,
        page: parsedPage,
        pageSize: parsedPageSize,
      });

      return res
        .status(ErrorCode.SUCCESS.statusCode)
        .json(
          ApiResponse.builder()
            .code(ErrorCode.SUCCESS.code)
            .message("Lấy danh sách đề thi thành công")
            .result(result.toJSON())
            .build(),
        );
    } catch (error) {
      next(error);
    }
  }

  async getDetailExam(req, res, next) {
    try {
      const { id } = req.params;

      const data = await examService.getDetailExam(id);

      return res
        .status(ErrorCode.SUCCESS.statusCode)
        .json(
          ApiResponse.builder()
            .code(ErrorCode.SUCCESS.code)
            .message("Lấy chi tiết đề thi thành công")
            .result(data.toJSON())
            .build(),
        );
    } catch (error) {
      next(error);
    }
  }

  async getHistory(req, res, next) {
    try {
      const userId = req.user.id;
      const history = await examService.getHistory(userId);
      return res
        .status(ErrorCode.SUCCESS.statusCode)
        .json(
          ApiResponse.builder()
            .code(ErrorCode.SUCCESS.code)
            .message("Lấy lịch sử làm bài thành công")
            .result(history)
            .build(),
        );
    } catch (error) {
      next(error);
    }
  }

  async getHistoryDetail(req, res, next) {
    try {
      const resultId = Number(req.params.resultId);
      if (!/^\d+$/.test(req.params.resultId) || resultId < 1 || resultId > 2147483647) {
        throw new AppException(ErrorCode.INVALID_DATA, "Mã lần làm bài không hợp lệ.");
      }
      const result = await examService.getHistoryDetail(req.user.id, resultId);
      return res.json(ApiResponse.success(result));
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

      return res
        .status(ErrorCode.CREATED.statusCode)
        .json(
          ApiResponse.builder()
            .code(ErrorCode.SUCCESS.code)
            .message("Bắt đầu bài thi thành công")
            .result(data)
            .build(),
        );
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
        throw new AppException(
          ErrorCode.INVALID_DATA,
          "Yêu cầu cung cấp session_id",
        );
      }

      const pageResult = await examService.getQuestionsPage({
        userId,
        examId: id,
        sessionId: session_id,
        page,
        pageSize,
      });
      return res
        .status(ErrorCode.SUCCESS.statusCode)
        .json(
          ApiResponse.builder()
            .code(ErrorCode.SUCCESS.code)
            .message("Lấy trang câu hỏi thành công")
            .result(pageResult.toJSON())
            .build(),
        );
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
        throw new AppException(
          ErrorCode.INVALID_DATA,
          "Yêu cầu cung cấp session_id và danh sách answers",
        );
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

      return res
        .status(ErrorCode.SUCCESS.statusCode)
        .json(
          ApiResponse.builder()
            .code(ErrorCode.SUCCESS.code)
            .message("Nộp bài thi thành công")
            .result(result.toJSON())
            .build(),
        );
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
        throw new AppException(
          ErrorCode.INVALID_DATA,
          "Yêu cầu cung cấp session_id",
        );
      }

      const result = await examService.cancelExam(userId, id, session_id);
      return res.status(ErrorCode.SUCCESS.statusCode).json(
        ApiResponse.builder()
          .code(ErrorCode.SUCCESS.code)
          .message(
            result.cancelled
              ? "Đã hủy phiên làm bài"
              : "Phiên làm bài không ở trạng thái đang làm dở",
          )
          .result(result)
          .build(),
      );
    } catch (error) {
      next(error);
    }
  }

  async getAiFeedback(req, res, next) {
    try {
      const userId = req.user.id;
      const { sessionId } = req.params;
      const feedback = await examService.getAiFeedback(userId, sessionId);

      return res.status(ErrorCode.SUCCESS.statusCode).json(
        ApiResponse.builder()
          .code(ErrorCode.SUCCESS.code)
          .message("Lấy kết quả phân tích AI thành công")
          .result(feedback)
          .build(),
      );
    } catch (error) {
      next(error);
    }
  }

  async getManagedExams(req, res, next) {
    try {
      const { page, limit, search, topicId, examType, sortBy, order } = req.query;
      const data = await adminExamService.getExams({
        page,
        limit,
        search,
        topicId,
        examType,
        sortBy,
        order,
      });

      return res
        .status(200)
        .json(ApiResponse.success(data, "Lấy danh sách đề thi thành công."));
    } catch (error) {
      next(error);
    }
  }

  async getManagedExamDetail(req, res, next) {
    try {
      const exam = await adminExamService.getExamDetail(req.params.id);
      return res
        .status(200)
        .json(ApiResponse.success(exam, "Lấy chi tiết đề thi và câu hỏi thành công."));
    } catch (error) {
      next(error);
    }
  }

  async generateExam(req, res, next) {
    try {
      const { topicId, count, duration, title, method, examType } = req.body;
      const createdExam = await adminExamService.generateExam({
        topicId,
        count,
        duration,
        title,
        method,
        examType,
      });

      return res
        .status(201)
        .json(ApiResponse.success(createdExam, "Sinh đề thi thành công!"));
    } catch (error) {
      next(error);
    }
  }

  async deleteExam(req, res, next) {
    try {
      const deleted = await adminExamService.deleteExam(req.params.id);
      return res
        .status(200)
        .json(ApiResponse.success(deleted, "Xóa đề thi thành công."));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ExamController();
