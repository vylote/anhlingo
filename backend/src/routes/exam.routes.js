const express = require("express");
const router = express.Router();
const examController = require("../controllers/exam.controller");
const verifyToken = require("../middlewares/auth.middleware");

router.get("/", verifyToken, examController.getExams);

router.get("/placement-exam", verifyToken, examController.getPlacementExam);

router.get("/history", verifyToken, examController.getHistory);
router.get("/history/:resultId", verifyToken, examController.getHistoryDetail);

router.get("/:id", verifyToken, examController.getDetailExam);

router.post("/:id/start", verifyToken, examController.start);

router.get("/:id/questions", verifyToken, examController.getQuestionsPage);

router.post("/:id/submit", verifyToken, examController.submit);

router.post("/:id/cancel", verifyToken, examController.cancel);

router.get("/sessions/:sessionId/ai-feedback", verifyToken, examController.getAiFeedback);

module.exports = router;