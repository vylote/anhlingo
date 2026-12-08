const streakRepository = require("../repositories/streak.repository");
const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");
const { StreakStatus } = require("../models/streak.model");
const DEFAULT_TIMEZONE_OFFSET_MINUTES = 0;
const MIN_TIMEZONE_OFFSET_MINUTES = -720;
const MAX_TIMEZONE_OFFSET_MINUTES = 840;
class StreakService {
  _normalizeTimezoneOffset(timezoneOffsetMinutes) {
    const offset = timezoneOffsetMinutes ?? DEFAULT_TIMEZONE_OFFSET_MINUTES;
    if (
      !Number.isInteger(offset) ||
      offset < MIN_TIMEZONE_OFFSET_MINUTES ||
      offset > MAX_TIMEZONE_OFFSET_MINUTES
    ) {
      throw new AppException(ApplicationCode.TIMEZONE_OFFSET_INVALID);
    }
    return offset;
  }

  _getLocalDateStr(timezoneOffsetMinutes, daysAgo = 0) {
    const now = new Date();
    const localMillis =
      now.getTime() +
      timezoneOffsetMinutes * 60 * 1000 -
      daysAgo * 24 * 60 * 60 * 1000;
    const localDate = new Date(localMillis);
    const year = localDate.getUTCFullYear();
    const month = String(localDate.getUTCMonth() + 1).padStart(2, "0");
    const day = String(localDate.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  _subtractOneDay(dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() - 1);
    const year = dt.getUTCFullYear();
    const month = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const day = String(dt.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  async testRecordActivity(userId, timezoneOffsetMinutes, daysAgo) {
    timezoneOffsetMinutes = this._normalizeTimezoneOffset(
      timezoneOffsetMinutes,
    );
    const todayStr = this._getLocalDateStr(timezoneOffsetMinutes, daysAgo);
    await streakRepository.recordActivity(
      userId,
      todayStr,
      timezoneOffsetMinutes,
    );
    return this.getStatus(userId, timezoneOffsetMinutes);
  }
  async recordActivity(userId, timezoneOffsetMinutes) {
    timezoneOffsetMinutes = this._normalizeTimezoneOffset(
      timezoneOffsetMinutes,
    );
    const todayStr = this._getLocalDateStr(timezoneOffsetMinutes);
    await streakRepository.recordActivity(
      userId,
      todayStr,
      timezoneOffsetMinutes,
    );
    return this.getStatus(userId, timezoneOffsetMinutes);
  }
  async getStatus(userId, timezoneOffsetMinutes) {
    timezoneOffsetMinutes = this._normalizeTimezoneOffset(
      timezoneOffsetMinutes,
    );
    const dates = await streakRepository.findActivityDates(userId);
    const dateSet = new Set(dates);
    const todayStr = this._getLocalDateStr(timezoneOffsetMinutes);
    const yesterdayStr = this._subtractOneDay(todayStr);
    const hasToday = dateSet.has(todayStr);
    const hasYesterday = dateSet.has(yesterdayStr);
    if (!hasToday && !hasYesterday) {
      return new StreakStatus({
        currentStreak: 0,
        completedToday: false,
      });
    }
    const completedToday = hasToday;
    let expectedDate = hasToday ? todayStr : yesterdayStr;
    let currentStreak = 0;
    while (dateSet.has(expectedDate)) {
      currentStreak++;
      expectedDate = this._subtractOneDay(expectedDate);
    }
    return new StreakStatus({
      currentStreak,
      completedToday,
    });
  }
  async getWeekView(userId, timezoneOffsetMinutes, days = 7) {
    timezoneOffsetMinutes = this._normalizeTimezoneOffset(
      timezoneOffsetMinutes,
    );
    const dates = await streakRepository.findActivityDates(userId);
    const dateSet = new Set(dates);
    const todayStr = this._getLocalDateStr(timezoneOffsetMinutes);
    const result = [];
    let cursor = todayStr;
    for (let i = 0; i < days; i++) {
      result.unshift({
        date: cursor,
        completed: dateSet.has(cursor),
      });
      cursor = this._subtractOneDay(cursor);
    }
    return result;
  }
}
module.exports = new StreakService();
