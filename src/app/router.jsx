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
const TermsOfService = lazy(
  () => import("../pages/public/TermsOfService.jsx")
);
const PrivacyPolicy = lazy(() => import("../pages/public/PrivacyPolicy.jsx"));
const Practice = lazy(() => import("../pages/student/Practice.jsx"));
const NotFound = lazy(() => import("../pages/public/NotFound.jsx"));

// Lazy-loaded auth pages (existing locations preserved)
const Login = lazy(() => import("../pages/auth/Login.jsx"));
const Signup = lazy(() => import("../pages/auth/Signup.jsx"));
const ForgotPassword = lazy(() => import("../pages/auth/ForgotPassword.jsx"));
const ResetPassword = lazy(() => import("../pages/auth/ResetPassword.jsx"));
const AuthCallback = lazy(() => import("../pages/auth/AuthCallback.jsx"));
const CheckEmail = lazy(() => import("../pages/auth/CheckEmail.jsx"));

// Lazy-loaded student pages
const StudentDashboard = lazy(
  () => import("../pages/dashboard/StudentDashboard.jsx")
);
const StudentProfile = lazy(
  () => import("../pages/student/StudentProfile.jsx")
);
const StudentOnboarding = lazy(
  () => import("../pages/student/StudentOnboarding.jsx")
);
const AccountSettings = lazy(
  () => import("../pages/student/AccountSettings.jsx")
);
const AptitudePractice = lazy(
  () => import("../pages/student/AptitudePractice.jsx")
);
const AptitudeTopicWorkspace = lazy(
  () => import("../pages/student/AptitudeTopicWorkspace.jsx")
);
const AptitudeQuestionWorkspace = lazy(
  () => import("../pages/student/AptitudeQuestionWorkspace.jsx")
);
const TechnicalInterview = lazy(
  () => import("../pages/student/TechnicalInterview.jsx")
);
const TechnicalTopicWorkspace = lazy(
  () => import("../pages/student/TechnicalTopicWorkspace.jsx")
);
const InterviewQuestionWorkspace = lazy(
  () => import("../pages/student/InterviewQuestionWorkspace.jsx")
);
const CompanyApplications = lazy(
  () => import("../pages/student/CompanyApplications.jsx")
);
const CompanyApplicationDetail = lazy(
  () => import("../pages/student/CompanyApplicationDetail.jsx")
);

const CodingPractice = lazy(
  () => import("../pages/student/CodingPractice.jsx")
);
const CodingProblemWorkspace = lazy(
  () => import("../pages/student/CodingProblemWorkspace.jsx")
);

const STUDENT_COMING_SOON_ROUTES = [
  { path: ROUTES.STUDY_PLANNER, title: "Study Planner" },
  { path: ROUTES.RESOURCES, title: "Learning Resources" },
  { path: ROUTES.PRACTICE_HUB, title: "Practice Hub" },
  { path: ROUTES.MOCK_TEST_LIST, title: "Mock Tests" },
  { path: ROUTES.MOCK_TEST_ATTEMPT, title: "Mock Test Attempt" },
  { path: ROUTES.MOCK_TEST_RESULT, title: "Mock Test Result" },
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
          <Route path={ROUTES.TERMS} element={<TermsOfService />} />
          <Route path={ROUTES.PRIVACY} element={<PrivacyPolicy />} />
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
          </Route>
        </Route>

        {/* Recovery and email verification routes stay accessible regardless of session state */}
        <Route element={<AuthLayout />}>
          <Route path={ROUTES.RESET_PASSWORD} element={<ResetPassword />} />
          <Route path={ROUTES.AUTH_CALLBACK} element={<AuthCallback />} />
          <Route path={ROUTES.CHECK_EMAIL} element={<CheckEmail />} />
        </Route>

        {/* Student workspace */}
        <Route element={<ProtectedRoute />}>
          <Route element={<StudentLayout />}>
            <Route
              path={ROUTES.APP_ROOT}
              element={<Navigate to={ROUTES.DASHBOARD} replace />}
            />
            <Route path={ROUTES.DASHBOARD} element={<StudentDashboard />} />
            <Route path={ROUTES.PROFILE} element={<StudentProfile />} />
            <Route path={ROUTES.ONBOARDING} element={<StudentOnboarding />} />
            <Route path={ROUTES.ACCOUNT_SETTINGS} element={<AccountSettings />} />
            <Route
              path={ROUTES.STUDENT_ROADMAPS}
              element={<Navigate to={ROUTES.COMPANIES} replace />}
            />
            <Route
              path={ROUTES.STUDENT_ROADMAP_DETAIL}
              element={<Navigate to={ROUTES.COMPANIES} replace />}
            />
            <Route path={ROUTES.CODING_LIST} element={<CodingPractice />} />
            <Route
              path={ROUTES.CODING_PROBLEM}
              element={<CodingProblemWorkspace />}
            />
            <Route path={ROUTES.APTITUDE_HOME} element={<AptitudePractice />} />
            <Route
              path={ROUTES.APTITUDE_TOPIC}
              element={<AptitudeTopicWorkspace />}
            />
            <Route
              path={ROUTES.APTITUDE_QUESTION}
              element={<AptitudeQuestionWorkspace />}
            />
            <Route
              path={ROUTES.INTERVIEW_TECHNICAL}
              element={<TechnicalInterview />}
            />
            <Route
              path={ROUTES.INTERVIEW_TECHNICAL_TOPIC}
              element={<TechnicalTopicWorkspace />}
            />
            <Route
              path={ROUTES.INTERVIEW_TECHNICAL_QUESTION}
              element={<InterviewQuestionWorkspace />}
            />
            <Route
              path={ROUTES.INTERVIEW_HOME}
              element={<Navigate to={ROUTES.INTERVIEW_TECHNICAL} replace />}
            />
            <Route
              path={ROUTES.INTERVIEW_HR}
              element={
                <ComingSoon
                  title="HR & Behavioural Preparation"
                  description="HR question banks and STAR-framework answer guides are coming soon."
                  backTo={ROUTES.INTERVIEW_TECHNICAL}
                  backLabel="Go to Technical Preparation"
                />
              }
            />
            <Route
              path={ROUTES.INTERVIEW_HR_QUESTION}
              element={
                <ComingSoon
                  title="HR & Behavioural Preparation"
                  description="HR question banks and STAR-framework answer guides are coming soon."
                  backTo={ROUTES.INTERVIEW_TECHNICAL}
                  backLabel="Go to Technical Preparation"
                />
              }
            />
            <Route
              path={ROUTES.INTERVIEW_QUESTIONS}
              element={<Navigate to={ROUTES.INTERVIEW_TECHNICAL} replace />}
            />
            <Route
              path={ROUTES.INTERVIEW_QUESTION_LIST}
              element={<Navigate to={ROUTES.INTERVIEW_TECHNICAL} replace />}
            />
            <Route
              path={ROUTES.INTERVIEW_QUESTION_DETAIL}
              element={<Navigate to={ROUTES.INTERVIEW_TECHNICAL} replace />}
            />
            <Route
              path={ROUTES.MOCK_INTERVIEW_HOME}
              element={
                <ComingSoon
                  title="Mock Interviews"
                  description="Simulated mock interviews and structured feedback are coming soon."
                  backTo={ROUTES.INTERVIEW_TECHNICAL}
                  backLabel="Go to Technical Preparation"
                />
              }
            />
            <Route
              path={ROUTES.MOCK_INTERVIEW_SESSION}
              element={
                <ComingSoon
                  title="Mock Interviews"
                  description="Simulated mock interviews and structured feedback are coming soon."
                  backTo={ROUTES.INTERVIEW_TECHNICAL}
                  backLabel="Go to Technical Preparation"
                />
              }
            />
            <Route path={ROUTES.COMPANIES} element={<CompanyApplications />} />
            <Route
              path={ROUTES.COMPANY_DETAIL}
              element={<CompanyApplicationDetail />}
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
