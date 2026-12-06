const HttpStatus = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500
};
const ErrorCode = Object.freeze({
  SUCCESS: {
    code: 1000,
    message: "Thành công",
    statusCode: HttpStatus.OK
  },
  CREATED: {
    code: 1000,
    message: "Tạo mới thành công",
    statusCode: HttpStatus.CREATED
  },
  UNCATEGORIZED_EXCEPTION: {
    code: 9999,
    message: "Uncategorized error",
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR
  },
  SYSTEM_ERROR: {
    code: 1016,
    message: "Lỗi hệ thống khi xử lý dữ liệu",
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR
  },
  INVALID_DATA: {
    code: 1021,
    message: "Dữ liệu không hợp lệ hoặc thiếu thông tin bắt buộc",
    statusCode: HttpStatus.BAD_REQUEST
  },
  RESOURCE_EXISTED: {
    code: 1001,
    message: "Resource already existed",
    statusCode: HttpStatus.CONFLICT
  },
  RESOURCE_NOT_FOUND: {
    code: 1002,
    message: "Resource not found",
    statusCode: HttpStatus.NOT_FOUND
  },
  UNAUTHENTICATED: {
    code: 1013,
    message: "Unauthenticated",
    statusCode: HttpStatus.UNAUTHORIZED
  },
  UNAUTHORIZED: {
    code: 1009,
    message: "You don't have permission to do that",
    statusCode: HttpStatus.FORBIDDEN
  },
  WORD_NOT_FOUND: {
    code: 2001,
    message: "Không tìm thấy từ vựng trong từ điển",
    statusCode: HttpStatus.NOT_FOUND
  },
  EXAM_NOT_FOUND: {
    code: 2002,
    message: "Đề thi không tồn tại",
    statusCode: HttpStatus.NOT_FOUND
  },
  EXAM_EXPIRED: {
    code: 2003,
    message: "Thời gian làm bài thi đã hết",
    statusCode: HttpStatus.BAD_REQUEST
  },
  EXAM_ALREADY_IN_PROGRESS: {
    code: 2005,
    message: "Bạn đang có một phiên làm bài thi này chưa hoàn thành",
    statusCode: HttpStatus.CONFLICT
  },
  EXAM_SESSION_INVALID: {
    code: 2006,
    message: "Phiên làm bài không hợp lệ hoặc đã kết thúc",
    statusCode: HttpStatus.BAD_REQUEST
  },
  TOPIC_NOT_FOUND: {
    code: 2004,
    message: "Không tìm thấy chủ đề trong hệ thống",
    statusCode: HttpStatus.NOT_FOUND
  },
  USERNAME_EXISTED: {
    code: "1022",
    message: "Tên đăng nhập đã tồn tại.",
    statusCode: 400
  },
  EMAIL_EXISTED: {
    code: "1023",
    message: "Email đã được sử dụng.",
    statusCode: 400
  },
  INVALID_CREDENTIALS: {
    code: "1024",
    message: "Tên đăng nhập hoặc mật khẩu không đúng.",
    statusCode: 401
  },
  USER_NOT_EXISTED: {
    code: "1025",
    message: "Không tìm thấy người dùng.",
    statusCode: 404
  }
});
module.exports = {
  ErrorCode,
  HttpStatus
};
