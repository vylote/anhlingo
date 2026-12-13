const codeGroups = require("../../../shared/application-codes.json");
const authPolicy = require("../../../shared/auth-policy.json");

const HttpStatus = Object.freeze({
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
});

function defineGroup(group, definitions) {
  const metadata = codeGroups[group];
  const codes = Object.fromEntries(
    Object.entries(definitions).map(([key, [message, statusCode]]) => {
      if (metadata.codes[key] == null)
        throw new TypeError(`Unregistered application code: ${group}.${key}`);
      return [
        key,
        Object.freeze({
          key,
          code: metadata.codes[key],
          group,
          message,
          statusCode,
        }),
      ];
    }),
  );
  return Object.freeze({
    name: metadata.name,
    range: metadata.range,
    codes: Object.freeze(codes),
  });
}

const ApplicationGroups = Object.freeze({
  SUCCESS: defineGroup("SUCCESS", {
    SUCCESS: ["Thành công", HttpStatus.OK],
    CREATED: ["Tạo mới thành công", HttpStatus.CREATED],
    USER_REGISTERED: ["Đăng ký tài khoản học viên thành công!", HttpStatus.OK],
    LOGIN_COMPLETED: ["Đăng nhập thành công", HttpStatus.OK],
    AUTH_SESSION_FETCHED: [
      "Lấy thông tin phiên đăng nhập thành công",
      HttpStatus.OK,
    ],
    LOGOUT_COMPLETED: ["Đăng xuất thành công", HttpStatus.OK],
    PROFILE_FETCHED: ["Lấy hồ sơ cá nhân thành công", HttpStatus.OK],
    PLACEMENT_EXAM_FETCHED: [
      "Lấy bài kiểm tra đầu vào thành công",
      HttpStatus.OK,
    ],
    EXAMS_FETCHED: ["Lấy danh sách đề thi thành công", HttpStatus.OK],
    EXAM_DETAIL_FETCHED: ["Lấy chi tiết đề thi thành công", HttpStatus.OK],
    EXAM_HISTORY_FETCHED: ["Lấy lịch sử làm bài thành công", HttpStatus.OK],
    EXAM_HISTORY_DETAIL_FETCHED: [
      "Lấy chi tiết lịch sử làm bài thành công.",
      HttpStatus.OK,
    ],
    EXAM_STARTED: ["Bắt đầu bài thi thành công", HttpStatus.CREATED],
    EXAM_QUESTIONS_PAGE_FETCHED: [
      "Lấy trang câu hỏi thành công",
      HttpStatus.OK,
    ],
    EXAM_SUBMITTED: ["Nộp bài thi thành công", HttpStatus.OK],
    EXAM_CANCELLATION_COMPLETED: ["Đã hủy phiên làm bài", HttpStatus.OK],
    EXAM_CANCELLATION_SKIPPED: [
      "Phiên làm bài không ở trạng thái đang làm dở",
      HttpStatus.OK,
    ],
    EXAM_AI_FEEDBACK_FETCHED: [
      "Lấy kết quả phân tích AI thành công",
      HttpStatus.OK,
    ],
    EXAM_WITH_QUESTIONS_FETCHED: [
      "Lấy chi tiết đề thi và câu hỏi thành công.",
      HttpStatus.OK,
    ],
    EXAM_GENERATED: ["Sinh đề thi thành công!", HttpStatus.CREATED],
    EXAM_DELETED: ["Xóa đề thi thành công.", HttpStatus.OK],
    FLASHCARDS_FETCHED: ["Lấy danh sách thẻ ghi nhớ thành công", HttpStatus.OK],
    DAILY_FLASHCARDS_FETCHED: [
      "Lấy bộ từ ôn tập hôm nay thành công",
      HttpStatus.OK,
    ],
    FLASHCARD_PROGRESS_UPDATED: [
      "Cập nhật tiến độ ôn tập thành công",
      HttpStatus.OK,
    ],
    FLASHCARD_DELETED: ["Xóa thẻ ghi nhớ thành công", HttpStatus.OK],
    PRACTICE_FLASHCARDS_FETCHED: [
      "Lấy bộ từ luyện tập thành công",
      HttpStatus.OK,
    ],
    WEEKLY_LEADERBOARD_FETCHED: [
      "Lấy bảng xếp hạng tuần thành công",
      HttpStatus.OK,
    ],
    ADMIN_DASHBOARD_FETCHED: ["Lấy thống kê tổng quan thành công", HttpStatus.OK],
    ADMIN_HEALTH_FETCHED: ["Lấy trạng thái hệ thống thành công", HttpStatus.OK],
    LEARNING_STATS_FETCHED: [
      "Lấy thông tin cấp độ & EXP thành công",
      HttpStatus.OK,
    ],
    LEARNING_PATH_FETCHED: ["Lấy lộ trình học thành công", HttpStatus.OK],
    LESSON_FETCHED: ["Lấy bài luyện tập kết hợp thành công", HttpStatus.OK],
    LESSON_PROGRESS_SAVED: ["Đồng bộ tiến độ bài học thành công", HttpStatus.OK],
    LESSON_COMPLETED: ["Hoàn thành bài luyện tập", HttpStatus.OK],
    LEARNING_GOAL_UPDATED: ["Cập nhật mục tiêu học thành công", HttpStatus.OK],
    ONBOARDING_UPDATED: [
      "Cập nhật thông tin Onboarding thành công",
      HttpStatus.OK,
    ],
    PERMISSION_MATRIX_FETCHED: [
      "Lấy ma trận phân quyền thành công.",
      HttpStatus.OK,
    ],
    ROLE_PERMISSIONS_UPDATED: [
      "Cập nhật phân quyền vai trò thành công.",
      HttpStatus.OK,
    ],
    ROLES_FETCHED: ["Lấy danh sách vai trò thành công", HttpStatus.OK],
    STREAK_ACTIVITY_RECORDED: ["Ghi nhận hoạt động thành công", HttpStatus.OK],
    STREAK_STATUS_FETCHED: ["Lấy trạng thái streak thành công", HttpStatus.OK],
    STREAK_WEEK_FETCHED: [
      "Lấy lịch sử 7 ngày gần nhất thành công",
      HttpStatus.OK,
    ],
    SETTINGS_FETCHED: [
      "Lấy danh sách cấu hình hệ thống thành công.",
      HttpStatus.OK,
    ],
    SETTINGS_UPDATED: ["Cập nhật cấu hình hệ thống thành công.", HttpStatus.OK],
    SETTINGS_RESET: [
      "Đã khôi phục toàn bộ cấu hình hệ thống về mặc định.",
      HttpStatus.OK,
    ],
    TOPICS_FETCHED: ["Lấy danh sách chủ đề thành công", HttpStatus.OK],
    USERS_FETCHED: ["Lấy danh sách người dùng thành công.", HttpStatus.OK],
    USER_STATS_FETCHED: ["Lấy thống kê người dùng thành công.", HttpStatus.OK],
    USER_ROLE_UPDATED: [
      "Cập nhật vai trò người dùng thành công.",
      HttpStatus.OK,
    ],
    WORD_SEARCH_LOCAL: ["Tìm kiếm thành công (Dữ liệu nội bộ)", HttpStatus.OK],
    WORD_SEARCH_MEANING: [
      "Tìm kiếm theo nghĩa (Từ điển thông minh)",
      HttpStatus.OK,
    ],
    WORD_SEARCH_EXTERNAL: [
      "Tìm kiếm thành công (Từ điển Online)",
      HttpStatus.OK,
    ],
    WEAK_WORD_ANALYTICS_FETCHED: [
      "Lấy thống kê từ vựng yếu thành công",
      HttpStatus.OK,
    ],
  }),
  COMMON: defineGroup("COMMON", {
    INVALID_DATA: [
      "Dữ liệu không hợp lệ hoặc thiếu thông tin bắt buộc",
      HttpStatus.BAD_REQUEST,
    ],
    RESOURCE_EXISTED: ["Resource already existed", HttpStatus.CONFLICT],
    RESOURCE_NOT_FOUND: ["Resource not found", HttpStatus.NOT_FOUND],
    PAGE_INVALID: [
      "Số trang phải lớn hơn hoặc bằng 1.",
      HttpStatus.BAD_REQUEST,
    ],
    PAGE_SIZE_INVALID: [
      "Số phần tử mỗi trang phải nằm trong khoảng 1–100.",
      HttpStatus.BAD_REQUEST,
    ],
  }),
  AUTH: defineGroup("AUTH", {
    INVALID_CREDENTIALS: [
      "Tên đăng nhập hoặc mật khẩu không chính xác.",
      HttpStatus.UNAUTHORIZED,
    ],
    UNAUTHENTICATED: ["Unauthenticated", HttpStatus.UNAUTHORIZED],
    PASSWORD_INVALID: [
      `Mật khẩu phải có tối thiểu ${authPolicy.passwordMinLength} ký tự và có ${authPolicy.passwordRequirementText}.`,
      HttpStatus.BAD_REQUEST,
    ],
    REGISTRATION_DISABLED: [
      "Hệ thống đang tạm khóa tính năng đăng ký thành viên mới. Vui lòng quay lại sau.",
      HttpStatus.FORBIDDEN,
    ],
    REGISTRATION_FIELDS_REQUIRED: [
      "Vui lòng cung cấp đầy đủ tên đăng nhập, email và mật khẩu.",
      HttpStatus.BAD_REQUEST,
    ],
    LOGIN_FIELDS_REQUIRED: [
      "Vui lòng điền tài khoản và mật khẩu.",
      HttpStatus.BAD_REQUEST,
    ],
    TOKEN_REQUIRED: [
      "Không tìm thấy token xác thực. Vui lòng đăng nhập.",
      HttpStatus.UNAUTHORIZED,
    ],
    AUTH_SESSION_INVALID: [
      "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.",
      HttpStatus.UNAUTHORIZED,
    ],
    AUTH_SESSION_EXPIRED: [
      "Phiên đăng nhập đã hết hạn hoặc đã bị thu hồi. Vui lòng đăng nhập lại.",
      HttpStatus.UNAUTHORIZED,
    ],
  }),
  USER: defineGroup("USER", {
    USERNAME_INVALID: [
      `Tên đăng nhập phải có tối thiểu ${authPolicy.usernameMinLength} ký tự, ${authPolicy.usernameRequirementText}.`,
      HttpStatus.BAD_REQUEST,
    ],
    USERNAME_EXISTED: ["Tên đăng nhập đã được sử dụng.", HttpStatus.CONFLICT],
    EMAIL_EXISTED: ["Địa chỉ email đã được đăng ký.", HttpStatus.CONFLICT],
    USER_NOT_EXISTED: ["Không tìm thấy người dùng.", HttpStatus.NOT_FOUND],
  }),
  ACCESS: defineGroup("ACCESS", {
    ROLE_ID_INVALID: ["Mã vai trò không hợp lệ.", HttpStatus.BAD_REQUEST],
    ROLE_NOT_FOUND: [
      "Vai trò được chọn không tồn tại trong hệ thống.",
      HttpStatus.NOT_FOUND,
    ],
    SELF_ADMIN_ROLE_REVOKE_FORBIDDEN: [
      "Bạn không thể tự thu hồi quyền quản trị viên của tài khoản đang đăng nhập.",
      HttpStatus.BAD_REQUEST,
    ],
    USER_ROLE_MISSING: [
      "Không xác định được vai trò người dùng.",
      HttpStatus.UNAUTHORIZED,
    ],
    PERMISSION_REQUIRED: [
      "Bạn không có quyền thực hiện hành động này (yêu cầu quyền: {permissionCode}).",
      HttpStatus.FORBIDDEN,
    ],
    ADMIN_REQUIRED: [
      "Truy cập bị từ chối: yêu cầu quyền quản trị viên.",
      HttpStatus.FORBIDDEN,
    ],
    UNAUTHORIZED: [
      "You don't have permission to do that",
      HttpStatus.FORBIDDEN,
    ],
    STUDENT_ROLE_NOT_CONFIGURED: [
      "Vai trò học viên chưa được khởi tạo trong hệ thống.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
  }),
  EXAM: defineGroup("EXAM", {
    EXAM_NOT_FOUND: ["Đề thi không tồn tại", HttpStatus.NOT_FOUND],
    EXAM_EXPIRED: [
      "Thời gian làm bài đã vượt quá giới hạn cho phép ({duration} phút).",
      HttpStatus.BAD_REQUEST,
    ],
    EXAM_ALREADY_IN_PROGRESS: [
      "Bạn đang có một phiên làm bài thi này chưa hoàn thành",
      HttpStatus.CONFLICT,
    ],
    EXAM_SESSION_INVALID: [
      "Phiên làm bài không hợp lệ hoặc đã kết thúc",
      HttpStatus.BAD_REQUEST,
    ],
    EXAM_ID_INVALID: ["Mã đề thi không hợp lệ.", HttpStatus.BAD_REQUEST],
    EXAM_RESULT_NOT_FOUND: [
      "Không tìm thấy lần làm bài.",
      HttpStatus.NOT_FOUND,
    ],
    EXAM_RESULT_ID_INVALID: [
      "Mã lần làm bài không hợp lệ.",
      HttpStatus.BAD_REQUEST,
    ],
    EXAM_SESSION_NOT_FOUND: [
      "Không tìm thấy phiên làm bài hợp lệ.",
      HttpStatus.NOT_FOUND,
    ],
    EXAM_ALREADY_SUBMITTED: [
      "Bài thi này đã được nộp trước đó.",
      HttpStatus.BAD_REQUEST,
    ],
    EXAM_SESSION_CANCELLED: [
      "Phiên làm bài này đã bị hủy.",
      HttpStatus.BAD_REQUEST,
    ],
    EXAM_GENERATION_DISABLED: [
      "Tính năng sinh đề bằng AI đang bị quản trị viên vô hiệu hóa.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
    EXAM_GENERATION_FAILED: [
      "Không thể sinh đề bằng AI. Vui lòng thử lại sau.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
    PLACEMENT_AI_REQUIRED: [
      "Bài kiểm tra đầu vào yêu cầu cấu hình API key AI.",
      HttpStatus.BAD_REQUEST,
    ],
    EXAM_QUESTIONS_NOT_GENERATED: [
      "Không đủ câu hỏi tiếng Anh hợp lệ. Vui lòng dùng AI để sinh đề mới.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
    TOPIC_WORDS_INSUFFICIENT: [
      'Chủ đề "{topicTitle}" không đủ từ vựng để tạo bốn lựa chọn.',
      HttpStatus.BAD_REQUEST,
    ],
    PLACEMENT_EXAM_NOT_FOUND: [
      "Chưa có bài kiểm tra đầu vào.",
      HttpStatus.NOT_FOUND,
    ],
    EXAM_SESSION_ID_REQUIRED: [
      "Yêu cầu cung cấp session_id.",
      HttpStatus.BAD_REQUEST,
    ],
    EXAM_SUBMISSION_INVALID: [
      "Yêu cầu cung cấp session_id và danh sách answers.",
      HttpStatus.BAD_REQUEST,
    ],
    EXAM_GENERATION_COUNT_INVALID: [
      "Số câu của một đề phải từ {min} đến {max} câu.",
      HttpStatus.BAD_REQUEST,
    ],
    EXAM_GENERATION_DURATION_INVALID: [
      "Đề {count} câu cần ít nhất {min} phút và tối đa {max} phút.",
      HttpStatus.BAD_REQUEST,
    ],
  }),
  LEARNING: defineGroup("LEARNING", {
    TOPIC_NOT_FOUND: [
      "Không tìm thấy chủ đề trong hệ thống",
      HttpStatus.NOT_FOUND,
    ],
    TOPICS_NOT_CONFIGURED: [
      "Hệ thống chưa có chủ đề học tập nào được cấu hình. Vui lòng liên hệ quản trị viên.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
    TOPIC_VOCABULARY_EMPTY: [
      "Chủ đề này chưa có từ vựng.",
      HttpStatus.NOT_FOUND,
    ],
    TOPIC_ID_INVALID: [
      "Vui lòng chọn một chủ đề hợp lệ.",
      HttpStatus.BAD_REQUEST,
    ],
    LESSON_QUESTIONS_INVALID: [
      "Danh sách câu hỏi không hợp lệ hoặc phiên học đã hết hạn.",
      HttpStatus.BAD_REQUEST,
    ],
    LESSON_COMPLETION_INVALID: [
      "Thiếu dữ liệu hoàn thành bài luyện tập.",
      HttpStatus.BAD_REQUEST,
    ],
    FLASHCARD_STATUS_INVALID: [
      "Trạng thái thẻ ghi nhớ không hợp lệ: {status}.",
      HttpStatus.BAD_REQUEST,
    ],
    FLASHCARD_NOT_ACCESSIBLE: [
      "Không tìm thấy thẻ ghi nhớ hoặc bạn không có quyền truy cập.",
      HttpStatus.NOT_FOUND,
    ],
    TOPIC_LOCKED: ["Chủ đề chưa được mở khóa trong lộ trình của bạn.", HttpStatus.FORBIDDEN],
    FLASHCARD_NOT_DUE: [
      "Thẻ này chưa đến lịch ôn tập tiếp theo.",
      HttpStatus.CONFLICT,
    ],
    TIMEZONE_OFFSET_INVALID: [
      "Thiếu hoặc sai định dạng timezone_offset (đơn vị: phút).",
      HttpStatus.BAD_REQUEST,
    ],
    STREAK_DAYS_AGO_INVALID: [
      "Thiếu hoặc sai định dạng daysAgo.",
      HttpStatus.BAD_REQUEST,
    ],
  }),
  DICTIONARY: defineGroup("DICTIONARY", {
    WORD_NOT_FOUND: [
      "Không tìm thấy từ vựng trong từ điển",
      HttpStatus.NOT_FOUND,
    ],
    DICTIONARY_QUERY_REQUIRED: [
      "Từ khóa tìm kiếm không được để trống.",
      HttpStatus.BAD_REQUEST,
    ],
    DICTIONARY_QUERY_TOO_LONG: [
      "Vui lòng nhập một từ hoặc cụm từ ngắn để tra cứu, không phải cả câu.",
      HttpStatus.BAD_REQUEST,
    ],
    DICTIONARY_QUERY_TOO_MANY_WORDS: [
      "Vui lòng nhập tối đa bốn từ để tra cứu từ điển.",
      HttpStatus.BAD_REQUEST,
    ],
  }),
  AI: defineGroup("AI", {
    AI_RESPONSE_EMPTY: [
      "Dịch vụ AI trả về phản hồi rỗng.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
    AI_RESPONSE_INVALID: [
      "Dịch vụ AI trả về dữ liệu không đúng định dạng.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
    AI_RATE_LIMITED: [
      "Quá giới hạn tần suất yêu cầu AI, vui lòng thử lại sau.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
    AI_REQUEST_FAILED: [
      "Dịch vụ AI xử lý yêu cầu thất bại (HTTP {status}).",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
    AI_QUESTIONS_INVALID: [
      "AI chưa tạo đủ câu hỏi hợp lệ hoặc chưa đủ các dạng câu hỏi. Vui lòng thử lại.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
    AI_QUESTIONS_EMPTY: [
      "Không có câu hỏi trắc nghiệm hợp lệ nào được tạo ra.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
    AI_CONFIGURATION_REQUIRED: [
      "Chưa cấu hình API key để sinh đề bằng AI.",
      HttpStatus.BAD_REQUEST,
    ],
  }),
  SYSTEM: defineGroup("SYSTEM", {
    SYSTEM_ERROR: [
      "Lỗi hệ thống khi xử lý dữ liệu",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
    MAINTENANCE_MODE: [
      "Hệ thống đang bảo trì nâng cấp. Vui lòng quay lại sau.",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
    SETTINGS_INVALID: [
      "Dữ liệu cấu hình không hợp lệ.",
      HttpStatus.BAD_REQUEST,
    ],
    UNCATEGORIZED_EXCEPTION: [
      "Uncategorized error",
      HttpStatus.INTERNAL_SERVER_ERROR,
    ],
  }),
});

const ApplicationCode = Object.freeze(
  Object.assign(
    {},
    ...Object.values(ApplicationGroups).map((group) => group.codes),
  ),
);

function formatApplicationMessage(applicationCode, parameters = {}) {
  if (
    applicationCode?.code == null ||
    !applicationCode.message ||
    !applicationCode.statusCode
  ) {
    throw new TypeError("A registered application code is required.");
  }
  if (
    !parameters ||
    typeof parameters !== "object" ||
    Array.isArray(parameters)
  ) {
    throw new TypeError(
      "Application parameters must be an object, not a custom message.",
    );
  }
  return applicationCode.message.replace(
    /\{([A-Za-z]\w*)\}/g,
    (_, key) => {
      if (!Object.hasOwn(parameters, key) || parameters[key] == null) {
        throw new TypeError(`Missing application parameter: ${key}`);
      }
      return String(parameters[key]);
    },
  );
}

module.exports = {
  ApplicationCode,
  ApplicationGroups,
  HttpStatus,
  formatApplicationMessage,
};
