const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");

function parseBoundedInteger(
  value,
  {
    min = 1,
    max = 2147483647,
    defaultValue,
    errorCode = ApplicationCode.INVALID_DATA,
  } = {},
) {
  if (value === undefined || value === null || value === "") {
    if (defaultValue !== undefined) return defaultValue;
    throw new AppException(errorCode);
  }
  const text = String(value);
  if (!/^-?\d+$/.test(text)) throw new AppException(errorCode);
  const parsed = Number(text);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    throw new AppException(errorCode);
  }
  return parsed;
}

function parseTimezoneOffset(value) {
  return parseBoundedInteger(value, {
    min: -720,
    max: 840,
    errorCode: ApplicationCode.TIMEZONE_OFFSET_INVALID,
  });
}

module.exports = { parseBoundedInteger, parseTimezoneOffset };
