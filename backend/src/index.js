const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
require("./config/env");
const corsOptions = require("./config/cors");
const authRoutes = require("./routes/auth.routes");
const roleRoutes = require("./routes/role.routes");
const wordRoutes = require("./routes/word.routes");
const flashcardRoutes = require("./routes/flashcard.routes");
const streakRoutes = require("./routes/streak.routes");
const topicRoutes = require("./routes/topic.routes");
const examRoutes = require("./routes/exam.routes");
const learningPathRoutes = require("./routes/learning-path.routes");
const onBoardingRoutes = require("./routes/onboarding.route");
const lessonRoutes = require("./routes/lesson.routes");
const adminRoutes = require("./routes/admin.routes");
const gamificationRoutes = require("./routes/gamification.routes");
const {
  noResourceFoundHandler,
  globalExceptionHandler,
} = require("./middlewares/error.middleware");
const app = express();
const PORT = process.env.PORT;
app.use("/api/v1", require("./middlewares/metrics.middleware").metricsMiddleware);
app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Backend Server is running",
  });
});
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/roles", roleRoutes);
app.use("/api/v1/words", wordRoutes);
app.use("/api/v1/flashcards", flashcardRoutes);
app.use("/api/v1/streaks", streakRoutes);
app.use("/api/v1/topics", topicRoutes);
app.use("/api/v1/exams", examRoutes);
app.use("/api/v1/learning-path", learningPathRoutes);
app.use("/api/v1/onboarding", onBoardingRoutes);
app.use("/api/v1/lessons", lessonRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/gamification", gamificationRoutes);
app.use(noResourceFoundHandler);
app.use(globalExceptionHandler);
app.listen(PORT, () => {
  console.log(`Server đang chạy tại: http://localhost:${PORT}`);
});
