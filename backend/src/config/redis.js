const { createClient } = require("redis");
const redisClient = createClient({
  url: process.env.REDIS_URL,
});
redisClient.on("connect", () => {
  console.log("KẾT NỐI REDIS THÀNH CÔNG!");
});
redisClient.on("error", (err) => {
  console.error("LỖI KẾT NỐI REDIS:", err?.code || err?.name || "Error");
});
redisClient.on("ready", () => {
  console.log("Redis Client đã sẵn sàng nhận lệnh!");
});
redisClient.on("end", () => {
  console.log("Redis Client đã ngắt kết nối!");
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
