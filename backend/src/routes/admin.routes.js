const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");
const examController = require("../controllers/exam.controller");
const permissionController = require("../controllers/permission.controller");
const systemSettingController = require("../controllers/system-setting.controller");
const roleController = require("../controllers/role.controller");
const topicController = require("../controllers/topic.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const AppException = require("../exceptions/app.exception");
const {
  ErrorCode
} = require("../common/error-code");
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "ADMIN") {
    return next(new AppException(ErrorCode.UNAUTHORIZED, "Truy cập bị từ chối: Yêu cầu quyền Quản trị viên (ADMIN)."));
  }
  next();
};
router.use(authMiddleware, requireAdmin);
router.get("/users", userController.getUsers);
router.get("/users/stats", userController.getUserStats);
router.get("/roles", roleController.getRoles);
router.put("/users/:id/role", userController.updateUserRole);
router.get("/role-permissions", permissionController.getRolePermissionsData);
router.put("/role-permissions/:roleId", permissionController.updateRolePermissions);
router.get("/topics", topicController.getTopics);
router.get("/exams", examController.getManagedExams);
router.get("/exams/:id", examController.getManagedExamDetail);
router.post("/exams/generate", examController.generateExam);
router.delete("/exams/:id", examController.deleteExam);
router.get("/settings", systemSettingController.getSettings);
router.put("/settings", systemSettingController.updateSettings);
router.post("/settings/reset", systemSettingController.resetDefaults);
module.exports = router;
