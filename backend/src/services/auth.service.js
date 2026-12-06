const { usernameMinLength, usernameRequirementText, USERNAME_REGEX, passwordMinLength, passwordRequirementText, PASSWORD_REGEX, BCRYPT_SALT_ROUNDS } = require("../constants/auth.constants");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const ms = require("ms");
const crypto = require("crypto");
const userRepository = require("../repositories/user.repository");
const roleRepository = require("../repositories/role.repository");
const redisClient = require("../config/redis");
const systemSettingService = require("./system-setting.service");
const { ErrorCode } = require("../common/error-code");
const AppException = require("../exceptions/app.exception");

const DEFAULT_ROLE_CODE = "STUDENT";
const SESSION_KEY_PREFIX = process.env.SESSION_KEY_PREFIX;

class AuthService {
  async registerUser({ username, email, password }) {
    if (typeof username !== "string" || !USERNAME_REGEX.test(username)) {
      throw new AppException(
        ErrorCode.INVALID_DATA,
        `Tên đăng nhập phải có tối thiểu ${usernameMinLength} ký tự, ${usernameRequirementText}.`,
      );
    }

    if (typeof password !== "string" || !PASSWORD_REGEX.test(password)) {
      throw new AppException(
        ErrorCode.INVALID_DATA,
        `Mật khẩu phải có tối thiểu ${passwordMinLength} ký tự và có ${passwordRequirementText}.`,
      );
    }

    const allowRegistration = await systemSettingService.get(
      "system.allow_registration",
      true,
    );
    if (!allowRegistration) {
      throw new AppException(
        ErrorCode.UNAUTHORIZED,
        "Hệ thống đang tạm khóa tính năng đăng ký thành viên mới. Vui lòng quay lại sau.",
      );
    }
    const existingUser = await userRepository.findByUsername(username);
    if (existingUser) {
      throw new AppException(
        ErrorCode.RESOURCE_EXISTED,
        "Tên đăng nhập đã được sử dụng",
      );
    }

    const existingEmail = await userRepository.findByEmail(email);
    if (existingEmail) {
      throw new AppException(
        ErrorCode.RESOURCE_EXISTED,
        "Địa chỉ email đã được đăng ký.",
      );
    }

    const studentRole = await roleRepository.findByCode(DEFAULT_ROLE_CODE);
    if (!studentRole) {
      throw new AppException(
        ErrorCode.SYSTEM_ERROR,
        "Vai trò STUDENT chưa được khởi tạo trong hệ thống. Vui lòng seed bảng roles trước.",
      );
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
      throw new AppException(
        ErrorCode.UNAUTHENTICATED,
        "Tên đăng nhập hoặc mật khẩu không chính xác",
      );
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new AppException(
        ErrorCode.UNAUTHENTICATED,
        "Tên đăng nhập hoặc mật khẩu không chính xác",
      );
    }

    // Kiểm tra chế độ bảo trì hệ thống
    const maintenanceMode = await systemSettingService.get(
      "system.maintenance_mode",
      false,
    );
    if (maintenanceMode && user.role !== "ADMIN") {
      throw new AppException(
        ErrorCode.SYSTEM_ERROR,
        "Hệ thống đang trong chế độ bảo trì nâng cấp. Chỉ Quản trị viên mới có thể truy cập.",
      );
    }

    const sessionId = crypto.randomUUID(); 

    const payload = {
      id: user.id,
      username: user.username,
      role: user.role,
      sid: sessionId,
    };

    const expiresIn = process.env.JWT_ACCESS_EXPIRES_IN;
    const expirySeconds = Math.floor(ms(expiresIn) / 1000);

    const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn,
    });

    // Lưu session vào Redis với TTL trùng thời hạn JWT
    // -> cho phép server chủ động thu hồi (logout) mà không cần chờ JWT tự hết hạn
    await redisClient.set(`${SESSION_KEY_PREFIX}${user.id}:${sessionId}`, accessToken, {
      EX: expirySeconds,
    });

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
      throw new AppException(
        ErrorCode.RESOURCE_NOT_FOUND,
        "Không tìm thấy hồ sơ người dùng.",
      );
    }
    return user.toJSON();
  }
}

module.exports = new AuthService();