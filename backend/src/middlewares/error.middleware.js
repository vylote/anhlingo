const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");
const ApiResponse = require("../common/api-response");
const { safeErrorSummary } = require("../utils/safe-error");

const globalExceptionHandler = (err, req, res, next) => {
  if (err instanceof AppException) {
    return ApiResponse.send(
      res,
      err.getApplicationCode(),
      null,
      err.parameters,
    );
  }
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return ApiResponse.send(res, ApplicationCode.AUTH_SESSION_INVALID);
  }
  console.error("Unhandled application exception:", safeErrorSummary(err));
  return ApiResponse.send(res, ApplicationCode.UNCATEGORIZED_EXCEPTION);
};

const noResourceFoundHandler = (req, res, next) => {
  return ApiResponse.send(res, ApplicationCode.RESOURCE_NOT_FOUND);
};

module.exports = { globalExceptionHandler, noResourceFoundHandler };
