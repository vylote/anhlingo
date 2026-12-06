const express = require("express");
const router = express.Router();
const gamificationController = require("../controllers/gamification.controller");
const verifyToken = require("../middlewares/auth.middleware");
router.get("/leaderboard", gamificationController.getLeaderboard);
router.get("/my-stats", verifyToken, gamificationController.getMyStats);
module.exports = router;
