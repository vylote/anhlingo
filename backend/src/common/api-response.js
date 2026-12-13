const {
  ApplicationCode,
  formatApplicationMessage,
} = require("./application-code");

class ApiResponse {
  constructor({
    code = ApplicationCode.SUCCESS.code,
    message = ApplicationCode.SUCCESS.message,
    result = null,
  } = {}) {
    this.code = String(code);
    this.message = message;
    this.result = result;
  }

  static from(applicationCode, result = null, parameters = {}) {
    return new ApiResponse({
      code: applicationCode.code,
      message: formatApplicationMessage(applicationCode, parameters),
      result,
    });
  }

  static success(
    result = null,
    applicationCode = ApplicationCode.SUCCESS,
    parameters = {},
  ) {
    if (
      !applicationCode ||
      applicationCode.statusCode < 200 ||
      applicationCode.statusCode >= 300
    ) {
      throw new TypeError("A successful application code is required.");
    }
    return ApiResponse.from(applicationCode, result, parameters);
  }

  static send(res, applicationCode, result = null, parameters = {}) {
    const response = ApiResponse.from(applicationCode, result, parameters);
    res.locals.applicationCode = response.code;
    return res.status(applicationCode.statusCode).json(response);
  }
}

module.exports = ApiResponse;
