const {
  USERNAME_REGEX,
  PASSWORD_REGEX,
  BCRYPT_SALT_ROUNDS,
} = require("../constants/auth.constants");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const ms = require("ms");
const crypto = require("node:crypto");
const userRepository = require("../repositories/user.repository");
const roleRepository = require("../repositories/role.repository");
const redisClient = require("../config/redis");
const {
  sessionKeyPrefix: SESSION_KEY_PREFIX,
  accessTokenExpiresIn,
} = require("../config/auth");
const systemSettingService = require("./system-setting.service");
const { ApplicationCode } = require("../common/application-code");
const AppException = require("../exceptions/app.exception");
const DEFAULT_ROLE_CODE = "STUDENT";
class AuthService {
  async registerUser({ username, email, password }) {
    if (typeof username !== "string" || !USERNAME_REGEX.test(username)) {
      throw new AppException(ApplicationCode.USERNAME_INVALID);
    }
    if (typeof password !== "string" || !PASSWORD_REGEX.test(password)) {
      throw new AppException(ApplicationCode.PASSWORD_INVALID);
    }
    const allowRegistration = await systemSettingService.get(
      "system.allow_registration",
      true,
    );
    if (!allowRegistration) {
      throw new AppException(ApplicationCode.REGISTRATION_DISABLED);
    }
    const existingUser = await userRepository.findByUsername(username);
    if (existingUser) {
      throw new AppException(ApplicationCode.USERNAME_EXISTED);
    }
    const existingEmail = await userRepository.findByEmail(email);
    if (existingEmail) {
      throw new AppException(ApplicationCode.EMAIL_EXISTED);
    }
    const studentRole = await roleRepository.findByCode(DEFAULT_ROLE_CODE);
    if (!studentRole) {
      throw new AppException(ApplicationCode.STUDENT_ROLE_NOT_CONFIGURED);
    }
    const salt = await bcrypt.genSalt(BCRYPT_SALT_ROUNDS);
    const passwordHash = await bcrypt.hash(password, salt);
    const newUser = await userRepository.create({
      username,
      email,
      password_hash: passwordHash,
      role_id: studentRole.id,
    });
    return newUser.toJSON();
  }
  async loginUser({ username, password }) {
    let user = await userRepository.findByUsername(username);
    if (!user) {
      user = await userRepository.findByEmail(username);
    }
    if (!user) {
      throw new AppException(ApplicationCode.INVALID_CREDENTIALS);
    }
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new AppException(ApplicationCode.INVALID_CREDENTIALS);
    }
    const maintenanceMode = await systemSettingService.get(
      "system.maintenance_mode",
      false,
    );
    if (maintenanceMode && user.role !== "ADMIN") {
      throw new AppException(ApplicationCode.MAINTENANCE_MODE);
    }
    const sessionId = crypto.randomUUID();
    const payload = {
      id: user.id,
      username: user.username,
      role: user.role,
      sid: sessionId,
    };
    const expiresIn = accessTokenExpiresIn;
    const expiryMilliseconds = ms(expiresIn);
    if (!Number.isFinite(expiryMilliseconds) || expiryMilliseconds < 1000) {
      throw new Error(
        "JWT_ACCESS_EXPIRES_IN phải là thời lượng hợp lệ tối thiểu 1 giây.",
      );
    }
    const expirySeconds = Math.floor(expiryMilliseconds / 1000);
    const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn,
    });
    await redisClient.set(
      `${SESSION_KEY_PREFIX}${user.id}:${sessionId}`,
      accessToken,
      {
        EX: expirySeconds,
      },
    );
    return {
      user: user.toJSON(),
      accessToken,
      expirySeconds,
    };
  }
  async logoutUser(userId, sessionId) {
    await redisClient.del(`${SESSION_KEY_PREFIX}${userId}:${sessionId}`);
  }
  async logoutAllSessions(userId) {
    const keys = await redisClient.keys(`${SESSION_KEY_PREFIX}${userId}:*`);
    if (keys.length > 0) {
      await redisClient.del(keys);
    }
  }
  async getUserProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppException(ApplicationCode.USER_NOT_EXISTED);
    }
    return user.toJSON();
  }
}
module.exports = new AuthService();
