import AdminApiLogsPage from "../pages/AdminApiLogsPage";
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
import AdminDesktopOnly from "../components/AdminDesktopOnly";
import AdminLoginPage from "../pages/AdminLoginPage";
import AdminDashboardPage from "../pages/AdminDashboardPage";
import AdminUsersPage from "../pages/AdminUsersPage";
import AdminPermissionsPage from "../pages/AdminPermissionsPage";
import AdminExamsPage from "../pages/AdminExamsPage";
import AdminExamGeneratePage from "../pages/AdminExamGeneratePage";
import AdminSettingsPage from "../pages/AdminSettingsPage";
const ProtectedRoute = ({
  children
}) => {
  const {
    user
  } = useSelector(state => state.auth);
  const needsOnboarding = user && user.role !== "ADMIN" && !user.tier;
  if (!user) return <Navigate to="/login" replace />;
  if (needsOnboarding) return <Navigate to="/onboarding" replace />;
  return children;
};
const AdminRoute = ({
  children
}) => {
  const {
    user
  } = useSelector(state => state.auth);
  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }
  if (user.role !== "ADMIN") {
    return <Navigate to="/learn" replace />;
  }
  return children;
};
export const AppRoutes = () => {
  const {
    user
  } = useSelector(state => state.auth);
  const needsOnboarding = user && user.role !== "ADMIN" && !user.tier;
  function _resolveValue() {
    if (!user) {
      return <HomePage />;
    }
    if (user.role === "ADMIN") {
      return <Navigate to="/admin/dashboard" replace />;
    }
    return <Navigate to="/learn" replace />;
  }
  function _resolveValue2() {
    if (!user) {
      return <LoginPage />;
    }
    if (user.role === "ADMIN") {
      return <Navigate to="/admin/dashboard" replace />;
    }
    return <Navigate to="/learn" replace />;
  }
  function _resolveValue3() {
    if (!user) {
      return <RegisterPage />;
    }
    if (user.role === "ADMIN") {
      return <Navigate to="/admin/dashboard" replace />;
    }
    return <Navigate to="/learn" replace />;
  }
  function _resolveValue4() {
    if (!user) {
      return <Navigate to="/login" replace />;
    }
    if (user.role === "ADMIN") {
      return <Navigate to="/admin/dashboard" replace />;
    }
    if (!needsOnboarding) {
      return <Navigate to="/learn" replace />;
    }
    return <OnboardingPage />;
  }
  function _resolveValue5() {
    if (!user) {
      return <Navigate to="/login" replace />;
    }
    if (user.role === "ADMIN") {
      return <Navigate to="/learn" replace />;
    }
    if (!needsOnboarding) {
      return <Navigate to="/learn" replace />;
    }
    return <PlacementTestPage />;
  }
  function _resolveValue6() {
    if (!user) {
      return <AdminLoginPage />;
    }
    if (user.role === "ADMIN") {
      return <Navigate to="/admin/dashboard" replace />;
    }
    return <Navigate to="/learn" replace />;
  }
  return <Routes>

      <Route path="/" element={_resolveValue()} />

      <Route path="/login" element={_resolveValue2()} />
      <Route path="/register" element={_resolveValue3()} />

      <Route path="/onboarding" element={_resolveValue4()} />
      <Route path="/placement-test" element={_resolveValue5()} />


      <Route path="/learn" element={<ProtectedRoute>
            <LearningPathPage />
          </ProtectedRoute>} />

      <Route path="/learn/topics/:topicId" element={<ProtectedRoute><TopicLessonPage /></ProtectedRoute>} />


      <Route path="/exams" element={<ProtectedRoute>
            <ExamTopicsPage />
          </ProtectedRoute>} />
      <Route path="/exams/topics/:topicId" element={<ProtectedRoute>
            <ExamListPage />
          </ProtectedRoute>} />
      <Route path="/exams/history/:resultId" element={<ProtectedRoute>
            <ExamHistoryDetailPage />
          </ProtectedRoute>} />
      <Route path="/exams/:id" element={<ProtectedRoute>
            <ExamDetailPage />
          </ProtectedRoute>} />
      <Route path="/exams/:id/take" element={<ProtectedRoute>
            <ExamTakingPage />
          </ProtectedRoute>} />

      <Route path="/dictionary" element={<ProtectedRoute>
            <DictionaryPage />
          </ProtectedRoute>} />
      <Route path="/learn/review" element={<ProtectedRoute>
            <ReviewPage key="learning-path-review" />
          </ProtectedRoute>} />
      <Route path="/review" element={<ProtectedRoute>
            <ReviewPage />
          </ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>} />

      <Route path="/settings" element={<ProtectedRoute>
            <SettingsPage />
          </ProtectedRoute>} />


      <Route element={<AdminDesktopOnly />}>
      <Route path="/admin/login" element={_resolveValue6()} />
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin/dashboard" element={<AdminRoute>
            <AdminDashboardPage />
          </AdminRoute>} />
      <Route path="/admin/api-logs" element={<AdminRoute><AdminApiLogsPage /></AdminRoute>} />
      <Route path="/admin/users" element={<AdminRoute>
            <AdminUsersPage />
          </AdminRoute>} />
      <Route path="/admin/permissions" element={<AdminRoute>
            <AdminPermissionsPage />
          </AdminRoute>} />
      <Route path="/admin/exams" element={<AdminRoute>
            <AdminExamsPage />
          </AdminRoute>} />
      <Route path="/admin/exams/generate" element={<AdminRoute>
            <AdminExamGeneratePage />
          </AdminRoute>} />
      <Route path="/admin/settings" element={<AdminRoute>
            <AdminSettingsPage />
          </AdminRoute>} />


      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>;
};
