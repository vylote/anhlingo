import { Routes, Route, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

import HomePage from "../pages/HomePage";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import ReviewPage from "../pages/ReviewPage";
import ProfilePage from "../pages/ProfilePage";
import SettingsPage from "../pages/SettingsPage";
import ExamTopicsPage from "../pages/ExamTopicsPage";
import ExamHistoryDetailPage from "../pages/ExamHistoryDetailPage";
import ExamDetailPage from "../pages/ExamDetailPage";
import ExamTakingPage from "../pages/ExamTakingPage";
import DictionaryPage from "../pages/DictionaryPage";
import ExamListPage from "../pages/ExamListPage";
import OnboardingPage from "../pages/OnboardingPage";
import PlacementTestPage from "../pages/PlacementTestPage";
import LearningPathPage from "../pages/LearningPathPage";
import TopicLessonPage from "../pages/TopicLessonPage";
import AdminLoginPage from "../pages/AdminLoginPage";
import AdminDashboardPage from "../pages/AdminDashboardPage";
import AdminUsersPage from "../pages/AdminUsersPage";
import AdminPermissionsPage from "../pages/AdminPermissionsPage";
import AdminExamsPage from "../pages/AdminExamsPage";
import AdminExamGeneratePage from "../pages/AdminExamGeneratePage";
import AdminSettingsPage from "../pages/AdminSettingsPage";

// 1. Đưa ProtectedRoute ra ngoài AppRoutes
const ProtectedRoute = ({ children }) => {
  const { user } = useSelector((state) => state.auth);
  const needsOnboarding = user && user.role !== "ADMIN" && !user.tier;

  if (!user) return <Navigate to="/login" replace />;
  if (needsOnboarding) return <Navigate to="/onboarding" replace />;

  return children;
};

// Route bảo vệ dành riêng cho Quản trị viên
const AdminRoute = ({ children }) => {
  const { user } = useSelector((state) => state.auth);

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }
  if (user.role !== "ADMIN") {
    return <Navigate to="/learn" replace />;
  }

  return children;
};

export const AppRoutes = () => {
  const { user } = useSelector((state) => state.auth);
  const needsOnboarding = user && user.role !== "ADMIN" && !user.tier;

  return (
    <Routes>
      {/* Trang Landing Page: Chưa đăng nhập thì xem, có user rồi thì vào /learn (ADMIN vào /admin/dashboard) */}
      <Route
        path="/"
        element={
          !user ? (
            <HomePage />
          ) : user.role === "ADMIN" ? (
            <Navigate to="/admin/dashboard" replace />
          ) : (
            <Navigate to="/learn" replace />
          )
        }
      />

      <Route
        path="/login"
        element={
          !user ? (
            <LoginPage />
          ) : user.role === "ADMIN" ? (
            <Navigate to="/admin/dashboard" replace />
          ) : (
            <Navigate to="/learn" replace />
          )
        }
      />
      <Route
        path="/register"
        element={
          !user ? (
            <RegisterPage />
          ) : user.role === "ADMIN" ? (
            <Navigate to="/admin/dashboard" replace />
          ) : (
            <Navigate to="/learn" replace />
          )
        }
      />

      <Route
        path="/onboarding"
        element={
          !user ? (
            <Navigate to="/login" replace />
          ) : user.role === "ADMIN" ? (
            <Navigate to="/admin/dashboard" replace />
          ) : !needsOnboarding ? (
            <Navigate to="/learn" replace />
          ) : (
            <OnboardingPage />
          )
        }
      />
      <Route
        path="/placement-test"
        element={
          !user ? (
            <Navigate to="/login" replace />
          ) : user.role === "ADMIN" ? (
            <Navigate to="/learn" replace />
          ) : !needsOnboarding ? (
            <Navigate to="/learn" replace />
          ) : (
            <PlacementTestPage />
          )
        }
      />

      {/* --- CÁC ROUTE ĐƯỢC BẢO VỆ BỞI PROTECTED ROUTE --- */}
      <Route
        path="/learn"
        element={
          <ProtectedRoute>
            <LearningPathPage />
          </ProtectedRoute>
        }
      />

      <Route path="/learn/topics/:topicId" element={<ProtectedRoute><TopicLessonPage /></ProtectedRoute>} />

      {/* 2. LUYỆN ĐỀ (Đổi path thành /exams cho chuẩn nghĩa) */}
      <Route
        path="/exams"
        element={
          <ProtectedRoute>
            <ExamTopicsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/exams/topics/:topicId"
        element={
          <ProtectedRoute>
            <ExamListPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/exams/history/:resultId"
        element={
          <ProtectedRoute>
            <ExamHistoryDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/exams/:id"
        element={
          <ProtectedRoute>
            <ExamDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/exams/:id/take"
        element={
          <ProtectedRoute>
            <ExamTakingPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dictionary"
        element={
          <ProtectedRoute>
            <DictionaryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/review"
        element={
          <ProtectedRoute>
            <ReviewPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <SettingsPage />
          </ProtectedRoute>
        }
      />

      {/* --- CỔNG QUẢN TRỊ VIÊN (ADMIN PORTAL) --- */}
      <Route
        path="/admin/login"
        element={
          !user ? (
            <AdminLoginPage />
          ) : user.role === "ADMIN" ? (
            <Navigate to="/admin/dashboard" replace />
          ) : (
            <Navigate to="/learn" replace />
          )
        }
      />
      <Route
        path="/admin"
        element={<Navigate to="/admin/dashboard" replace />}
      />
      <Route
        path="/admin/dashboard"
        element={
          <AdminRoute>
            <AdminDashboardPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <AdminRoute>
            <AdminUsersPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/permissions"
        element={
          <AdminRoute>
            <AdminPermissionsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/exams"
        element={
          <AdminRoute>
            <AdminExamsPage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/exams/generate"
        element={
          <AdminRoute>
            <AdminExamGeneratePage />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <AdminRoute>
            <AdminSettingsPage />
          </AdminRoute>
        }
      />

      {/* Route không khớp -> về trang chủ */}
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
};
