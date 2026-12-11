const AppException = require("../exceptions/app.exception");
const authService = require("../services/auth.service");
const ApiResponse = require("../common/api-response");
const { ApplicationCode } = require("../common/application-code");
const jwt = require("jsonwebtoken");
const { cookieName: COOKIE_NAME } = require("../config/auth");
class AuthController {
  async register(req, res, next) {
    try {
      const { username, email, password } = req.body || {};
      if (
        typeof username !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string" ||
        !username ||
        !email ||
        !password
      ) {
        throw new AppException(ApplicationCode.REGISTRATION_FIELDS_REQUIRED);
      }
      const { isValidEmail } = await import("../../../shared/email-validation.mjs");
      if (!isValidEmail(email)) {
        throw new AppException(ApplicationCode.INVALID_DATA);
      }
      const newUser = await authService.registerUser({
        username,
        email,
        password,
      });
      return ApiResponse.send(res, ApplicationCode.USER_REGISTERED, newUser);
    } catch (error) {
      next(error);
    }
  }
  async login(req, res, next) {
    try {
      const { username, password } = req.body || {};
      if (
        typeof username !== "string" ||
        typeof password !== "string" ||
        !username ||
        !password
      ) {
        throw new AppException(ApplicationCode.LOGIN_FIELDS_REQUIRED);
      }
      const { user, accessToken, expirySeconds } = await authService.loginUser({
        username,
        password,
      });
      res.cookie(COOKIE_NAME, accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: expirySeconds * 1000,
      });
      return ApiResponse.send(res, ApplicationCode.LOGIN_COMPLETED, {
        user,
      });
    } catch (error) {
      next(error);
    }
  }
  async me(req, res, next) {
    try {
      const profile = await authService.getUserProfile(req.user.id);
      return ApiResponse.send(
        res,
        ApplicationCode.AUTH_SESSION_FETCHED,
        profile,
      );
    } catch (error) {
      next(error);
    }
  }
  async logout(req, res, next) {
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    };
    try {
      const token = req.cookies?.[COOKIE_NAME] || req.cookies?.access_token;
      let decoded = null;
      if (token) {
        try {
          decoded = jwt.verify(token, process.env.JWT_SECRET, {
            ignoreExpiration: true,
          });
        } catch {
          decoded = null;
        }
      }
      if (decoded?.id && decoded?.sid) {
        await authService.logoutUser(decoded.id, decoded.sid);
      }
      res.clearCookie(COOKIE_NAME, cookieOptions);
      return ApiResponse.send(res, ApplicationCode.LOGOUT_COMPLETED, null);
    } catch (error) {
      res.clearCookie(COOKIE_NAME, cookieOptions);
      next(error);
    }
  }
  async getProfile(req, res, next) {
    try {
      const profile = await authService.getUserProfile(req.user.id);
      return ApiResponse.send(res, ApplicationCode.PROFILE_FETCHED, profile);
    } catch (error) {
      next(error);
    }
  }
}
module.exports = new AuthController();
