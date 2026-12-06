function formatMessage(template, parameters) {
  return template.replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g, (_, key) => {
    if (!Object.hasOwn(parameters, key) || parameters[key] == null) {
      throw new TypeError(`Missing error parameter: ${key}`);
    }
    return String(parameters[key]);
  });
}

class AppException extends Error {
  constructor(errorCode, parameters = {}, options = {}) {
    if (!errorCode || errorCode.code == null || !errorCode.message || !errorCode.statusCode) {
      throw new TypeError("A registered error code is required.");
    }
    if (!parameters || typeof parameters !== "object" || Array.isArray(parameters)) {
      throw new TypeError("Error parameters must be an object, not a custom message.");
    }
    super(formatMessage(errorCode.message, parameters), options);
    this.name = "AppException";
    this.errorCode = errorCode;
    Error.captureStackTrace(this, this.constructor);
  }

  getErrorCode() {
    return this.errorCode;
  }
}

module.exports = AppException;
