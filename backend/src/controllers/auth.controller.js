const authService = require("../services/auth.service");
const ApiResponse = require("../common/api-response");
const {
  ErrorCode
} = require("../common/error-code");
const COOKIE_NAME = process.env.COOKIE_NAME;
class AuthController {
  async register(req, res, next) {
    try {
      const {
        username,
        email,
        password
      } = req.body;
      if (!username || !email || !password) {
        return res.status(ErrorCode.INVALID_DATA.statusCode).json(ApiResponse.builder().code(ErrorCode.INVALID_DATA.code).message("Vui lòng cung cấp đầy đủ username, email và password.").build());
      }
      const newUser = await authService.registerUser({
        username,
        email,
        password
      });
      return res.status(ErrorCode.SUCCESS.statusCode).json(ApiResponse.builder().code(ErrorCode.SUCCESS.code).message("Đăng ký tài khoản học viên thành công!").result(newUser).build());
    } catch (error) {
      next(error);
    }
  }
  async login(req, res, next) {
    try {
      const {
        username,
        password
      } = req.body;
      if (!username || !password) {
        return res.status(ErrorCode.INVALID_DATA.statusCode).json(ApiResponse.builder().code(ErrorCode.INVALID_DATA.code).message("Vui lòng điền tên đăng nhập và mật khẩu.").build());
      }
      const {
        user,
        accessToken,
        expirySeconds
      } = await authService.loginUser({
        username,
        password
      });
      res.cookie(COOKIE_NAME, accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: expirySeconds * 1000
      });
      return res.status(ErrorCode.SUCCESS.statusCode).json(ApiResponse.builder().code(ErrorCode.SUCCESS.code).message("Đăng nhập thành công").result({
        user
      }).build());
    } catch (error) {
      next(error);
    }
  }
  async me(req, res, next) {
    try {
      const profile = await authService.getUserProfile(req.user.id);
      return res.status(ErrorCode.SUCCESS.statusCode).json(ApiResponse.builder().code(ErrorCode.SUCCESS.code).message("Lấy thông tin phiên đăng nhập thành công").result(profile).build());
    } catch (error) {
      next(error);
    }
  }
  async logout(req, res, next) {
    try {
      const token = req.cookies?.[COOKIE_NAME] || req.cookies?.access_token;
      if (token) {
        try {
          const jwt = require("jsonwebtoken");
          const decoded = jwt.decode(token);
          if (decoded?.id && decoded?.sid) {
            await authService.logoutUser(decoded.id, decoded.sid);
          }
        } catch (e) {
          console.warn("Lỗi thu hồi session redis khi logout:", e.message);
        }
      }
      res.clearCookie(COOKIE_NAME || "access_token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
      });
      return res.status(ErrorCode.SUCCESS.statusCode).json(ApiResponse.builder().code(ErrorCode.SUCCESS.code).message("Đăng xuất thành công").build());
    } catch (error) {
      next(error);
    }
  }
  async getProfile(req, res, next) {
    try {
      const profile = await authService.getUserProfile(req.user.id);
      return res.status(ErrorCode.SUCCESS.statusCode).json(ApiResponse.builder().code(ErrorCode.SUCCESS.code).message("Lấy hồ sơ cá nhân thành công").result(profile).build());
    } catch (error) {
      next(error);
    }
  }
}
module.exports = new AuthController();
