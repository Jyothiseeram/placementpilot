import { QueryClientProvider } from "@tanstack/react-query";
import { configure, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../hooks/useAuth.js";
import * as dashboardService from "../services/dashboardService.js";
import * as profileService from "../services/profileService.js";
import * as codingService from "../services/codingService.js";
import * as aptitudeService from "../services/aptitudeService.js";
import * as interviewService from "../services/interviewService.js";
import * as companyService from "../services/companyApplicationsService.js";
import { queryClient } from "../lib/queryClient.js";
import AppProviders from "./providers.jsx";
import { AppRouteDefinitions } from "./router.jsx";

vi.mock("../services/dashboardService.js", async () => {
  const actual = await vi.importActual("../services/dashboardService.js");
  return {
    ...actual,
    fetchStudentDashboard: vi.fn().mockResolvedValue({
      student: {
        id: "s1",
        fullName: "Student One",
        email: "student@example.edu",
        collegeName: null,
        graduationYear: null,
        branch: null,
        avatarUrl: null,
        targetRole: null,
      },
      learningProgress: {
        overallPercentage: 0,
        completedCount: 0,
        inProgressCount: 0,
        pendingCount: 0,
        totalCount: 0,
        roadmaps: [],
      },
      codingStats: {
        availableQuestions: 0,
        totalSolved: 0,
        easySolved: 0,
        mediumSolved: 0,
        hardSolved: 0,
        totalSubmissions: 0,
        recentAttempt: null,
      },
      interviewProgress: {
        completedSessions: 0,
        pendingActivities: 0,
        totalActivities: 0,
        completionPercentage: 0,
        assessmentCount: 0,
        averageAssessmentScore: null,
        recentInterviewAttempt: null,
      },
      activities: {
        completed: [],
        inProgress: [],
        pending: [],
        counts: { completed: 0, inProgress: 0, pending: 0 },
      },
      recommendations: [],
      recentActivity: [],
      hasAnyLearningActivity: false,
    }),
  };
});

function renderRoute(initialEntry) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRouteDefinitions />
      </MemoryRouter>
    </AppProviders>
  );
}

function renderWithMockAuth(initialEntry, authOverrides = {}) {
  const value = {
    session: null,
    user: null,
    profile: null,
    isAuthenticated: false,
    isEmailVerified: false,
    isRecoverySession: false,
    isLoading: false,
    isProfileLoading: false,
    authEvent: null,
    authError: null,
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
    ...authOverrides,
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={value}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <AppRouteDefinitions />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

describe("AppRouter", () => {
  beforeAll(() => {
    configure({ asyncUtilTimeout: 7000 });
  });

  it("renders existing public pages on / and /features", async () => {
    const first = renderRoute("/");
    expect(
      await screen.findByRole("heading", { name: /prepare smarter/i })
    ).toBeInTheDocument();
    first.unmount();

    const second = renderRoute("/features");
    expect(
      await screen.findByRole("heading", { name: "Features" })
    ).toBeInTheDocument();
    second.unmount();

    const third = renderRoute("/roadmaps");
    expect(
      await screen.findByRole("heading", { name: "Learning Roadmaps" })
    ).toBeInTheDocument();
    third.unmount();

    const fourth = renderRoute("/practice");
    expect(
      await screen.findByRole("heading", {
        name: /build your placement skills in one place/i,
      })
    ).toBeInTheDocument();
    fourth.unmount();

    const fifth = renderRoute("/about");
    expect(
      await screen.findByRole("heading", { name: "About PlacementPilot" })
    ).toBeInTheDocument();
    fifth.unmount();

    const termsRoute = renderRoute("/terms");
    expect(
      await screen.findByRole("heading", { name: "Terms of Service" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /1\. operator & acceptance of terms/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/this feature is currently in development/i)
    ).not.toBeInTheDocument();
    termsRoute.unmount();

    const privacyRoute = renderRoute("/privacy");
    expect(
      await screen.findByRole("heading", { name: "Privacy Policy" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /1\. who operates placementpilot/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/this feature is currently in development/i)
    ).not.toBeInTheDocument();
    privacyRoute.unmount();

    const sixth = renderRoute("/forgot-password");
    expect(
      await screen.findByRole("heading", { name: "Reset Your Password" })
    ).toBeInTheDocument();
    sixth.unmount();

    const seventh = renderRoute("/reset-password");
    expect(
      await screen.findByRole("heading", {
        name: /reset link expired or invalid/i,
      })
    ).toBeInTheDocument();
    seventh.unmount();

    const eighth = renderRoute("/check-email");
    expect(
      await screen.findByRole("heading", { name: "Email Verification Status" })
    ).toBeInTheDocument();
    eighth.unmount();

    renderRoute("/auth/callback");
    expect(
      await screen.findByRole("heading", { name: "Email Verification" })
    ).toBeInTheDocument();
  }, 15000);

  it("redirects unauthenticated users from protected and admin routes to /login", async () => {
    const first = renderWithMockAuth("/app/dashboard", {
      isAuthenticated: false,
      isLoading: false,
      sessionExpired: true,
    });
    expect(
      await screen.findByRole("heading", { name: "Welcome Back" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/your session has expired/i)
    ).toBeInTheDocument();
    first.unmount();

    const inactive = renderWithMockAuth("/app/dashboard", {
      isAuthenticated: true,
      isLoading: false,
      user: { id: "s2", email: "inactive@example.edu" },
      profile: { id: "s2", full_name: "Inactive", role: "student", is_active: false },
    });
    expect(
      await screen.findByRole("heading", { name: "Welcome Back" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/your account is inactive/i)
    ).toBeInTheDocument();
    inactive.unmount();

    const recoveryBlocked = renderWithMockAuth("/app/dashboard", {
      isAuthenticated: true,
      isRecoverySession: true,
      isLoading: false,
      user: { id: "s3", email: "recovery@example.edu" },
      profile: { id: "s3", full_name: "Recovery User", role: "student", is_active: true },
    });
    expect(
      await screen.findByRole("heading", { name: "Set New Password" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /welcome back, recovery user/i })
    ).not.toBeInTheDocument();
    recoveryBlocked.unmount();

    renderWithMockAuth("/admin", {
      isAuthenticated: false,
      isLoading: false,
    });
    expect(
      await screen.findByRole("heading", { name: "Welcome Back" })
    ).toBeInTheDocument();
  });

  it("enforces authenticated student access and redirects non-admins away from /admin", async () => {
    const studentDash = renderWithMockAuth("/app/dashboard", {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: { id: "s1", full_name: "Student One", role: "student", is_active: true },
    });
    expect(
      await screen.findByRole("heading", { name: /welcome back, student one/i })
    ).toBeInTheDocument();
    expect(dashboardService.fetchStudentDashboard).toHaveBeenCalledWith("s1");
    expect(
      screen.getAllByRole("button", { name: /sign out/i }).length
    ).toBeGreaterThan(0);
    studentDash.unmount();

    const studentOnAdmin = renderWithMockAuth("/admin", {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: { id: "s1", full_name: "Student One", role: "student", is_active: true },
    });
    expect(
      await screen.findByRole("heading", { name: /welcome back, student one/i })
    ).toBeInTheDocument();
    studentOnAdmin.unmount();
  });

  it("enforces public-only route redirect and admin role console access", async () => {
    const studentOnLogin = renderWithMockAuth(
      { pathname: "/login", state: { from: "/app/practice" } },
      {
        isAuthenticated: true,
        user: { id: "s1", email: "student@example.edu" },
        profile: { id: "s1", full_name: "Student One", role: "student", is_active: true },
      }
    );
    expect(
      await screen.findByRole("heading", { name: "Practice Hub" })
    ).toBeInTheDocument();
    studentOnLogin.unmount();

    renderWithMockAuth("/admin", {
      isAuthenticated: true,
      user: { id: "a1", email: "admin@example.edu" },
      profile: { id: "a1", full_name: "Admin User", role: "admin", is_active: true },
    });
    expect(
      await screen.findByRole("heading", { name: "Admin Dashboard" })
    ).toBeInTheDocument();
  });

  it("wires /app/profile, /app/onboarding, and /app/settings behind ProtectedRoute", async () => {
    vi.spyOn(profileService, "fetchStudentProfileBundle").mockResolvedValue({
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
      preferences: null,
    });

    const unauthProfile = renderWithMockAuth("/app/profile", {
      isAuthenticated: false,
      isLoading: false,
    });
    expect(
      await screen.findByRole("heading", { name: "Welcome Back" })
    ).toBeInTheDocument();
    unauthProfile.unmount();

    const authProfile = renderWithMockAuth("/app/profile", {
      isAuthenticated: true,
      isEmailVerified: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
    });
    expect(
      await screen.findByRole("heading", { name: "Student One" })
    ).toBeInTheDocument();
    authProfile.unmount();

    const authOnboarding = renderWithMockAuth("/app/onboarding", {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
    });
    expect(
      await screen.findByRole("heading", {
        name: /tailor your placementpilot plan/i,
      })
    ).toBeInTheDocument();
    authOnboarding.unmount();

    renderWithMockAuth("/app/settings", {
      isAuthenticated: true,
      isEmailVerified: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
    });
    expect(
      await screen.findByRole(
        "heading",
        { name: "Account Security" },
        { timeout: 4000 }
      )
    ).toBeInTheDocument();
  }, 10000);

  it("redirects legacy /app/roadmaps and /app/interview routes and renders Aptitude topic pages", async () => {
    vi.spyOn(companyService, "fetchCompanyApplicationsList").mockResolvedValue({
      overview: {
        totalApplications: 0,
        preparingCount: 0,
        upcomingRoundsCount: 0,
        completedRoadmapsCount: 0,
        averagePreparationCoverage: 0,
      },
      applications: [],
    });
    vi.spyOn(aptitudeService, "fetchAptitudeTopicWorkspace").mockResolvedValue({
      topic: {
        id: "ri-apt-1",
        slug: "number-system",
        title: "Number System",
        category: "Quantitative Aptitude",
        description: "Divisibility and remainders.",
        learningObjectives: ["Remainder theorem"],
        learningContent: "Study modular arithmetic.",
        estimatedMinutes: 30,
        difficulty: "easy",
        progressStatus: "not_started",
        isCompleted: false,
        isBookmarked: false,
      },
      questions: [],
      progressStats: {
        totalQuestions: 0,
        attemptedQuestions: 0,
        solvedQuestions: 0,
        completionPercentage: 0,
      },
      previousTopic: null,
      nextTopic: { slug: "simplification", title: "Simplification" },
      totalTopics: 22,
      completedTopics: 0,
      currentIndex: 1,
    });

    const unauthRoadmaps = renderWithMockAuth("/app/roadmaps", {
      isAuthenticated: false,
      isLoading: false,
    });
    expect(
      await screen.findByRole("heading", { name: "Welcome Back" })
    ).toBeInTheDocument();
    unauthRoadmaps.unmount();

    const authLegacyRoadmaps = renderWithMockAuth("/app/roadmaps", {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
    });
    expect(
      await screen.findByRole("heading", { name: "Company Applications" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /my roadmaps/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /interview preparation/i })
    ).not.toBeInTheDocument();
    authLegacyRoadmaps.unmount();

    renderWithMockAuth("/app/practice/aptitude/topics/number-system", {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
    });
    expect(
      await screen.findByRole("heading", { name: "Number System" })
    ).toBeInTheDocument();
  }, 15000);

  it("wires /app/practice/coding and /app/practice/coding/:slug behind ProtectedRoute", async () => {
    vi.spyOn(codingService, "fetchCodingDashboardData").mockResolvedValue({
      stats: {
        publishedCount: 0,
        solvedCount: 0,
        attemptedCount: 0,
        easySolved: 0,
        mediumSolved: 0,
        hardSolved: 0,
        totalSubmissions: 0,
      },
      availableTopics: [],
      problems: [],
    });
    vi.spyOn(codingService, "fetchCodingProblemBySlug").mockResolvedValue({
      problem: {
        id: "q-1",
        slug: "two-sum",
        title: "Two Sum",
        prompt: "Solve two sum.",
        difficulty: "easy",
        difficultyLabel: "Easy",
        topicTags: [],
        constraints: [],
        examples: [],
        starterCode: { python: "# py\n", javascript: "// js\n", cpp: "", java: "" },
      },
      isSolved: false,
      submissionHistory: [],
      latestDraft: null,
      executionProvider: {
        isConfigured: false,
        message: codingService.EXECUTION_UNAVAILABLE_MESSAGE,
      },
    });

    const unauthCoding = renderWithMockAuth("/app/practice/coding", {
      isAuthenticated: false,
      isLoading: false,
    });
    expect(
      await screen.findByRole("heading", { name: "Welcome Back" })
    ).toBeInTheDocument();
    unauthCoding.unmount();

    const authCoding = renderWithMockAuth("/app/practice/coding", {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
    });
    expect(
      await screen.findByRole("heading", { name: "Coding Practice" })
    ).toBeInTheDocument();
    authCoding.unmount();

    renderWithMockAuth("/app/practice/coding/two-sum", {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
    });
    expect(
      await screen.findByRole("heading", { name: "Two Sum" })
    ).toBeInTheDocument();
  });

  it("wires /app/practice/aptitude and /app/practice/aptitude/:slug behind ProtectedRoute", async () => {
    vi.spyOn(aptitudeService, "fetchAptitudeDashboardData").mockResolvedValue({
      stats: {
        availableQuestions: 0,
        questionsAttempted: 0,
        totalAttempts: 0,
        correctAnswers: 0,
        accuracyPercentage: 0,
        easyCompleted: 0,
        mediumCompleted: 0,
        hardCompleted: 0,
      },
      availableCategories: [],
      nextQuestionSlug: null,
      questions: [],
    });
    vi.spyOn(aptitudeService, "fetchAptitudeQuestionWorkspace").mockResolvedValue({
      question: {
        id: "q-1",
        slug: "percent-25",
        title: "Percentage Calculation",
        prompt: "What is 25% of 200?",
        category: "Quantitative Aptitude",
        difficulty: "easy",
        difficultyLabel: "Easy",
        choices: [{ id: "a", text: "25" }, { id: "b", text: "50" }],
      },
      isBookmarked: false,
      submissionHistory: [],
      latestAttempt: null,
      verifiedFeedback: null,
      previousSlug: null,
      nextSlug: null,
    });

    const unauthApt = renderWithMockAuth("/app/practice/aptitude", {
      isAuthenticated: false,
      isLoading: false,
    });
    expect(
      await screen.findByRole("heading", { name: "Welcome Back" })
    ).toBeInTheDocument();
    unauthApt.unmount();

    const authApt = renderWithMockAuth("/app/practice/aptitude", {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
    });
    expect(
      await screen.findByRole("heading", { name: "Aptitude Preparation" })
    ).toBeInTheDocument();
    authApt.unmount();

    renderWithMockAuth("/app/practice/aptitude/percent-25", {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
    });
    expect(
      await screen.findByRole("heading", { name: "Percentage Calculation" })
    ).toBeInTheDocument();
  });

  it("wires /app/interview/technical and /app/interview/technical/:slug behind ProtectedRoute", async () => {
    vi.spyOn(interviewService, "fetchTechnicalInterviewData").mockResolvedValue({
      stats: {
        availableQuestions: 0,
        attemptedQuestions: 0,
        reviewedQuestions: 0,
        bookmarkedQuestions: 0,
        completionPercentage: 0,
      },
      categoryGroups: [],
      availableTopics: [],
      nextQuestionSlug: null,
      questions: [],
    });
    vi.spyOn(interviewService, "fetchInterviewQuestionWorkspace").mockResolvedValue({
      question: {
        id: "q-int-1",
        slug: "os-deadlock",
        title: "Deadlock Conditions",
        prompt: "Explain deadlock.",
        domain: "technical",
        difficulty: "medium",
        difficultyLabel: "Medium",
        topic: "Operating Systems",
        categoryGroup: "Programming and Computer Science",
        questionType: "Conceptual",
        estimatedMinutes: 10,
        concepts: [],
      },
      practiceStatus: "not_started",
      isBookmarked: false,
      latestAttempt: null,
      responseHistory: [],
      relatedQuestions: [],
      previousSlug: null,
      nextSlug: null,
    });

    vi.spyOn(interviewService, "fetchTechnicalTopicWorkspace").mockResolvedValue({
      topic: {
        id: "ri-tech-1",
        slug: "classes-and-objects",
        title: "Classes and Objects",
        category: "Object-Oriented Programming",
        description: "Core OOP building blocks.",
        learningObjectives: ["Class anatomy"],
        learningContent: "Define classes and instantiate objects cleanly.",
        estimatedMinutes: 25,
        difficulty: "easy",
        progressStatus: "not_started",
        isCompleted: false,
        isBookmarked: false,
      },
      questions: [],
      relatedCodingProblems: [],
      progressStats: {
        totalQuestions: 0,
        reviewedQuestions: 0,
        attemptedQuestions: 0,
        completionPercentage: 0,
      },
      previousTopic: null,
      nextTopic: { slug: "inheritance", title: "Inheritance" },
      totalTopics: 35,
      completedTopics: 0,
      currentIndex: 6,
    });

    const unauthTech = renderWithMockAuth("/app/interview/technical", {
      isAuthenticated: false,
      isLoading: false,
    });
    expect(
      await screen.findByRole("heading", { name: "Welcome Back" })
    ).toBeInTheDocument();
    unauthTech.unmount();

    const authTech = renderWithMockAuth("/app/interview/technical", {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
    });
    expect(
      await screen.findByRole("heading", {
        name: "Technical Preparation",
      })
    ).toBeInTheDocument();
    authTech.unmount();

    const authTechTopic = renderWithMockAuth(
      "/app/interview/technical/topics/classes-and-objects",
      {
        isAuthenticated: true,
        user: { id: "s1", email: "student@example.edu" },
        profile: {
          id: "s1",
          full_name: "Student One",
          role: "student",
          is_active: true,
        },
      }
    );
    expect(
      await screen.findByRole("heading", { name: "Classes and Objects" })
    ).toBeInTheDocument();
    authTechTopic.unmount();

    renderWithMockAuth("/app/interview/technical/os-deadlock", {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
    });
    expect(
      await screen.findByRole("heading", { name: "Deadlock Conditions" })
    ).toBeInTheDocument();
  }, 15000);

  it("wires /app/companies and /app/companies/:slug behind ProtectedRoute", async () => {
    vi.spyOn(companyService, "fetchCompanyApplicationsList").mockResolvedValue({
      overview: {
        totalApplications: 0,
        preparingCount: 0,
        upcomingRoundsCount: 0,
        completedRoadmapsCount: 0,
        averagePreparationCoverage: 0,
      },
      applications: [],
    });
    vi.spyOn(companyService, "fetchCompanyApplicationDetail").mockResolvedValue({
      application: {
        id: "app-1",
        companyName: "Microsoft",
        jobRole: "SDE",
        applicationStatus: "applied",
        applicationStatusLabel: "Applied",
        applicationStatusVariant: "info",
        analysisStatus: "not_analyzed",
        responsibilities: [],
        requiredQualifications: [],
        preferredQualifications: [],
        analysisAmbiguities: [],
        analysisMetadata: {},
      },
      skills: [],
      rounds: [],
      roundSkills: [],
      assessments: [],
      roadmap: null,
      events: [],
      studentEvidenceSummary: { sourcesAvailability: {} },
      analytics: {
        skillCounts: {
          covered: 0,
          partiallyMastered: 0,
          needsRevision: 0,
          newSkills: 0,
          unknown: 0,
        },
        roadmapCounts: { totalModules: 0, completedModules: 0, totalTopics: 0, completedTopics: 0 },
        metrics: {
          skillCoveragePercentage: 0,
          roadmapCompletionPercentage: 0,
          demonstratedProficiencyScore: null,
        },
        methodology: { coverageFormula: "", proficiencyFormula: "", readinessDisclaimer: "" },
        categoryBreakdown: [],
        roundReadiness: [],
        timeline: [],
      },
    });

    const unauthCompanies = renderWithMockAuth("/app/companies", {
      isAuthenticated: false,
      isLoading: false,
    });
    expect(
      await screen.findByRole("heading", { name: "Welcome Back" })
    ).toBeInTheDocument();
    unauthCompanies.unmount();

    const authCompanies = renderWithMockAuth("/app/companies", {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
    });
    expect(
      await screen.findByRole("heading", { name: "Company Applications" })
    ).toBeInTheDocument();
    authCompanies.unmount();

    renderWithMockAuth("/app/companies/app-1", {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: {
        id: "s1",
        full_name: "Student One",
        role: "student",
        is_active: true,
      },
    });
    expect(
      await screen.findByRole("heading", { name: "Microsoft — SDE" })
    ).toBeInTheDocument();
  }, 15000);

  it("blocks hidden or unfinished beta routes behind auth and Coming Soon states", async () => {
    const mockAuthStudent = {
      isAuthenticated: true,
      user: { id: "s1", email: "student@example.edu" },
      profile: { id: "s1", full_name: "Student One", role: "student", is_active: true },
    };

    const unauthMock = renderWithMockAuth("/app/interviews/mock", {
      isAuthenticated: false,
      isLoading: false,
    });
    expect(
      await screen.findByRole("heading", { name: "Welcome Back" })
    ).toBeInTheDocument();
    unauthMock.unmount();

    const authMock = renderWithMockAuth("/app/interviews/mock", mockAuthStudent);
    expect(
      await screen.findByRole("heading", { name: "Mock Interviews" })
    ).toBeInTheDocument();
    expect(screen.getByText("Coming Soon")).toBeInTheDocument();
    authMock.unmount();

    const authHr = renderWithMockAuth("/app/interview/hr", mockAuthStudent);
    expect(
      await screen.findByRole("heading", {
        name: "HR & Behavioural Preparation",
      })
    ).toBeInTheDocument();
    expect(screen.getByText("Coming Soon")).toBeInTheDocument();
    authHr.unmount();

    const authPlanner = renderWithMockAuth("/app/planner", mockAuthStudent);
    expect(
      await screen.findByRole("heading", { name: "Study Planner" })
    ).toBeInTheDocument();
    expect(screen.getByText("Coming Soon")).toBeInTheDocument();
    authPlanner.unmount();
  });

  it("renders NotFound for invalid routes", async () => {
    renderRoute("/does-not-exist");
    expect(
      await screen.findByRole("heading", { name: "Page Not Found" })
    ).toBeInTheDocument();
  });
});
