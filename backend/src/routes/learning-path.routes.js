const express = require("express");
const router = express.Router();
const learningPathController = require("../controllers/learning-path.controller");
const verifyToken = require("../middlewares/auth.middleware");

router.put("/goal", verifyToken, learningPathController.updateGoal);
router.get("/", verifyToken, learningPathController.getMyLearningPath);

module.exports = router;