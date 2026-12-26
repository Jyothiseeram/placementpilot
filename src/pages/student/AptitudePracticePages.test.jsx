import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../hooks/useAuth.js";
import * as aptitudeService from "../../services/aptitudeService.js";
import * as roadmapService from "../../services/roadmapService.js";
import { queryKeys } from "../../shared/constants/queryKeys.js";
import AptitudePractice from "./AptitudePractice.jsx";
import AptitudeQuestionWorkspace from "./AptitudeQuestionWorkspace.jsx";
import AptitudeTopicWorkspace from "./AptitudeTopicWorkspace.jsx";

function renderWithQuery(ui, initialEntries = ["/app/practice/aptitude"]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const authValue = {
    session: { access_token: "tok" },
    user: { id: "u-1", email: "student@example.edu" },
    profile: { id: "u-1", full_name: "Student One", role: "student", is_active: true },
    isAuthenticated: true,
    isAdmin: false,
    isEmailVerified: true,
    isRecoverySession: false,
    isLoading: false,
    isProfileLoading: false,
    sessionExpired: false,
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
  };

  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={authValue}>
          <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>
    ),
  };
}

describe("Phase 11 Aptitude Preparation Pages", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders skeleton loader, error + retry, and honest empty bank on /app/practice/aptitude", async () => {
    const spy = vi
      .spyOn(aptitudeService, "fetchAptitudeDashboardData")
      .mockRejectedValueOnce(new Error("Database unavailable"))
      .mockResolvedValueOnce({
        stats: {
          availableQuestions: 0,
          questionsAttempted: 0,
          questionsSolved: 0,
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

    renderWithQuery(<AptitudePractice />);

    expect(
      screen.getByRole("status", { name: /loading aptitude practice/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /database unavailable/i
      );
    });

    fireEvent.click(
      screen.getByRole("button", { name: /retry loading questions/i })
    );

    expect(
      await screen.findByText("No published aptitude questions available yet")
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("filters questions by category, difficulty, status, bookmarks, and search on /app/practice/aptitude", async () => {
    vi.spyOn(aptitudeService, "fetchAptitudeDashboardData").mockResolvedValue({
      stats: {
        availableQuestions: 2,
        questionsAttempted: 1,
        questionsSolved: 1,
        totalAttempts: 3,
        correctAnswers: 2,
        accuracyPercentage: 67,
        easyCompleted: 1,
        mediumCompleted: 0,
        hardCompleted: 0,
      },
      availableCategories: ["Logical Reasoning", "Quantitative Aptitude"],
      nextQuestionSlug: "logic-series",
      questions: [
        {
          id: "q-1",
          slug: "percent-ratio",
          title: "Percentage and Ratio",
          prompt: "Calculate percentage increase.",
          category: "Quantitative Aptitude",
          difficulty: "easy",
          difficultyLabel: "Easy",
          isBookmarked: false,
          attemptCount: 1,
          hasAttempted: true,
          isCompleted: true,
          attemptStatus: "correct",
          latestScore: 100,
          latestAttemptAt: "2026-12-17T09:00:00Z",
        },
        {
          id: "q-2",
          slug: "logic-series",
          title: "Number Series Puzzle",
          prompt: "Find next term.",
          category: "Logical Reasoning",
          difficulty: "medium",
          difficultyLabel: "Medium",
          isBookmarked: true,
          attemptCount: 0,
          hasAttempted: false,
          isCompleted: false,
          attemptStatus: "unattempted",
          latestScore: null,
          latestAttemptAt: null,
        },
      ],
    });

    renderWithQuery(<AptitudePractice />);

    expect(
      await screen.findByRole("link", { name: "Percentage and Ratio" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Number Series Puzzle" })
    ).toBeInTheDocument();
    expect(screen.getByText("67%")).toBeInTheDocument();
    expect(screen.getByText("Unique Questions Attempted")).toBeInTheDocument();
    expect(screen.getByText("Unique Questions Solved")).toBeInTheDocument();
    expect(screen.getByText("Easy Questions Solved")).toBeInTheDocument();

    // Combine Bookmarked + Category filter
    fireEvent.click(screen.getByRole("button", { name: "Bookmarked" }));
    expect(
      screen.queryByRole("link", { name: "Percentage and Ratio" })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Number Series Puzzle" })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Category"), {
      target: { value: "Quantitative Aptitude" },
    });
    expect(
      await screen.findByText("No questions match your filters")
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getAllByRole("button", { name: "Reset Filters" })[0]
    );
    expect(
      await screen.findByRole("link", { name: "Percentage and Ratio" })
    ).toBeInTheDocument();
  });

  it("hides answer keys before submission, grades via RPC, displays feedback, supports Try Again & bookmarking", async () => {
    vi.spyOn(aptitudeService, "fetchAptitudeQuestionWorkspace")
      .mockResolvedValueOnce(null)
      .mockResolvedValue({
        question: {
          id: "q-1",
          slug: "percent-25",
          title: "Percentage Calculation",
          prompt: "What is 25% of 200?",
          category: "Quantitative Aptitude",
          difficulty: "easy",
          difficultyLabel: "Easy",
          choices: [
            { id: "a", text: "25" },
            { id: "b", text: "50" },
            { id: "c", text: "75" },
          ],
        },
        isBookmarked: false,
        submissionHistory: [],
        latestAttempt: null,
        verifiedFeedback: null,
        previousSlug: null,
        nextSlug: "logic-series",
      });

    const missing = renderWithQuery(
      <Routes>
        <Route
          path="/app/practice/aptitude/:slug"
          element={<AptitudeQuestionWorkspace />}
        />
      </Routes>,
      ["/app/practice/aptitude/unknown-q"]
    );
    expect(
      await screen.findByText("Aptitude question not found")
    ).toBeInTheDocument();
    missing.unmount();

    const submitSpy = vi
      .spyOn(aptitudeService, "submitAptitudeAnswer")
      .mockResolvedValue({
        attemptId: "att-1",
        questionId: "q-1",
        selectedOption: "a",
        isCorrect: false,
        correctOptionId: "b",
        explanation: "0.25 multiplied by 200 equals 50.",
        status: "attempted",
        score: 0,
        timeSpentSeconds: 9,
        submittedAt: "2026-12-17T10:00:00Z",
      });
    const bmSpy = vi
      .spyOn(aptitudeService, "toggleAptitudeQuestionBookmark")
      .mockResolvedValue({ bookmarked: true, bookmark: { id: "bm-1" } });

    const { queryClient } = renderWithQuery(
      <Routes>
        <Route
          path="/app/practice/aptitude/:slug"
          element={<AptitudeQuestionWorkspace />}
        />
      </Routes>,
      ["/app/practice/aptitude/percent-25"]
    );
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    expect(
      await screen.findByRole("heading", { name: "Percentage Calculation" })
    ).toBeInTheDocument();

    // Never leaks explanation before submission
    expect(screen.queryByText(/explanation:/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /next question/i })
    ).toHaveAttribute("href", "/app/practice/aptitude/logic-series");

    const submitBtn = screen.getByRole("button", { name: /submit answer/i });
    expect(submitBtn).toBeDisabled();

    // Select option A and submit
    fireEvent.click(screen.getByLabelText(/25/i));
    expect(submitBtn).not.toBeDisabled();
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith("u-1", {
        questionId: "q-1",
        selectedOption: "a",
        timeSpentSeconds: expect.any(Number),
      });
    });

    expect(await screen.findByText("Incorrect Answer")).toBeInTheDocument();
    expect(
      screen.getByText(/0\.25 multiplied by 200 equals 50/i)
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: queryKeys.dashboard.summary("u-1"),
      });
    });

    // Try Again clears feedback and unlocks options
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(screen.queryByText(/explanation:/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /submit answer/i })
    ).toBeDisabled();

    // Bookmark toggle works
    fireEvent.click(screen.getByRole("button", { name: /bookmark question/i }));
    await waitFor(() => {
      expect(bmSpy).toHaveBeenCalledWith("u-1", { questionId: "q-1" });
    });
  });

  it("renders structured 3-module Aptitude Roadmap with synchronized topic status and combined filters", async () => {
    vi.spyOn(roadmapService, "toggleRoadmapItemBookmark").mockResolvedValue({
      bookmarked: true,
      bookmark: { id: "tbm-1" },
    });

    vi.spyOn(aptitudeService, "fetchAptitudeDashboardData").mockResolvedValue({
      stats: {
        availableQuestions: 22,
        questionsAttempted: 2,
        questionsSolved: 1,
        totalAttempts: 3,
        correctAnswers: 1,
        accuracyPercentage: 33,
        easyCompleted: 1,
        mediumCompleted: 0,
        hardCompleted: 0,
      },
      availableCategories: ["Quantitative Aptitude", "Logical Reasoning", "Verbal Ability"],
      nextQuestionSlug: "apt-number-system-unit-digit",
      questions: [],
      roadmap: {
        roadmapId: "rm-apt",
        title: "Aptitude Preparation Roadmap",
        totalTopics: 22,
        completedTopics: 1,
        inProgressTopics: 1,
        notStartedTopics: 20,
        completionPercentage: 5,
        nextTopicSlug: "simplification",
        nextTopicTitle: "Simplification",
        topics: [],
        categories: [
          {
            title: "Quantitative Aptitude",
            moduleNumber: 1,
            moduleTitle: "Module 1 — Quantitative Aptitude",
            description: "Master core arithmetic speed.",
            totalTopics: 2,
            completedTopics: 1,
            inProgressTopics: 1,
            completionPercentage: 50,
            topics: [
              {
                id: "t-1",
                slug: "number-system",
                title: "Number System",
                description: "Divisibility rules and unit digits.",
                category: "Quantitative Aptitude",
                difficulty: "easy",
                difficultyLabel: "Easy",
                estimatedMinutes: 35,
                stepNumber: 1,
                status: "completed",
                isBookmarked: false,
                questionCount: 1,
                attemptedCount: 1,
                solvedCount: 1,
                checklistTotal: 3,
                checklistDoneCount: 3,
                learningCompleted: true,
                resourceCount: 4,
                progressPercentage: 100,
              },
              {
                id: "t-2",
                slug: "simplification",
                title: "Simplification",
                description: "BODMAS and algebraic identities.",
                category: "Quantitative Aptitude",
                difficulty: "medium",
                difficultyLabel: "Medium",
                estimatedMinutes: 30,
                stepNumber: 2,
                status: "in_progress",
                isBookmarked: true,
                questionCount: 1,
                attemptedCount: 1,
                solvedCount: 0,
                checklistTotal: 3,
                checklistDoneCount: 1,
                learningCompleted: false,
                resourceCount: 4,
                progressPercentage: 25,
              },
            ],
          },
          {
            title: "Logical Reasoning",
            moduleNumber: 2,
            moduleTitle: "Module 2 — Logical Reasoning",
            description: "Pattern recognition and deduction.",
            totalTopics: 1,
            completedTopics: 0,
            inProgressTopics: 0,
            completionPercentage: 0,
            topics: [
              {
                id: "t-11",
                slug: "number-series",
                title: "Number Series",
                description: "Difference and cube patterns.",
                category: "Logical Reasoning",
                difficulty: "easy",
                difficultyLabel: "Easy",
                estimatedMinutes: 30,
                stepNumber: 11,
                status: "not_started",
                isBookmarked: false,
                questionCount: 1,
                attemptedCount: 0,
                solvedCount: 0,
                checklistTotal: 3,
                checklistDoneCount: 0,
                learningCompleted: false,
                resourceCount: 4,
                progressPercentage: 0,
              },
            ],
          },
        ],
      },
    });

    renderWithQuery(<AptitudePractice />);

    expect(
      await screen.findByRole("heading", { name: "Aptitude Preparation" })
    ).toBeInTheDocument();
    expect(screen.getAllByText("22")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Number System" })).toHaveAttribute(
      "href",
      "/app/practice/aptitude/topics/number-system"
    );
    expect(screen.getByRole("link", { name: /continue learning/i })).toHaveAttribute(
      "href",
      "/app/practice/aptitude/topics/simplification"
    );

    // Combine Saved Topics + Completion Status + Module filters
    fireEvent.click(screen.getByRole("button", { name: /saved topics/i }));
    expect(screen.queryByRole("link", { name: "Number System" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Simplification" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Module"), {
      target: { value: "Logical Reasoning" },
    });
    expect(
      await screen.findByText("No aptitude topics match your filters")
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Clear Filters" })[0]);
    expect(await screen.findByRole("link", { name: "Number Series" })).toBeInTheDocument();

    // Collapsing a module hides its topics
    fireEvent.click(screen.getByRole("button", { name: /module 2/i }));
    expect(screen.queryByRole("link", { name: "Number Series" })).not.toBeInTheDocument();
  });

  it("renders AptitudeTopicWorkspace with secure external resource links, checklist persistence, and topic MCQs", async () => {
    vi.spyOn(aptitudeService, "fetchAptitudeTopicWorkspace").mockResolvedValue({
      topic: {
        id: "t-1",
        roadmapId: "rm-apt",
        slug: "number-system",
        title: "Number System",
        description: "Master divisibility rules and unit digits.",
        category: "Quantitative Aptitude",
        difficulty: "easy",
        difficultyLabel: "Easy",
        estimatedMinutes: 35,
        stepNumber: 1,
        totalSteps: 22,
        learningObjectives: ["Master divisibility rules for 2 through 11"],
        learningContent: "Unit digits repeat in cycles.",
        status: "in_progress",
        completedAt: null,
        notes: "",
        learningCompleted: false,
        completedChecklist: ["ns-types"],
        checklistItems: [
          { id: "ns-types", label: "Review number types" },
          { id: "ns-div", label: "Practice divisibility rules" },
        ],
        formulasAndShortcuts: [
          {
            label: "Unit Digit Cyclicity",
            expression: "2, 3, 7, 8 repeat every 4 powers",
            tip: "When exponent mod 4 is 0, raise to power 4.",
          },
        ],
        resources: [
          {
            id: "ns-vid-1",
            category: "video",
            level: "Beginner",
            title: "Problems on Numbers Video",
            platform: "YouTube · CareerRide",
            description: "Video shortcuts.",
            url: "https://www.youtube.com/watch?v=vsBpWgNYjtQ",
          },
          {
            id: "ns-prac-1",
            category: "practice",
            level: "Practice",
            title: "IndiaBIX Numbers Practice",
            platform: "IndiaBIX",
            description: "Practice set.",
            url: "https://www.indiabix.com/aptitude/numbers/",
          },
        ],
        isBookmarked: false,
      },
      previousTopic: null,
      nextTopic: { slug: "simplification", title: "Simplification", category: "Quantitative Aptitude" },
      questions: [],
      progressStats: {
        totalQuestions: 0,
        attemptedQuestions: 0,
        solvedQuestions: 0,
        checklistTotal: 2,
        checklistDoneCount: 1,
        learningCompleted: false,
        totalResources: 2,
        completionPercentage: 50,
      },
    });

    const saveChecklistSpy = vi
      .spyOn(aptitudeService, "saveAptitudeTopicChecklistProgress")
      .mockResolvedValue({ id: "prog-1", status: "completed" });

    renderWithQuery(
      <Routes>
        <Route
          path="/app/practice/aptitude/topics/:topicSlug"
          element={<AptitudeTopicWorkspace />}
        />
      </Routes>,
      ["/app/practice/aptitude/topics/number-system"]
    );

    expect(
      await screen.findByRole("heading", { name: "Number System" })
    ).toBeInTheDocument();

    // External resource links must open safely in a new tab
    const resourceLinks = screen.getAllByRole("link", { name: /open resource/i });
    expect(resourceLinks).toHaveLength(2);
    for (const link of resourceLinks) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }

    // Learning checklist persists when toggled
    fireEvent.click(screen.getByLabelText(/practice divisibility rules/i));
    await waitFor(() => {
      expect(saveChecklistSpy).toHaveBeenCalledWith(
        "u-1",
        expect.objectContaining({
          roadmapId: "rm-apt",
          roadmapItemId: "t-1",
          completedChecklist: ["ns-types", "ns-div"],
        })
      );
    });

    // Mark learning section completed persists to backend
    fireEvent.click(
      screen.getByRole("button", { name: /mark learning section completed/i })
    );
    await waitFor(() => {
      expect(saveChecklistSpy).toHaveBeenCalledWith(
        "u-1",
        expect.objectContaining({
          learningCompleted: true,
        })
      );
    });

    // Next topic link points to Simplification
    expect(
      screen.getByRole("link", { name: /next topic: simplification/i })
    ).toHaveAttribute("href", "/app/practice/aptitude/topics/simplification");
  });

  it("displays Company Roadmap banner, preserves fromCompany on navigation, and renders Aptitude completion rule", async () => {
    vi.spyOn(aptitudeService, "fetchAptitudeTopicWorkspace").mockResolvedValue({
      topic: {
        id: "t-1",
        roadmapId: "rm-apt",
        slug: "number-system",
        title: "Number System",
        description: "Divisibility and remainders.",
        category: "Quantitative Aptitude",
        difficulty: "easy",
        difficultyLabel: "Easy",
        estimatedMinutes: 35,
        stepNumber: 1,
        totalSteps: 22,
        learningObjectives: [],
        learningContent: "",
        status: "in_progress",
        threshold: {
          thresholdMet: false,
          requiredSolved: 3,
          minAccuracyPercentage: 60,
          accuracyPercentage: 50,
          solvedCount: 1,
          attemptedCount: 2,
          questionCount: 5,
        },
        completedAt: null,
        notes: "",
        learningCompleted: false,
        completedChecklist: [],
        checklistItems: [],
        formulasAndShortcuts: [],
        resources: [],
        isBookmarked: false,
      },
      previousTopic: null,
      nextTopic: { slug: "simplification", title: "Simplification" },
      questions: [],
      progressStats: {
        totalQuestions: 5,
        attemptedQuestions: 2,
        solvedQuestions: 1,
        checklistTotal: 0,
        checklistDoneCount: 0,
        learningCompleted: false,
        totalResources: 0,
        completionPercentage: 20,
      },
    });

    renderWithQuery(
      <Routes>
        <Route
          path="/app/practice/aptitude/topics/:topicSlug"
          element={<AptitudeTopicWorkspace />}
        />
      </Routes>,
      ["/app/practice/aptitude/topics/number-system?fromCompany=app-99"]
    );

    expect(await screen.findByText(/company roadmap context:/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to company preparation/i })).toHaveAttribute(
      "href",
      "/app/companies/app-99?tab=roadmap"
    );
    expect(screen.getByRole("link", { name: /return to roadmap/i })).toHaveAttribute(
      "href",
      "/app/companies/app-99?tab=roadmap"
    );
    expect(screen.getByRole("link", { name: /next topic: simplification/i })).toHaveAttribute(
      "href",
      "/app/practice/aptitude/topics/simplification?fromCompany=app-99"
    );
    expect(screen.getByText(/solve ≥ 3 at ≥ 60% accuracy/i)).toBeInTheDocument();
  });
});
