const jwt = require("jsonwebtoken");
const AppException = require("../exceptions/app.exception");
const { ApplicationCode } = require("../common/application-code");
const {
  cookieName: COOKIE_NAME,
  sessionKeyPrefix: SESSION_KEY_PREFIX,
} = require("../config/auth");
const redisClient = require("../config/redis");
module.exports = async function authenticate(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    return next(new AppException(ApplicationCode.TOKEN_REQUIRED));
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.sid) {
      return next(new AppException(ApplicationCode.AUTH_SESSION_INVALID));
    }
    const storedToken = await redisClient.get(
      `${SESSION_KEY_PREFIX}${decoded.id}:${decoded.sid}`,
    );
    if (!storedToken || storedToken !== token) {
      return next(new AppException(ApplicationCode.AUTH_SESSION_EXPIRED));
    }
    const user = await require("../repositories/user.repository").findById(decoded.id);
    if (!user) return next(new AppException(ApplicationCode.USER_NOT_EXISTED));
    req.user = { ...decoded, role: user.role };

    if (req.user.role !== "ADMIN") {
      const systemSettingService = require("../services/system-setting.service");
      const maintenanceMode = await systemSettingService.get(
        "system.maintenance_mode",
        false,
      );
      if (maintenanceMode) {
        return next(new AppException(ApplicationCode.MAINTENANCE_MODE));
      }
    }
    next();
  } catch (err) {
    next(err);
  }
};
