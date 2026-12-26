import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../hooks/useAuth.js";
import * as codingService from "../../services/codingService.js";
import { queryKeys } from "../../shared/constants/queryKeys.js";
import CodingPractice from "./CodingPractice.jsx";
import CodingProblemWorkspace from "./CodingProblemWorkspace.jsx";

function renderWithQuery(ui, initialEntries = ["/app/practice/coding"]) {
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

describe("Phase 10A Coding Practice Pages", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders skeleton loader, error + retry, and honest empty problem bank on /app/practice/coding", async () => {
    const spy = vi
      .spyOn(codingService, "fetchCodingDashboardData")
      .mockRejectedValueOnce(new Error("Supabase read failure"))
      .mockResolvedValueOnce({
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

    renderWithQuery(<CodingPractice />);

    expect(
      screen.getByRole("status", { name: /loading coding practice/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /supabase read failure/i
      );
    });

    fireEvent.click(
      screen.getByRole("button", { name: /retry loading problems/i })
    );

    expect(
      await screen.findByText("No published coding problems available yet")
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("filters coding problems by search, difficulty, topic, and solved status on /app/practice/coding", async () => {
    vi.spyOn(codingService, "fetchCodingDashboardData").mockResolvedValue({
      stats: {
        publishedCount: 2,
        solvedCount: 1,
        attemptedCount: 0,
        easySolved: 1,
        mediumSolved: 0,
        hardSolved: 0,
        totalSubmissions: 1,
      },
      availableTopics: ["Arrays", "Graphs"],
      problems: [
        {
          id: "q-1",
          slug: "two-sum",
          title: "Two Sum",
          difficulty: "easy",
          difficultyLabel: "Easy",
          topicTags: ["Arrays"],
          solved: true,
          status: "solved",
          attemptCount: 1,
          latestAttemptAt: "2026-12-16T10:00:00Z",
        },
        {
          id: "q-2",
          slug: "number-of-islands",
          title: "Number of Islands",
          difficulty: "medium",
          difficultyLabel: "Medium",
          topicTags: ["Graphs"],
          solved: false,
          status: "unsolved",
          attemptCount: 0,
          latestAttemptAt: null,
        },
      ],
    });

    renderWithQuery(<CodingPractice />);

    expect(
      await screen.findByRole("link", { name: "Two Sum" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Number of Islands" })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Topic / Tag"), {
      target: { value: "Graphs" },
    });
    expect(screen.queryByRole("link", { name: "Two Sum" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Number of Islands" })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search problems"), {
      target: { value: "unknown-problem" },
    });
    expect(
      await screen.findByText("No coding problems match your filters")
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getAllByRole("button", { name: "Reset Filters" })[0]
    );
    expect(
      await screen.findByRole("link", { name: "Two Sum" })
    ).toHaveAttribute("href", "/app/practice/coding/two-sum");
  });

  it("loads problem workspace, switches languages, saves draft attempts, and refuses fake execution on Run/Submit", async () => {
    vi.spyOn(codingService, "fetchCodingProblemBySlug")
      .mockResolvedValueOnce(null)
      .mockResolvedValue({
        problem: {
          id: "q-1",
          slug: "two-sum",
          title: "Two Sum",
          prompt: "Return indices of two numbers summing to target.",
          difficulty: "easy",
          difficultyLabel: "Easy",
          topicTags: ["Arrays"],
          inputFormat: "nums array and target integer",
          outputFormat: "pair of zero-based indices",
          constraints: ["2 <= nums.length <= 10^4"],
          examples: [
            {
              input: "nums = [2,7,11,15], target = 9",
              output: "[0,1]",
              explanation: "nums[0] + nums[1] == 9",
            },
          ],
          starterCode: {
            python: "def two_sum(nums, target):\n  pass\n",
            javascript: "function twoSum(nums, target) {\n  return [];\n}\n",
            cpp: "// C++ starter\n",
            java: "// Java starter\n",
          },
        },
        isSolved: false,
        submissionHistory: [],
        latestDraft: null,
        executionProvider: {
          isConfigured: false,
          message: codingService.EXECUTION_UNAVAILABLE_MESSAGE,
        },
      });

    const missing = renderWithQuery(
      <Routes>
        <Route
          path="/app/practice/coding/:slug"
          element={<CodingProblemWorkspace />}
        />
      </Routes>,
      ["/app/practice/coding/does-not-exist"]
    );
    expect(
      await screen.findByText("Coding problem not found")
    ).toBeInTheDocument();
    missing.unmount();

    const saveDraftSpy = vi
      .spyOn(codingService, "saveCodingAttemptDraft")
      .mockResolvedValue({
        id: "a-1",
        status: "attempted",
        score: null,
      });
    const execSpy = vi
      .spyOn(codingService, "requestCodeExecution")
      .mockRejectedValue(
        new Error(codingService.EXECUTION_UNAVAILABLE_MESSAGE)
      );

    const { queryClient } = renderWithQuery(
      <Routes>
        <Route
          path="/app/practice/coding/:slug"
          element={<CodingProblemWorkspace />}
        />
      </Routes>,
      ["/app/practice/coding/two-sum"]
    );
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    expect(
      await screen.findByRole("heading", { name: "Two Sum" })
    ).toBeInTheDocument();
    expect(
      screen.getByText("nums = [2,7,11,15], target = 9")
    ).toBeInTheDocument();

    const editor = screen.getByLabelText("Source code editor");
    expect(editor.value).toContain("def two_sum");

    // Switch language to JavaScript
    fireEvent.change(screen.getByLabelText("Language (Editor)"), {
      target: { value: "javascript" },
    });
    expect(editor.value).toContain("function twoSum");

    // Tab indentation inside editor
    editor.selectionStart = 0;
    editor.selectionEnd = 0;
    fireEvent.keyDown(editor, { key: "Tab" });
    expect(editor.value.startsWith("  function twoSum")).toBe(true);

    // Save Draft Attempt persists & invalidates dashboard/practice caches
    fireEvent.click(
      screen.getByRole("button", { name: /save draft attempt/i })
    );

    await waitFor(() => {
      expect(saveDraftSpy).toHaveBeenCalledWith("u-1", {
        questionId: "q-1",
        language: "javascript",
        code: expect.stringContaining("function twoSum"),
      });
    });

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: queryKeys.dashboard.summary("u-1"),
      });
    });

    expect(
      await screen.findByText("Draft attempt saved to your practice history.")
    ).toBeInTheDocument();

    // Reset restores starter code
    fireEvent.click(screen.getByRole("button", { name: /reset/i }));
    expect(editor.value).toBe("function twoSum(nums, target) {\n  return [];\n}\n");

    // Run Code & Submit Solution are clearly disabled with Coming Soon state when execution is unconfigured
    const runBtn = screen.getByRole("button", { name: /run code/i });
    const submitBtn = screen.getByRole("button", { name: /submit/i });
    expect(runBtn).toBeDisabled();
    expect(submitBtn).toBeDisabled();
    expect(
      screen.getByText(/automated live code execution is coming soon/i)
    ).toBeInTheDocument();
    expect(execSpy).not.toHaveBeenCalled();
  });

  it("renders 100 DSA collection dashboard with filters, view switcher, status update, and bookmark toggle", async () => {
    const saveTrackerSpy = vi
      .spyOn(codingService, "saveDsaTrackerProgress")
      .mockResolvedValue({
        id: "dp-1",
        tracker_status: "solved",
        attempt_date: "2026-12-24",
      });
    const toggleBookmarkSpy = vi
      .spyOn(codingService, "toggleCodingBookmark")
      .mockResolvedValue({ isBookmarked: true });

    vi.spyOn(codingService, "fetchCodingDashboardData").mockResolvedValue({
      stats: {
        publishedCount: 2,
        solvedCount: 0,
        attemptedCount: 1,
        easySolved: 0,
        mediumSolved: 0,
        hardSolved: 0,
        totalSubmissions: 0,
      },
      availableTopics: ["Arrays / Hashing", "Sliding Window"],
      problems: [],
      workspaceProblems: [],
      dsaCollection: {
        meta: {
          slug: "100-dsa-placement-prep",
          title: "100 DSA Problems – Placement Preparation",
          description: "Curated 100 DSA placement sheet.",
          totalProblems: 100,
        },
        stats: {
          total: 2,
          solved: 0,
          inProgress: 1,
          review: 0,
          notStarted: 1,
          attempted: 1,
          bookmarked: 1,
          completionPercentage: 0,
        },
        difficultyAnalytics: {
          easy: { key: "easy", label: "Easy", total: 1, solved: 0, completionPercentage: 0 },
          medium: { key: "medium", label: "Medium", total: 1, solved: 0, completionPercentage: 0 },
        },
        topicAnalytics: [
          { topicPattern: "Arrays / Hashing", total: 1, solved: 0, completionPercentage: 0 },
          { topicPattern: "Sliding Window", total: 1, solved: 0, completionPercentage: 0 },
        ],
        availableTopics: ["Arrays / Hashing", "Sliding Window"],
        problems: [
          {
            id: "dsa-1",
            slug: "dsa-001-two-sum",
            serialNumber: 1,
            title: "Two Sum",
            topicPattern: "Arrays / Hashing",
            difficulty: "easy",
            difficultyLabel: "Easy",
            externalPlatform: "LeetCode",
            externalUrl: "https://leetcode.com/problems/two-sum/",
            trackerStatus: "not_started",
            trackerStatusLabel: "Not Started",
            attemptDate: null,
            personalNotes: "",
            isBookmarked: false,
            isExternalTracker: true,
          },
          {
            id: "dsa-24",
            slug: "dsa-024-longest-substring",
            serialNumber: 24,
            title: "Longest Substring Without Repeating Characters",
            topicPattern: "Sliding Window",
            difficulty: "medium",
            difficultyLabel: "Medium",
            externalPlatform: "LeetCode",
            externalUrl: "https://leetcode.com/problems/longest-substring-without-repeating-characters/",
            trackerStatus: "in_progress",
            trackerStatusLabel: "In Progress",
            attemptDate: "2026-12-23",
            personalNotes: "Try set window",
            isBookmarked: true,
            isExternalTracker: true,
          },
        ],
      },
    });

    renderWithQuery(<CodingPractice />);

    expect(
      await screen.findByRole("heading", {
        name: "100 DSA Problems – Placement Preparation",
      })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Two Sum" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "Longest Substring Without Repeating Characters",
      })
    ).toBeInTheDocument();

    // Update status inline
    fireEvent.change(screen.getByLabelText("Practice status for Two Sum"), {
      target: { value: "solved" },
    });
    await waitFor(() => {
      expect(saveTrackerSpy).toHaveBeenCalledWith(
        "u-1",
        expect.objectContaining({
          questionId: "dsa-1",
          trackerStatus: "solved",
        })
      );
    });

    // Toggle bookmark inline
    fireEvent.click(screen.getByRole("button", { name: "Bookmark Two Sum" }));
    await waitFor(() => {
      expect(toggleBookmarkSpy).toHaveBeenCalledWith("u-1", {
        questionId: "dsa-1",
      });
    });

    // Filter Saved Only
    fireEvent.click(screen.getByRole("button", { name: /saved only/i }));
    expect(screen.queryByRole("link", { name: "Two Sum" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "Longest Substring Without Repeating Characters",
      })
    ).toBeInTheDocument();

    // Switch to Cards layout
    fireEvent.click(screen.getByRole("button", { name: "Cards" }));
    expect(
      screen.getByRole("button", { name: "Cards" })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("renders external DSA problem practice view with exact Solve URL, status pills, date & notes without auto-solving", async () => {
    const saveTrackerSpy = vi
      .spyOn(codingService, "saveDsaTrackerProgress")
      .mockResolvedValue({
        id: "dp-1",
        tracker_status: "solved",
        attempt_date: "2026-12-24",
        personal_notes: "Binary search on answer",
      });

    vi.spyOn(codingService, "fetchCodingProblemBySlug").mockResolvedValue({
      problem: {
        id: "dsa-65",
        slug: "dsa-065-allocate-minimum-pages",
        serialNumber: 65,
        title: "Allocate Minimum Pages",
        topicPattern: "Binary Search",
        difficulty: "medium",
        difficultyLabel: "Medium",
        externalPlatform: "GeeksforGeeks",
        externalUrl: "https://www.geeksforgeeks.org/problems/allocate-minimum-number-of-pages0937/1",
        isExternalTracker: true,
        topicTags: ["Binary Search"],
      },
      isSolved: false,
      isBookmarked: false,
      trackerProgress: {
        trackerStatus: "not_started",
        trackerStatusLabel: "Not Started",
        attemptDate: null,
        personalNotes: "",
        openedAt: null,
        solvedAt: null,
      },
      previousProblem: {
        slug: "dsa-064-aggressive-cows",
        serialNumber: 64,
        title: "Aggressive Cows",
      },
      nextProblem: null,
      submissionHistory: [],
      latestDraft: null,
      executionProvider: { isConfigured: false, message: "" },
    });

    renderWithQuery(
      <Routes>
        <Route
          path="/app/practice/coding/:slug"
          element={<CodingProblemWorkspace />}
        />
      </Routes>,
      ["/app/practice/coding/dsa-065-allocate-minimum-pages"]
    );

    const solveLink = await screen.findByRole("link", {
      name: /solve on geeksforgeeks/i,
    });
    expect(solveLink).toHaveAttribute(
      "href",
      "https://www.geeksforgeeks.org/problems/allocate-minimum-number-of-pages0937/1"
    );
    expect(solveLink).toHaveAttribute("target", "_blank");
    expect(solveLink).toHaveAttribute("rel", "noopener noreferrer");

    // Clicking external problem records openedAt only and never auto-marks Solved
    fireEvent.click(solveLink);
    await waitFor(() => {
      expect(saveTrackerSpy).toHaveBeenCalledWith("u-1", {
        questionId: "dsa-65",
        markOpened: true,
      });
    });

    // Explicitly marking Solved updates tracker status
    fireEvent.click(screen.getByRole("button", { name: "Solved" }));
    await waitFor(() => {
      expect(saveTrackerSpy).toHaveBeenCalledWith(
        "u-1",
        expect.objectContaining({
          questionId: "dsa-65",
          trackerStatus: "solved",
        })
      );
    });

    // Saving attempt date & personal notes
    fireEvent.change(screen.getByLabelText(/attempt date/i), {
      target: { value: "2026-12-24" },
    });
    fireEvent.change(screen.getByLabelText("Personal Notes"), {
      target: { value: "Binary search on answer" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save notes & date/i }));

    await waitFor(() => {
      expect(saveTrackerSpy).toHaveBeenCalledWith(
        "u-1",
        expect.objectContaining({
          questionId: "dsa-65",
          attemptDate: "2026-12-24",
          personalNotes: "Binary search on answer",
        })
      );
    });
  });

  it("blocks unsafe externalUrl values in DsaProblemTrackerWorkspace", async () => {
    vi.spyOn(codingService, "fetchCodingProblemBySlug").mockResolvedValue({
      problem: {
        id: "dsa-unsafe",
        slug: "dsa-unsafe-url",
        serialNumber: 99,
        title: "Unsafe Link Problem",
        topicPattern: "Arrays",
        difficulty: "easy",
        difficultyLabel: "Easy",
        externalPlatform: "LeetCode",
        externalUrl: "javascript:alert(1)",
        isExternalTracker: true,
        topicTags: ["Arrays"],
      },
      isSolved: false,
      isBookmarked: false,
      trackerProgress: {
        trackerStatus: "not_started",
        trackerStatusLabel: "Not Started",
        attemptDate: null,
        personalNotes: "",
        openedAt: null,
        solvedAt: null,
      },
      previousProblem: null,
      nextProblem: null,
      submissionHistory: [],
      latestDraft: null,
      executionProvider: { isConfigured: false, message: "" },
    });

    renderWithQuery(
      <Routes>
        <Route
          path="/app/practice/coding/:slug"
          element={<CodingProblemWorkspace />}
        />
      </Routes>,
      ["/app/practice/coding/dsa-unsafe-url"]
    );

    expect(
      await screen.findByRole("heading", { name: "Unsafe Link Problem" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /solve on leetcode/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/external problem url is unavailable or invalid/i)
    ).toBeInTheDocument();
  });

  it("blocks unsafe externalUrl values and keeps valid HTTPS links in Dsa100CollectionView", async () => {
    vi.spyOn(codingService, "fetchCodingDashboardData").mockResolvedValue({
      stats: {
        publishedCount: 2,
        solvedCount: 0,
        attemptedCount: 0,
        easySolved: 0,
        mediumSolved: 0,
        hardSolved: 0,
        totalSubmissions: 0,
      },
      availableTopics: ["Arrays / Hashing"],
      problems: [],
      workspaceProblems: [],
      dsaCollection: {
        meta: {
          slug: "100-dsa-placement-prep",
          title: "100 DSA Problems – Placement Preparation",
          description: "Curated 100 DSA placement sheet.",
          totalProblems: 100,
        },
        stats: {
          total: 2,
          solved: 0,
          inProgress: 0,
          review: 0,
          notStarted: 2,
          attempted: 0,
          bookmarked: 0,
          completionPercentage: 0,
        },
        difficultyAnalytics: {
          easy: {
            key: "easy",
            label: "Easy",
            total: 2,
            solved: 0,
            completionPercentage: 0,
          },
        },
        topicAnalytics: [
          {
            topicPattern: "Arrays / Hashing",
            total: 2,
            solved: 0,
            completionPercentage: 0,
          },
        ],
        availableTopics: ["Arrays / Hashing"],
        problems: [
          {
            id: "dsa-unsafe-list",
            slug: "dsa-unsafe-list-problem",
            serialNumber: 1,
            title: "Unsafe External Problem",
            topicPattern: "Arrays / Hashing",
            difficulty: "easy",
            difficultyLabel: "Easy",
            externalPlatform: "LeetCode",
            externalUrl: "javascript:alert(1)",
            trackerStatus: "not_started",
            trackerStatusLabel: "Not Started",
            attemptDate: null,
            personalNotes: "",
            isBookmarked: false,
            isExternalTracker: true,
          },
          {
            id: "dsa-safe-list",
            slug: "dsa-safe-list-problem",
            serialNumber: 2,
            title: "Valid External Problem",
            topicPattern: "Arrays / Hashing",
            difficulty: "easy",
            difficultyLabel: "Easy",
            externalPlatform: "LeetCode",
            externalUrl: "https://leetcode.com/problems/two-sum/",
            trackerStatus: "not_started",
            trackerStatusLabel: "Not Started",
            attemptDate: null,
            personalNotes: "",
            isBookmarked: false,
            isExternalTracker: true,
          },
        ],
      },
    });

    const { container } = renderWithQuery(<CodingPractice />);

    expect(
      await screen.findByRole("link", { name: "Unsafe External Problem" })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("link", {
        name: /open unsafe external problem on leetcode/i,
      })
    ).not.toBeInTheDocument();
    expect(container.querySelector('a[href*="javascript:"]')).toBeNull();

    const validListLink = screen.getByRole("link", {
      name: "Open Valid External Problem on LeetCode",
    });
    expect(validListLink).toHaveAttribute(
      "href",
      "https://leetcode.com/problems/two-sum/"
    );
    expect(validListLink).toHaveAttribute("target", "_blank");
    expect(validListLink).toHaveAttribute("rel", "noopener noreferrer");

    fireEvent.click(screen.getByRole("button", { name: "Cards" }));
    const cardExternalLinks = screen.getAllByRole("link", { name: "LeetCode" });
    expect(cardExternalLinks).toHaveLength(1);
    expect(cardExternalLinks[0]).toHaveAttribute(
      "href",
      "https://leetcode.com/problems/two-sum/"
    );
    expect(container.querySelector('a[href*="javascript:"]')).toBeNull();
  });
});
