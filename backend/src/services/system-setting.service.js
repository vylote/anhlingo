const { XP_DEFAULTS, isValidXpSetting } = require("../constants/xp-settings");
const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");
const systemSettingRepository = require("../repositories/system-setting.repository");
const redisClient = require("../config/redis");
const { safeErrorSummary } = require("../utils/safe-error");
const { DEFAULT_SETTINGS } = require("../scripts/init-settings");
const CACHE_KEY = "system:settings:all";
const CACHE_TTL_SECONDS = 3600;
class SystemSettingService {
  _castValue(value, dataType) {
    if (value === null || value === undefined) return null;
    switch (dataType) {
      case "boolean":
        return String(value).toLowerCase() === "true";
      case "number": {
        const num = Number.parseFloat(value);
        return Number.isNaN(num) ? 0 : num;
      }
      case "json":
        try {
          return JSON.parse(value);
        } catch {
          return value;
        }
      case "string":
      default:
        return String(value);
    }
  }
  async getSettingsMap() {
    try {
      const cached = await redisClient.get(CACHE_KEY);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (err) {
      console.warn(
        "Redis get settings error, fallback DB:",
        safeErrorSummary(err),
      );
    }
    const rows = await systemSettingRepository.findAll();
    const map = {};
    for (const r of rows) {
      map[r.key] = this._castValue(r.value, r.data_type);
    }
    try {
      await redisClient.set(CACHE_KEY, JSON.stringify(map), {
        EX: CACHE_TTL_SECONDS,
      });
    } catch (err) {
      console.warn("Redis set settings error:", safeErrorSummary(err));
    }
    return map;
  }
  async get(key, defaultValue = null) {
    const map = await this.getSettingsMap();
    if (key in map) {
      return map[key];
    }
    return defaultValue;
  }
  async getAllForAdmin() {
    const rows = await systemSettingRepository.findAll();
    const grouped = {};
    for (const r of rows) {
      if (!grouped[r.group_name]) {
        grouped[r.group_name] = [];
      }
      grouped[r.group_name].push({
        key: r.key,
        value: this._castValue(r.value, r.data_type),
        rawValue: r.value,
        dataType: r.data_type,
        groupName: r.group_name,
        label: r.label,
        description: r.description,
        updatedAt: r.updated_at,
      });
    }
    return {
      settings: rows.map((r) => ({
        key: r.key,
        value: this._castValue(r.value, r.data_type),
        rawValue: r.value,
        dataType: r.data_type,
        groupName: r.group_name,
        label: r.label,
        description: r.description,
        updatedAt: r.updated_at,
      })),
      grouped,
    };
  }
  async updateSettings(settingsMap) {
    if (
      !settingsMap ||
      typeof settingsMap !== "object" ||
      Array.isArray(settingsMap)
    ) {
      throw new AppException(ApplicationCode.SETTINGS_INVALID);
    }
    const updates = Object.entries(settingsMap).map(([key, value]) => {
      if (
        !key.trim() ||
        (Object.hasOwn(XP_DEFAULTS, key) && !isValidXpSetting(key, value)) ||
        !["string", "number", "boolean"].includes(typeof value) ||
        (typeof value === "number" && !Number.isFinite(value))
      ) {
        throw new AppException(ApplicationCode.SETTINGS_INVALID);
      }
      return { key, value: String(value) };
    });
    if (updates.length > 0) {
      await systemSettingRepository.updateBatch(updates);
      try {
        await redisClient.del(CACHE_KEY);
      } catch (err) {
        console.warn("Redis del settings error:", safeErrorSummary(err));
      }
    }
    return await this.getAllForAdmin();
  }
  async resetToDefaults() {
    await systemSettingRepository.resetDefaults(DEFAULT_SETTINGS);
    try {
      await redisClient.del(CACHE_KEY);
    } catch (err) {
      console.warn("Redis del settings error:", safeErrorSummary(err));
    }
    return await this.getAllForAdmin();
  }
}
module.exports = new SystemSettingService();
