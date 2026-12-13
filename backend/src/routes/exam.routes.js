const express = require("express");
const router = express.Router();
const authorize = require("../middlewares/authorize.middleware");
const examController = require("../controllers/exam.controller");
const verifyToken = require("../middlewares/auth.middleware");

router.get("/", verifyToken, authorize("TAKE_EXAMS"), examController.getExams);

router.get("/placement-exam", verifyToken, authorize("TAKE_EXAMS"), examController.getPlacementExam);

router.get("/history", verifyToken, authorize("TAKE_EXAMS"), examController.getHistory);
router.get("/history/:resultId", verifyToken, authorize("TAKE_EXAMS"), examController.getHistoryDetail);

router.get("/:id", verifyToken, authorize("TAKE_EXAMS"), examController.getDetailExam);

router.post("/:id/start", verifyToken, authorize("TAKE_EXAMS"), examController.start);

router.get("/:id/questions", verifyToken, authorize("TAKE_EXAMS"), examController.getQuestionsPage);

router.post("/:id/submit", verifyToken, authorize("TAKE_EXAMS"), examController.submit);

router.post("/:id/cancel", verifyToken, authorize("TAKE_EXAMS"), examController.cancel);

router.get("/sessions/:sessionId/ai-feedback", verifyToken, authorize("TAKE_EXAMS"), examController.getAiFeedback);

module.exports = router;