const { ApplicationCode } = require("../common/application-code");
const systemSettingService = require("../services/system-setting.service");
const ApiResponse = require("../common/api-response");
class SystemSettingController {
  async getSettings(req, res, next) {
    try {
      const data = await systemSettingService.getAllForAdmin();
      return ApiResponse.send(res, ApplicationCode.SETTINGS_FETCHED, data);
    } catch (error) {
      next(error);
    }
  }
  async updateSettings(req, res, next) {
    try {
      const {
        settings
      } = req.body || {};
      const data = await systemSettingService.updateSettings(settings);
      return ApiResponse.send(res, ApplicationCode.SETTINGS_UPDATED, data);
    } catch (error) {
      next(error);
    }
  }
  async resetDefaults(req, res, next) {
    try {
      const data = await systemSettingService.resetToDefaults();
      return ApiResponse.send(res, ApplicationCode.SETTINGS_RESET, data);
    } catch (error) {
      next(error);
    }
  }
}
module.exports = new SystemSettingController();
