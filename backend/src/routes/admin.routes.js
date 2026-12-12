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
  ApplicationCode
} = require("../common/application-code");
const requireAdmin = (req, res, next) => {
  if (req.user?.role !== "ADMIN") {
    return next(new AppException(ApplicationCode.ADMIN_REQUIRED));
  }
  next();
};
const dashboardController = require("../controllers/dashboard.controller");
router.use(authMiddleware, requireAdmin);
router.get("/dashboard", dashboardController.overview);
router.get("/health", dashboardController.health);
router.get("/users", userController.getUsers);
router.get("/users/stats", userController.getUserStats);
router.get("/roles", roleController.getAllRoles);
router.put("/users/:id/role", userController.updateUserRole);
router.get("/role-permissions", permissionController.getRolePermissionsData);
router.put("/role-permissions/:roleId", permissionController.updateRolePermissions);
router.get("/topics", topicController.getAll);
router.get("/exams", examController.getManagedExams);
router.get("/exams/:id", examController.getManagedExamDetail);
router.post("/exams/generate", examController.generateExam);
router.delete("/exams/:id", examController.deleteExam);
router.get("/settings", systemSettingController.getSettings);
router.put("/settings", systemSettingController.updateSettings);
router.post("/settings/reset", systemSettingController.resetDefaults);
module.exports = router;
