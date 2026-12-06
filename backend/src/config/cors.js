const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean)
  .map((value) => {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new TypeError("FRONTEND_URL must contain HTTP or HTTPS URLs.");
    }
    return url.origin;
  });

if (allowedOrigins.length === 0) {
  throw new TypeError("FRONTEND_URL is required for browser access.");
}

module.exports = {
  origin: [...new Set(allowedOrigins)],
  credentials: true,
};
