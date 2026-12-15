import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ROUTES } from "./routes.js";
import ProtectedRoute from "./guards/ProtectedRoute.jsx";
import AdminRoute from "./guards/AdminRoute.jsx";
import PublicOnlyRoute from "./guards/PublicOnlyRoute.jsx";
import PublicLayout from "../components/layout/PublicLayout.jsx";
import AuthLayout from "../components/layout/AuthLayout.jsx";
import StudentLayout from "../components/layout/StudentLayout.jsx";
import AdminLayout from "../components/layout/AdminLayout.jsx";
import PageLoader from "../components/common/PageLoader.jsx";
import ComingSoon from "../components/common/ComingSoon.jsx";

// Lazy-loaded public pages (existing locations preserved)
const Home = lazy(() => import("../pages/public/Home.jsx"));
const Features = lazy(() => import("../pages/public/Features.jsx"));
const Roadmaps = lazy(() => import("../pages/public/Roadmaps.jsx"));
const RoadmapPreview = lazy(() => import("../pages/public/RoadmapPreview.jsx"));
const About = lazy(() => import("../pages/public/About.jsx"));
const Practice = lazy(() => import("../pages/student/Practice.jsx"));
const NotFound = lazy(() => import("../pages/public/NotFound.jsx"));

// Lazy-loaded auth pages (existing locations preserved)
const Login = lazy(() => import("../pages/auth/Login.jsx"));
const Signup = lazy(() => import("../pages/auth/Signup.jsx"));
const ForgotPassword = lazy(() => import("../pages/auth/ForgotPassword.jsx"));

const STUDENT_COMING_SOON_ROUTES = [
  { path: ROUTES.ONBOARDING, title: "Student Onboarding" },
  { path: ROUTES.DASHBOARD, title: "Student Dashboard" },
  { path: ROUTES.PROFILE, title: "Student Profile" },
  { path: ROUTES.STUDENT_ROADMAPS, title: "Learning Roadmaps" },
  { path: ROUTES.STUDENT_ROADMAP_DETAIL, title: "Roadmap Detail" },
  { path: ROUTES.PRACTICE_HUB, title: "Practice Hub" },
  { path: ROUTES.CODING_LIST, title: "Coding Problems" },
  { path: ROUTES.CODING_PROBLEM, title: "Coding Workspace" },
  { path: ROUTES.APTITUDE_HOME, title: "Aptitude Preparation" },
  { path: ROUTES.MOCK_TEST_LIST, title: "Mock Tests" },
  { path: ROUTES.MOCK_TEST_ATTEMPT, title: "Mock Test Attempt" },
  { path: ROUTES.MOCK_TEST_RESULT, title: "Mock Test Result" },
  { path: ROUTES.INTERVIEW_QUESTIONS, title: "Interview Preparation" },
  { path: ROUTES.INTERVIEW_QUESTION_LIST, title: "Interview Questions" },
  { path: ROUTES.INTERVIEW_QUESTION_DETAIL, title: "Interview Question Detail" },
  { path: ROUTES.MOCK_INTERVIEW_HOME, title: "Mock Interviews" },
  { path: ROUTES.MOCK_INTERVIEW_SESSION, title: "Mock Interview Session" },
  { path: ROUTES.COMPANIES, title: "Company Preparation" },
  { path: ROUTES.COMPANY_DETAIL, title: "Company Detail" },
  { path: ROUTES.RESUME_HOME, title: "Resume Builder" },
  { path: ROUTES.RESUME_EDITOR, title: "Resume Editor" },
  { path: ROUTES.ANALYTICS, title: "Progress Analytics" },
];

const ADMIN_COMING_SOON_ROUTES = [
  { path: ROUTES.ADMIN_USERS, title: "Admin — Users" },
  { path: ROUTES.ADMIN_TOPICS, title: "Admin — Topics" },
  { path: ROUTES.ADMIN_RESOURCES, title: "Admin — Resources" },
  { path: ROUTES.ADMIN_QUESTIONS, title: "Admin — Questions" },
  { path: ROUTES.ADMIN_QUESTION_EDITOR, title: "Admin — Question Editor" },
  { path: ROUTES.ADMIN_ROADMAPS, title: "Admin — Roadmaps" },
  { path: ROUTES.ADMIN_ROADMAP_EDITOR, title: "Admin — Roadmap Editor" },
  { path: ROUTES.ADMIN_COMPANIES, title: "Admin — Companies" },
  { path: ROUTES.ADMIN_MOCK_TESTS, title: "Admin — Mock Tests" },
  { path: ROUTES.ADMIN_INTERVIEWS, title: "Admin — Interview Templates" },
  { path: ROUTES.ADMIN_IMPORT, title: "Admin — Bulk Import" },
];

/**
 * Application route tree using lazy-loaded route groups and Suspense fallbacks.
 */
export function AppRouteDefinitions() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public site */}
        <Route element={<PublicLayout />}>
          <Route path={ROUTES.HOME} element={<Home />} />
          <Route path={ROUTES.FEATURES} element={<Features />} />
          <Route path={ROUTES.ROADMAPS} element={<Roadmaps />} />
          <Route
            path={ROUTES.ROADMAP_PREVIEW}
            element={<RoadmapPreview />}
          />
          <Route path={ROUTES.PRACTICE} element={<Practice />} />
          <Route path={ROUTES.ABOUT} element={<About />} />
          <Route
            path={ROUTES.TERMS}
            element={<ComingSoon title="Terms of Service" />}
          />
          <Route
            path={ROUTES.PRIVACY}
            element={<ComingSoon title="Privacy Policy" />}
          />
        </Route>

        {/* Authentication routes */}
        <Route element={<PublicOnlyRoute />}>
          <Route path={ROUTES.REGISTER} element={<Signup />} />
          <Route path={ROUTES.SIGNUP} element={<Signup />} />
          <Route path={ROUTES.LOGIN} element={<Login />} />
          <Route element={<AuthLayout />}>
            <Route
              path={ROUTES.FORGOT_PASSWORD}
              element={<ForgotPassword />}
            />
            <Route
              path={ROUTES.RESET_PASSWORD}
              element={<ComingSoon title="Reset Password" />}
            />
            <Route
              path={ROUTES.AUTH_CALLBACK}
              element={<ComingSoon title="Auth Callback" />}
            />
            <Route
              path={ROUTES.CHECK_EMAIL}
              element={<ComingSoon title="Check Your Email" />}
            />
          </Route>
        </Route>

        {/* Student workspace */}
        <Route element={<ProtectedRoute />}>
          <Route element={<StudentLayout />}>
            <Route
              path={ROUTES.APP_ROOT}
              element={<Navigate to={ROUTES.DASHBOARD} replace />}
            />
            {STUDENT_COMING_SOON_ROUTES.map((item) => (
              <Route
                key={item.path}
                path={item.path}
                element={
                  <ComingSoon
                    title={item.title}
                    backTo={ROUTES.DASHBOARD}
                    backLabel="Back to Dashboard"
                  />
                }
              />
            ))}
          </Route>
        </Route>

        {/* Admin console */}
        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route
              path={ROUTES.ADMIN_ROOT}
              element={
                <ComingSoon
                  title="Admin Dashboard"
                  backTo={ROUTES.HOME}
                  backLabel="Back to Public Site"
                />
              }
            />
            {ADMIN_COMING_SOON_ROUTES.map((item) => (
              <Route
                key={item.path}
                path={item.path}
                element={
                  <ComingSoon
                    title={item.title}
                    backTo={ROUTES.ADMIN_ROOT}
                    backLabel="Back to Admin Overview"
                  />
                }
              />
            ))}
          </Route>
        </Route>

        {/* Catch-all 404 */}
        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

/**
 * Top-level BrowserRouter wrapping AppRouteDefinitions.
 */
function AppRouter() {
  return (
    <BrowserRouter>
      <AppRouteDefinitions />
    </BrowserRouter>
  );
}

export default AppRouter;
