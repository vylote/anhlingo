const AppException = require('../exceptions/app.exception');
const {
  ErrorCode
} = require('../common/error-code');
const ApiResponse = require('../common/api-response');
const globalExceptionHandler = (err, req, res, next) => {
  if (err instanceof AppException) {
    const errorCode = err.getErrorCode();
    return res.status(errorCode.statusCode).json(ApiResponse.builder().code(errorCode.code).message(err.message || errorCode.message).build());
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    const errorCode = ErrorCode.AUTH_SESSION_INVALID;
    return res.status(errorCode.statusCode).json(ApiResponse.builder().code(errorCode.code).message(errorCode.message).build());
  }
  console.error('BẮT ĐƯỢC THỦ PHẠM GÂY LỖI 9999:', err);
  const errorCode = ErrorCode.UNCATEGORIZED_EXCEPTION;
  return res.status(errorCode.statusCode).json(ApiResponse.builder().code(errorCode.code).message(errorCode.message).build());
};
const noResourceFoundHandler = (req, res, next) => {
  const errorCode = ErrorCode.RESOURCE_NOT_FOUND;
  return res.status(errorCode.statusCode).json(ApiResponse.builder().code(errorCode.code).message(errorCode.message).build());
};
module.exports = {
  globalExceptionHandler,
  noResourceFoundHandler
};
