class AppException extends Error {
  constructor(errorCode, customMessage = null) {
    super(customMessage || errorCode.message);
    this.errorCode = errorCode;
    Error.captureStackTrace(this, this.constructor);
  }
  getErrorCode() {
    return this.errorCode;
  }
}
module.exports = AppException;
