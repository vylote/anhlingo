require("./env");

module.exports = {
  cookieName: process.env.COOKIE_NAME || "access_token",
  sessionKeyPrefix: process.env.SESSION_KEY_PREFIX || "session:",
  accessTokenExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "7d",
};
