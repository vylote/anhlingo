const streakService = require("../services/streak.service");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");
const AppException = require("../exceptions/app.exception");

function parseTimezoneOffset(value) {
  const valueText = String(value ?? "");
  if (!/^-?\d+$/.test(valueText)) {
    throw new AppException(ApplicationCode.TIMEZONE_OFFSET_INVALID);
  }
  const timezoneOffset = Number(valueText);
  if (
    !Number.isSafeInteger(timezoneOffset) ||
    timezoneOffset < -720 ||
    timezoneOffset > 840
  ) {
    throw new AppException(ApplicationCode.TIMEZONE_OFFSET_INVALID);
  }
  return timezoneOffset;
}

class StreakController {
  async record(req, res, next) {
    try {
      const userId = req.user.id;
      const timezoneOffset = parseTimezoneOffset(req.body?.timezone_offset);
      const status = await streakService.recordActivity(userId, timezoneOffset);
      return ApiResponse.send(
        res,
        ApplicationCode.STREAK_ACTIVITY_RECORDED,
        status.toJSON(),
      );
    } catch (error) {
      next(error);
    }
  }
  async testRecord(req, res, next) {
    try {
      const userId = req.user.id;
      const timezoneOffset = parseTimezoneOffset(req.body?.timezone_offset);
      const daysAgoText = String(req.body?.daysAgo ?? "");
      if (
        !/^\d+$/.test(daysAgoText) ||
        !Number.isSafeInteger(Number(daysAgoText))
      ) {
        throw new AppException(ApplicationCode.STREAK_DAYS_AGO_INVALID);
      }
      const daysAgo = Number(daysAgoText);
      const status = await streakService.testRecordActivity(
        userId,
        timezoneOffset,
        daysAgo,
      );
      return ApiResponse.send(
        res,
        ApplicationCode.STREAK_ACTIVITY_RECORDED,
        status.toJSON(),
      );
    } catch (error) {
      next(error);
    }
  }
  async status(req, res, next) {
    try {
      const userId = req.user.id;
      const timezoneOffset = parseTimezoneOffset(req.query?.timezone_offset);
      const status = await streakService.getStatus(userId, timezoneOffset);
      return ApiResponse.send(
        res,
        ApplicationCode.STREAK_STATUS_FETCHED,
        status.toJSON(),
      );
    } catch (error) {
      next(error);
    }
  }
  async week(req, res, next) {
    try {
      const userId = req.user.id;
      const timezoneOffset = parseTimezoneOffset(req.query?.timezone_offset);
      const week = await streakService.getWeekView(userId, timezoneOffset);
      return ApiResponse.send(res, ApplicationCode.STREAK_WEEK_FETCHED, week);
    } catch (error) {
      next(error);
    }
  }
}
module.exports = new StreakController();
