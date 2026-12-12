const service = require("../services/dashboard.service");
const policy = require("../constants/monitoring.constants");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");
const AppException = require("../exceptions/app.exception");
function readDays(req) {
  const raw = req.query.days ?? String(policy.DEFAULT_DAYS);
  if (typeof raw !== "string" || !policy.ALLOWED_DAYS.map(String).includes(raw)) throw new AppException(ApplicationCode.INVALID_DATA);
  return Number(raw);
}
class DashboardController {
  async overview(req, res, next) {
    try { res.set("Cache-Control", "no-store"); return ApiResponse.send(res, ApplicationCode.ADMIN_DASHBOARD_FETCHED, await service.getOverview(readDays(req))); } catch (error) { next(error); }
  }
  async health(req, res, next) {
    try { res.set("Cache-Control", "no-store"); return ApiResponse.send(res, ApplicationCode.ADMIN_HEALTH_FETCHED, await service.getHealth(readDays(req))); } catch (error) { next(error); }
  }
}
module.exports = new DashboardController();
