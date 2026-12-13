const express = require("express");
const router = express.Router();
const authorize = require("../middlewares/authorize.middleware");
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
router.get("/dashboard", authorize("VIEW_ALL_RESULTS"), dashboardController.overview);
router.get("/api-logs", authorize("VIEW_ALL_RESULTS"), dashboardController.logs);
router.get("/health", authorize("VIEW_ALL_RESULTS"), dashboardController.health);
router.get("/users", authorize("MANAGE_USERS"), userController.getUsers);
router.get("/users/stats", authorize("MANAGE_USERS"), userController.getUserStats);
router.get("/roles", authorize("MANAGE_USERS"), roleController.getAllRoles);
router.put("/users/:id/role", authorize("MANAGE_USERS"), userController.updateUserRole);
router.get("/role-permissions", authorize("MANAGE_USERS"), permissionController.getRolePermissionsData);
router.put("/role-permissions/:roleId", authorize("MANAGE_USERS"), permissionController.updateRolePermissions);
router.get("/topics", topicController.getAll);
router.get("/exams", authorize("MANAGE_EXAMS"), examController.getManagedExams);
router.get("/exams/:id", authorize("MANAGE_EXAMS"), examController.getManagedExamDetail);
router.post("/exams/generate", authorize("MANAGE_EXAMS"), examController.generateExam);
router.delete("/exams/:id", authorize("MANAGE_EXAMS"), examController.deleteExam);
router.get("/settings", authorize("MANAGE_USERS"), systemSettingController.getSettings);
router.put("/settings", authorize("MANAGE_USERS"), systemSettingController.updateSettings);
router.post("/settings/reset", authorize("MANAGE_USERS"), systemSettingController.resetDefaults);
module.exports = router;
