import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../hooks/useAuth.js";
import * as useDashboardHook from "../../hooks/useDashboard.js";
import * as dashboardService from "../../services/dashboardService.js";
import DashboardLayout from "../../layouts/DashboardLayout.jsx";
import { useUiStore } from "../../stores/uiStore.js";
import StudentDashboard from "./StudentDashboard.jsx";

vi.mock("../../hooks/useDashboard.js", async () => {
  const actual = await vi.importActual("../../hooks/useDashboard.js");
  return {
    ...actual,
    useDashboard: vi.fn(),
  };
});

function renderDashboard(authOverrides = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const authValue = {
    session: { access_token: "tok" },
    user: { id: "u-1", email: "aarav@example.edu" },
    profile: {
      id: "u-1",
      full_name: "Aarav Verma",
      role: "student",
      is_active: true,
    },
    isAuthenticated: true,
    isAdmin: false,
    isEmailVerified: true,
    isRecoverySession: false,
    isLoading: false,
    isProfileLoading: false,
    sessionExpired: false,
    signOut: vi.fn().mockResolvedValue(undefined),
    refreshProfile: vi.fn(),
    updateProfile: vi.fn(),
    clearSessionExpired: vi.fn(),
    ...authOverrides,
  };

  return {
    authValue,
    ...render(
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={authValue}>
          <MemoryRouter initialEntries={["/app/dashboard"]}>
            <DashboardLayout>
              <StudentDashboard />
            </DashboardLayout>
          </MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>
    ),
  };
}

describe("StudentDashboard & DashboardLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUiStore.setState({ sidebarCollapsed: false, mobileDrawerOpen: false });
  });

  it("renders skeleton loader while fetching dashboard data", () => {
    useDashboardHook.useDashboard.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    });

    renderDashboard();
    expect(
      screen.getByRole("status", { name: /loading student dashboard/i })
    ).toBeInTheDocument();
  });

  it("renders error state with working retry button", () => {
    const refetch = vi.fn();
    useDashboardHook.useDashboard.mockReturnValue({
      data: null,
      isLoading: false,
      error: { message: "Network failure while loading dashboard." },
      refetch,
    });

    renderDashboard();
    expect(screen.getByRole("alert")).toHaveTextContent(
      /network failure while loading dashboard/i
    );
    fireEvent.click(
      screen.getByRole("button", { name: /retry loading dashboard/i })
    );
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("renders honest empty states for a first-time student", () => {
    useDashboardHook.useDashboard.mockReturnValue({
      data: {
        student: {
          id: "u-1",
          fullName: "First Time Student",
          email: "first@example.edu",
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
        recommendations: [
          {
            id: "rec-1",
            title: "Explore Learning Roadmaps",
            description: "Pick a structured placement track.",
            badge: "Roadmaps",
            to: "/app/roadmaps",
          },
        ],
        recentActivity: [],
        hasAnyLearningActivity: false,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderDashboard({
      profile: {
        id: "u-1",
        full_name: "First Time Student",
        role: "student",
        is_active: true,
      },
    });

    expect(
      screen.getByRole("heading", { name: /welcome back, first time student/i })
    ).toBeInTheDocument();
    expect(screen.getByText("Ready to Begin")).toBeInTheDocument();
    expect(
      screen.getByText(/start your placement journey, first time student/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/no recent activity yet/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /explore learning roadmaps/i })
    ).toHaveAttribute("href", "/app/roadmaps");
  });

  it("renders populated student stats, activity filters, sidebar collapse, and profile menu logout", async () => {
    useDashboardHook.useDashboard.mockReturnValue({
      data: {
        student: {
          id: "u-1",
          fullName: "Aarav Verma",
          email: "aarav@example.edu",
          collegeName: "NIT Test",
          graduationYear: 2027,
          branch: "CSE",
          avatarUrl: null,
          targetRole: "SDE",
        },
        learningProgress: {
          overallPercentage: 50,
          completedCount: 1,
          inProgressCount: 0,
          pendingCount: 1,
          totalCount: 2,
          roadmaps: [],
        },
        companyOverview: {
          totalApplications: 2,
          activeApplications: 1,
          averagePreparationCoverage: 50,
          applications: [
            {
              id: "app-1",
              companyName: "Infosys",
              jobRole: "Software Engineer",
              applicationStatus: "interviewing",
              skillCount: 4,
              coveredSkillCount: 2,
              totalTopicsCount: 4,
              completedTopicsCount: 2,
              preparationProgress: 50,
              to: "/app/companies/app-1",
            },
          ],
        },
        aptitudeRoadmapProgress: {
          totalTopics: 22,
          completedTopics: 4,
          inProgressTopics: 1,
          completionPercentage: 18,
          nextTopic: {
            id: "ri-apt-5",
            title: "Average",
            category: "Quantitative Aptitude",
            to: "/app/practice/aptitude/topics/average",
          },
        },
        technicalRoadmapProgress: {
          totalTopics: 35,
          completedTopics: 7,
          inProgressTopics: 2,
          completionPercentage: 20,
          reviewedQuestions: 3,
          availableQuestions: 18,
          nextTopic: {
            id: "ri-tech-8",
            title: "Polymorphism",
            category: "Object-Oriented Programming",
            to: "/app/interview/technical/topics/polymorphism",
          },
        },
        recentTopics: [
          {
            id: "rt-1",
            roadmapItemId: "ri-1",
            title: "Percentages",
            category: "Quantitative Aptitude",
            domain: "aptitude",
            status: "completed",
            timestamp: "2026-12-17T10:00:00Z",
            to: "/app/practice/aptitude/topics/percentages",
          },
        ],
        codingStats: {
          availableQuestions: 5,
          totalSolved: 3,
          easySolved: 2,
          mediumSolved: 1,
          hardSolved: 0,
          totalSubmissions: 4,
          recentAttempt: {
            id: "a-1",
            questionTitle: "Two Sum",
            status: "solved",
            timestamp: "2026-12-16T10:00:00Z",
          },
        },
        aptitudeStats: {
          availableQuestions: 4,
          attemptedQuestions: 2,
          solvedQuestions: 1,
          easySolved: 1,
          mediumSolved: 0,
          hardSolved: 0,
          totalAttempts: 3,
          correctAnswers: 1,
          accuracyPercentage: 33,
          recentAttempt: {
            id: "a-apt-1",
            questionTitle: "Percentage Increase",
            slug: "percent-increase",
            status: "solved",
            isCorrect: true,
            score: 100,
            timestamp: "2026-12-17T10:00:00Z",
          },
        },
        interviewProgress: {
          completedSessions: 2,
          pendingActivities: 1,
          totalActivities: 3,
          completionPercentage: 67,
          assessmentCount: 2,
          averageAssessmentScore: 85,
          recentInterviewAttempt: null,
        },
        activities: {
          completed: [
            {
              id: "item-1",
              title: "Arrays & Hashing",
              category: "DSA Mastery",
              domain: "coding",
              status: "completed",
              to: "/app/roadmaps/dsa-sde",
            },
          ],
          inProgress: [],
          pending: [
            {
              id: "item-2",
              title: "Trees & Graphs",
              category: "DSA Mastery",
              domain: "coding",
              status: "not_started",
              to: "/app/roadmaps/dsa-sde",
            },
          ],
          counts: { completed: 1, inProgress: 0, pending: 1 },
        },
        recommendations: [
          {
            id: "rec-1",
            title: "Trees & Graphs",
            description: "Next topic in DSA Mastery.",
            badge: "Coding & DSA",
            to: "/app/roadmaps/dsa-sde",
          },
        ],
        recentActivity: [
          {
            id: "act-1",
            title: "Two Sum",
            context: "Coding & DSA",
            status: "solved",
            timestamp: "2026-12-16T10:00:00Z",
            to: "/app/practice/coding",
          },
        ],
        hasAnyLearningActivity: true,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    const { authValue } = renderDashboard();

    expect(
      screen.getByRole("heading", { name: /welcome back, aarav verma/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/nit test · cse · class of 2027/i)).toBeInTheDocument();
    expect(screen.getByText("In Progress · 50% Ready")).toBeInTheDocument();
    expect(screen.getByText("Total Company Applications")).toBeInTheDocument();
    expect(screen.getByText("Active Applications")).toBeInTheDocument();
    expect(screen.getByText("Infosys — Software Engineer")).toBeInTheDocument();
    expect(screen.getByText("85%")).toBeInTheDocument();
    expect(screen.getAllByText("Two Sum").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("link", { name: "Percentage Increase" })
    ).toHaveAttribute("href", "/app/practice/aptitude/percent-increase");
    expect(screen.getByRole("link", { name: "Percentages" })).toHaveAttribute(
      "href",
      "/app/practice/aptitude/topics/percentages"
    );
    expect(screen.getByText("33%")).toBeInTheDocument();

    // Verify refactored sidebar contains the exact 7 modules and excludes My Roadmaps & Interview Prep
    expect(screen.queryByRole("link", { name: /my roadmaps/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /interview preparation/i })).not.toBeInTheDocument();

    // Filter activities to Completed only
    fireEvent.click(screen.getByRole("button", { name: "Completed (1)" }));
    expect(screen.getByText("Arrays & Hashing")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Trees & Graphs" })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /trees & graphs.*next topic in dsa mastery/i })
    ).toBeInTheDocument(); // still in Recommendations

    // Collapse desktop sidebar
    const collapseBtn = screen.getByRole("button", { name: "Collapse sidebar" });
    fireEvent.click(collapseBtn);
    expect(
      screen.getByRole("button", { name: "Expand sidebar" })
    ).toBeInTheDocument();

    // Open ProfileMenu and verify items + Logout
    fireEvent.click(screen.getByRole("button", { name: "Open profile menu" }));
    expect(screen.getByRole("menuitem", { name: "My Profile" })).toHaveAttribute(
      "href",
      "/app/profile"
    );
    expect(
      screen.getByRole("menuitem", { name: "Account Settings" })
    ).toHaveAttribute("href", "/app/settings");

    fireEvent.click(screen.getByRole("menuitem", { name: "Logout" }));
    await waitFor(() => {
      expect(authValue.signOut).toHaveBeenCalledTimes(1);
    });
  });

  it("handles real useDashboard network failure and recovers after clicking Retry", async () => {
    const actualHook = await vi.importActual("../../hooks/useDashboard.js");
    useDashboardHook.useDashboard.mockImplementation(actualHook.useDashboard);

    const fetchSpy = vi
      .spyOn(dashboardService, "fetchStudentDashboard")
      .mockRejectedValueOnce(new Error("Network connection interrupted"))
      .mockResolvedValueOnce({
        student: {
          id: "u-1",
          fullName: "Aarav Verma",
          email: "aarav@example.edu",
          collegeName: "NIT Test",
          graduationYear: 2027,
          branch: "CSE",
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
      });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /network connection interrupted/i
      );
    });

    fireEvent.click(
      screen.getByRole("button", { name: /retry loading dashboard/i })
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /welcome back, aarav verma/i })
      ).toBeInTheDocument();
    });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    fetchSpy.mockRestore();
  });

  it("renders quick actions including View Profile, upcoming rounds, and Continue Preparation CTA on company cards", () => {
    useDashboardHook.useDashboard.mockReturnValue({
      data: {
        student: {
          id: "u-1",
          fullName: "Aarav Verma",
          email: "aarav@example.edu",
          collegeName: "NIT Test",
          graduationYear: 2027,
          branch: "CSE",
          avatarUrl: null,
          targetRole: "SDE",
        },
        learningProgress: {
          overallPercentage: 40,
          completedCount: 2,
          inProgressCount: 1,
          pendingCount: 2,
          totalCount: 5,
          roadmaps: [],
        },
        companyOverview: {
          totalApplications: 1,
          activeApplications: 1,
          completedRoadmaps: 0,
          averagePreparationCoverage: 50,
          applications: [
            {
              id: "app-1",
              companyName: "Google",
              jobRole: "Software Engineer",
              applicationStatus: "interviewing",
              skillCount: 5,
              coveredSkillCount: 3,
              skillGapCount: 2,
              totalTopicsCount: 4,
              completedTopicsCount: 2,
              upcomingRound: {
                name: "Technical Interview 1",
                scheduledAt: "2026-12-30T10:00:00Z",
              },
              preparationProgress: 50,
              to: "/app/companies/app-1",
            },
          ],
        },
        aptitudeStats: {
          availableQuestions: 20,
          attemptedQuestions: 6,
          solvedQuestions: 5,
          accuracyPercentage: 83,
        },
        technicalRoadmapProgress: {
          totalTopics: 35,
          completedTopics: 7,
          completionPercentage: 20,
        },
        codingStats: {
          availableQuestions: 106,
          totalSolved: 12,
          easySolved: 8,
          mediumSolved: 4,
          hardSolved: 0,
          totalSubmissions: 15,
          recentAttempt: null,
        },
        interviewProgress: {
          completedSessions: 7,
          pendingActivities: 28,
          totalActivities: 35,
          completionPercentage: 20,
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
        hasAnyLearningActivity: true,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderDashboard();

    expect(
      screen.getByRole("link", { name: /add company application/i })
    ).toHaveAttribute("href", "/app/companies");
    expect(
      screen.getByRole("link", { name: /view profile/i })
    ).toHaveAttribute("href", "/app/profile");
    expect(screen.getByText(/technical interview 1/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /continue preparation/i })
    ).toHaveAttribute("href", "/app/companies/app-1");
  });

  it("validates avatar URLs and falls back to initials on image error in ProfileMenu and WelcomeSection", () => {
    useDashboardHook.useDashboard.mockReturnValue({
      data: {
        student: {
          id: "u-1",
          fullName: "Aarav Verma",
          email: "aarav@example.edu",
          avatarUrl: "https://example.edu/welcome-broken.png",
        },
        learningProgress: { overallPercentage: 0, roadmaps: [] },
        codingStats: {
          availableQuestions: 0,
          totalSolved: 0,
          easySolved: 0,
          mediumSolved: 0,
          hardSolved: 0,
          totalSubmissions: 0,
          recentAttempt: null,
        },
        aptitudeStats: {
          availableQuestions: 0,
          attemptedQuestions: 0,
          solvedQuestions: 0,
          easySolved: 0,
          mediumSolved: 0,
          hardSolved: 0,
          totalAttempts: 0,
          correctAnswers: 0,
          accuracyPercentage: 0,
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
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderDashboard({
      profile: {
        id: "u-1",
        full_name: "Aarav Verma",
        avatar_url: "javascript:alert(1)",
        role: "student",
        is_active: true,
      },
    });

    // ProfileMenu rejected unsafe javascript: URL (only WelcomeSection's valid https URL renders an <img>)
    const images = screen.getAllByAltText("Aarav Verma");
    expect(images).toHaveLength(1);
    expect(images[0]).toHaveAttribute(
      "src",
      "https://example.edu/welcome-broken.png"
    );

    // Image error in WelcomeSection falls back to initials
    fireEvent.error(images[0]);
    expect(screen.queryByAltText("Aarav Verma")).not.toBeInTheDocument();
    expect(screen.getAllByText("AV").length).toBeGreaterThanOrEqual(2);
  });
});
