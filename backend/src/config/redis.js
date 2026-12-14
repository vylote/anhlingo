const { createClient } = require("redis");
const redisClient = createClient({
  url: process.env.REDIS_URL,
});
redisClient.on("error", (err) => {
  console.error("LỖI KẾT NỐI REDIS:", err?.code || err?.name || "Error");
});
(async () => {
  try {
    await redisClient.connect();
  } catch (error) {
    console.error(
      "Không thể khởi động Redis:",
      error?.code || error?.name || "Error",
    );
  }
})().catch(error => {
  console.error("Không thể kết nối Redis:", error?.name || "Error");
});
module.exports = redisClient;
