import { createBrowserRouter } from "react-router";
import Root from "./Root";
import LandingPage from "./pages/LandingPage";

import ForgotPassword from "./pages/auth/ForgotPassword";
import VerifyOtp from "./pages/auth/VerifyOtp";
import ResetPassword from "./pages/auth/ResetPassword";

import Login from "./pages/Login";
import Register from "./pages/Register";

import AssessmentAudit from "./components/learning/AssessmentAudit";
import ExploreCoursesPage from "./components/landinghome/ExploreCoursesPage";
import ExploreVideosPage from "./components/landinghome/ExploreVideosPage";
import CourseSummary from "./components/landinghome/CourseSummary";
import VideoInsightPage from "./components/landinghome/VideoInsightPage";

import StudentDashboard from "./pages/student/StudentDashboard";
import StudentHome from "./pages/student/StudentHome";
import Assessment from "./pages/student/Assessment";
import StudentCourseDetail from "./pages/student/StudentCourseDetail";
import StudentLearningPage from "./pages/student/StudentLearningPage";
import MyCourses from "./pages/student/MyCourses";
import StudentCertification from "./pages/student/StudentCertification";
import StudentCourseSummary from "./pages/student/StudentCourseSummary";
import ProfileSetting from "./pages/student/ProfileSetting";
import MyCertificates from "./pages/student/MyCertificates";
import StudentPayment from "./pages/student/StudentPayment";
import StudentMembershipPayment from "./pages/student/StudentMembershipPayment";

import MentorDashboard from "./pages/mentor/MentorDashboard";
import CourseManagement from "./pages/mentor/CourseManagement";
import MentorPublicVideoManagement from "./pages/mentor/MentorPublicVideoManagement";
import CourseDetail from "./pages/mentor/CourseDetail";
import GradingDesk from "./pages/mentor/GradingDesk";
import MentorProfile from "./pages/mentor/Profile";
import MentorLearningPage from "./pages/mentor/MentorLearningPage";
import RevenueTracking from "./pages/mentor/RevenueTracking";

import AdminDashboard from "./pages/admin/AdminDashboard";
import UserManagement from "./pages/admin/UserManagement";
import PlatformOverview from "./pages/admin/PlatformOverview";
import ContentApproval from "./pages/admin/ContentApproval";
import AdminCourseManagement from "./pages/admin/AdminCourseManagement";
import AdminPublicVideoManagement from "./pages/admin/AdminPublicVideoManagement";
import FinancialOversight from "./pages/admin/FinancialOversight";
import MembershipPlans from "./pages/admin/MembershipPlans";
import CategoriesManagement from "./pages/admin/CategoriesManagement";
import AISystemLogs from "./pages/admin/AISystemLogs";
import Profile from "./pages/admin/Profile";
import NotFound from "./pages/NotFound";
import { ProtectedRoute } from "./components/ProtectedRoute";
import AdminCourseDetail from "./pages/admin/AdminCourseDetail";
import FaqManagement from "./pages/admin/FaqManagement";
// PERBAIKAN: Pastikan L kapital jika nama filenya LearningPage.tsx
import LearningPage from "./pages/admin/LearningPage";

import {
  BrowserRouter as Router,
  Routes,
  Route,
} from "react-router";
import ScrollToTop from "./components/ui/ScrollToTop";

// Wrapper components for each role
function StudentProtectedRoute() {
  return <ProtectedRoute allowedRoles={["student"]} />;
}

function MentorProtectedRoute() {
  return <ProtectedRoute allowedRoles={["mentor"]} />;
}

function AdminProtectedRoute() {
  return <ProtectedRoute allowedRoles={["admin"]} />;
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      { index: true, Component: LandingPage },
      { path: "login", Component: Login },
      { path: "register", Component: Register },
      { path: "forgot-password", Component: ForgotPassword },
      { path: "verify-otp", Component: VerifyOtp },
      { path: "reset-password", Component: ResetPassword },
      {
        path: "explore-courses",
        Component: ExploreCoursesPage,
      },
      {
        path: "explore-videos",
        Component: ExploreVideosPage,
      },
      {
        path: "video-insight/:id",
        Component: VideoInsightPage,
      },
      {
        path: "course-summary/:courseId",
        Component: CourseSummary,
      },
      {
        path: "student",
        Component: StudentProtectedRoute,
        children: [
          {
            path: "",
            Component: StudentDashboard,
            children: [
              { index: "true", Component: StudentHome },
              { path: "home", Component: StudentHome },
              { path: "mycourse", Component: MyCourses },
              {
                path: "my-certificates",
                Component: MyCertificates,
              },
              {
                path: "course/:courseId",
                Component: StudentCourseDetail,
              },
              {
                path: "course/:courseId/learn/:type/:contentId",
                Component: StudentLearningPage,
              },
              {
                path: "assessment/:courseId",
                Component: Assessment,
              },
              {
                path: "course/:courseId/certification",
                Component: StudentCertification,
              },
              {
                path: "course-summary/:courseId",
                Component: StudentCourseSummary,
              },
              {
                path: "profile-settings",
                Component: ProfileSetting,
              },
              {
                path: "payment/:courseId",
                Component: StudentPayment,
              },
              {
                path: "payment-membership/:planId",
                Component: StudentMembershipPayment,
              },
            ],
          },
        ],
      },
      {
        path: "mentor",
        Component: MentorProtectedRoute,
        children: [
          {
            path: "",
            Component: MentorDashboard,
            children: [
              { index: true, Component: CourseManagement },
              {
                path: "courses/:courseId",
                Component: CourseDetail,
              },
              { path: "profile", Component: MentorProfile },
              {
                path: "public-videos",
                Component: MentorPublicVideoManagement,
              },
              {
                path: "courses/:courseId/learn/:type/:contentId",
                Component: MentorLearningPage,
              },
              {
                path: "assessment/:assessmentId/multiple-submissions",
                Component: AssessmentAudit,
              },
            ],
          },
        ],
      },
      {
        path: "admin",
        Component: AdminProtectedRoute,
        children: [
          {
            path: "",
            Component: AdminDashboard,
            children: [
              { index: true, Component: PlatformOverview },
              { path: "users", Component: UserManagement },
              {
                path: "courses",
                Component: AdminCourseManagement,
              },
              {
                path: "courses/:courseId",
                Component: AdminCourseDetail,
              },
              {
                path: "public-videos",
                Component: AdminPublicVideoManagement,
              },
              {
                path: "financial",
                Component: FinancialOversight,
              },
              {
                path: "membership-plans",
                Component: MembershipPlans,
              },
              {
                path: "courses/:courseId/learn/:type/:contentId",
                Component: LearningPage,
              },
              {
                path: "categories-management",
                Component: CategoriesManagement,
              },
              {
                path: "faq",
                Component: FaqManagement,
              },
              { path: "ai-logs", Component: AISystemLogs },
              {
                path: "content-approval",
                Component: ContentApproval,
              },
              { path: "profile", Component: Profile },
              {
                path: "assessment/:assessmentId/multiple-submissions",
                Component: AssessmentAudit,
              },
            ],
          },
        ],
      },
      { path: "*", Component: NotFound },
    ],
  },
]);