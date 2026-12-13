const apiLog = require("../repositories/api-log.repository");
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
  async logs(req, res, next) {
    try {
      const raw = req.query.page ?? "1";
      const page = Number(raw);
      if (typeof raw !== "string" || !/^\d+$/.test(raw) || !Number.isSafeInteger(page) || page < 1 || page > Math.floor(Number.MAX_SAFE_INTEGER / policy.API_LOG_PAGE_SIZE)) {
        throw new AppException(ApplicationCode.INVALID_DATA);
      }
      res.set("Cache-Control", "no-store");
      const { username = "", path = "", requestId = "", method = "", status = "", from = "", to = "" } = req.query;
      if ([username, path, requestId].some(value => typeof value !== "string" || value.length > 120) ||
        typeof method !== "string" || !/^(GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)?$/.test(method) ||
        typeof status !== "string" || !/^([1-5]xx|aborted)?$/.test(status) ||
        [from, to].some(value => typeof value !== "string" || (value && (value.length !== 24 || !Number.isFinite(Date.parse(value)))))) {
        throw new AppException(ApplicationCode.INVALID_DATA);
      }
      const start = from ? new Date(from) : null;
      const end = to ? new Date(to) : null;
      if (start && end && start > end) throw new AppException(ApplicationCode.INVALID_DATA);
      return ApiResponse.send(res, ApplicationCode.SUCCESS, await apiLog.list(page, {
        username: username.trim(), path: path.trim(), requestId: requestId.trim(), method, status, from: start, to: end,
      }));
    } catch (error) { next(error); }
  }
  async health(req, res, next) {
    try { res.set("Cache-Control", "no-store"); return ApiResponse.send(res, ApplicationCode.ADMIN_HEALTH_FETCHED, await service.getHealth(readDays(req))); } catch (error) { next(error); }
  }
}
module.exports = new DashboardController();
