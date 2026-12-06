const { formatApplicationMessage } = require("../common/application-code");

class AppException extends Error {
  constructor(applicationCode, parameters = {}, options = {}) {
    if (!applicationCode || applicationCode.statusCode < 400) {
      throw new TypeError("AppException requires an error application code.");
    }
    super(formatApplicationMessage(applicationCode, parameters), options);
    this.name = "AppException";
    this.applicationCode = applicationCode;
    this.parameters = Object.freeze({ ...parameters });
    Error.captureStackTrace(this, this.constructor);
  }

  getApplicationCode() {
    return this.applicationCode;
  }
}

module.exports = AppException;
