const jwt = require("jsonwebtoken");
const AppException = require("../exceptions/app.exception");
const {
  ErrorCode
} = require("../common/error-code");
const redisClient = require("../config/redis");
const SESSION_KEY_PREFIX = "session:";
module.exports = async (req, res, next) => {
  const token = req.cookies?.access_token;
  if (!token) {
    return next(new AppException(ErrorCode.UNAUTHENTICATED, "Không tìm thấy Token xác thực. Truy cập bị từ chối."));
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.sid) {
      return next(new AppException(ErrorCode.UNAUTHENTICATED, "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại."));
    }
    const storedToken = await redisClient.get(`${SESSION_KEY_PREFIX}${decoded.id}:${decoded.sid}`);
    if (!storedToken || storedToken !== token) {
      console.log("token from cookies", token);
      return next(new AppException(ErrorCode.UNAUTHENTICATED, "Phiên đăng nhập đã hết hạn hoặc đã bị thu hồi. Vui lòng đăng nhập lại."));
    }
    req.user = decoded;
    if (decoded.role !== "ADMIN") {
      const systemSettingService = require("../services/system-setting.service");
      const maintenanceMode = await systemSettingService.get("system.maintenance_mode", false);
      if (maintenanceMode) {
        return next(new AppException(ErrorCode.SYSTEM_ERROR, "Hệ thống đang trong chế độ bảo trì nâng cấp. Vui lòng quay lại sau."));
      }
    }
    next();
  } catch (err) {
    next(err);
  }
};
