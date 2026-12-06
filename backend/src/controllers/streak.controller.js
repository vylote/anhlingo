const streakService = require("../services/streak.service");
const ApiResponse = require("../common/api-response");
const {
  ApplicationCode
} = require("../common/application-code");
const AppException = require("../exceptions/app.exception");
class StreakController {
  async record(req, res, next) {
    try {
      const userId = req.user.id;
      const timezoneOffset = parseInt(req.body?.timezone_offset, 10);
      if (Number.isNaN(timezoneOffset)) {
        throw new AppException(ApplicationCode.TIMEZONE_OFFSET_INVALID);
      }
      const status = await streakService.recordActivity(userId, timezoneOffset);
      return ApiResponse.send(res, ApplicationCode.STREAK_ACTIVITY_RECORDED, status.toJSON());
    } catch (error) {
      next(error);
    }
  }
  async testRecord(req, res, next) {
    try {
      const userId = req.user.id;
      const timezoneOffset = parseInt(req.body?.timezone_offset, 10);
      const daysAgo = parseInt(req.body?.daysAgo, 10);
      if (Number.isNaN(timezoneOffset)) {
        throw new AppException(ApplicationCode.TIMEZONE_OFFSET_INVALID);
      }
      if (Number.isNaN(daysAgo)) {
        throw new AppException(ApplicationCode.STREAK_DAYS_AGO_INVALID);
      }
      const status = await streakService.testRecordActivity(userId, timezoneOffset, daysAgo);
      return ApiResponse.send(res, ApplicationCode.STREAK_ACTIVITY_RECORDED, status.toJSON());
    } catch (error) {
      next(error);
    }
  }
  async status(req, res, next) {
    try {
      const userId = req.user.id;
      const timezoneOffset = parseInt(req.query?.timezone_offset, 10);
      if (Number.isNaN(timezoneOffset)) {
        throw new AppException(ApplicationCode.TIMEZONE_OFFSET_INVALID);
      }
      const status = await streakService.getStatus(userId, timezoneOffset);
      return ApiResponse.send(res, ApplicationCode.STREAK_STATUS_FETCHED, status.toJSON());
    } catch (error) {
      next(error);
    }
  }
  async week(req, res, next) {
    try {
      const userId = req.user.id;
      const timezoneOffset = parseInt(req.query?.timezone_offset, 10);
      if (Number.isNaN(timezoneOffset)) {
        throw new AppException(ApplicationCode.TIMEZONE_OFFSET_INVALID);
      }
      const week = await streakService.getWeekView(userId, timezoneOffset);
      return ApiResponse.send(res, ApplicationCode.STREAK_WEEK_FETCHED, week);
    } catch (error) {
      next(error);
    }
  }
}
module.exports = new StreakController();
