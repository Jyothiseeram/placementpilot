import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "./useAuth.js";
import {
  useAptitudeDashboard,
  useAptitudeQuestionFeedback,
  useAptitudeQuestionWorkspace,
} from "./useAptitudePractice.js";
import * as aptitudeService from "../services/aptitudeService.js";
import { queryKeys } from "../shared/constants/queryKeys.js";

function createWrapper(userId = "u-1") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const authValue = {
    session: userId ? { access_token: "tok" } : null,
    user: userId ? { id: userId, email: "student@example.edu" } : null,
    profile: userId
      ? { id: userId, full_name: "Student One", role: "student", is_active: true }
      : null,
    isAuthenticated: Boolean(userId),
    isAdmin: false,
    isEmailVerified: Boolean(userId),
    isRecoverySession: false,
    isLoading: false,
    isProfileLoading: false,
    sessionExpired: false,
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
  };

  function Wrapper({ children }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={authValue}>{children}</AuthContext.Provider>
      </QueryClientProvider>
    );
  }

  return { Wrapper, queryClient };
}

describe("useAptitudePractice hooks", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads user-isolated aptitude dashboard data and invalidates practice & dashboard on bookmark toggle", async () => {
    const dashboardData = {
      stats: {
        availableQuestions: 1,
        questionsAttempted: 1,
        questionsSolved: 1,
        accuracyPercentage: 100,
        easyCompleted: 1,
        mediumCompleted: 0,
        hardCompleted: 0,
      },
      availableCategories: ["Quantitative Aptitude"],
      nextQuestionSlug: "percent-1",
      questions: [],
    };
    const fetchSpy = vi
      .spyOn(aptitudeService, "fetchAptitudeDashboardData")
      .mockResolvedValue(dashboardData);
    const bookmarkSpy = vi
      .spyOn(aptitudeService, "toggleAptitudeQuestionBookmark")
      .mockResolvedValue({ bookmarked: true, bookmark: { id: "bm-1" } });

    const { Wrapper, queryClient } = createWrapper("u-1");
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useAptitudeDashboard(), {
      wrapper: Wrapper,
    });

    await waitFor(() => {
      expect(result.current.data).toEqual(dashboardData);
    });
    expect(fetchSpy).toHaveBeenCalledWith("u-1");

    await act(async () => {
      await result.current.toggleBookmark({ questionId: "q-1" });
    });

    expect(bookmarkSpy).toHaveBeenCalledWith("u-1", { questionId: "q-1" });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.practice.all,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.dashboard.summary("u-1"),
    });
  });

  it("submits answers in workspace hook and invalidates practice and dashboard caches", async () => {
    const workspaceData = {
      question: { id: "q-1", slug: "percent-1", title: "Percent", choices: [] },
      isBookmarked: false,
      submissionHistory: [],
      latestAttempt: null,
      verifiedFeedback: null,
      previousSlug: null,
      nextSlug: null,
    };
    vi.spyOn(aptitudeService, "fetchAptitudeQuestionWorkspace").mockResolvedValue(
      workspaceData
    );
    const submitSpy = vi
      .spyOn(aptitudeService, "submitAptitudeAnswer")
      .mockResolvedValue({
        attemptId: "att-1",
        questionId: "q-1",
        selectedOption: "b",
        isCorrect: true,
        correctOptionId: "b",
        explanation: "50 is 25% of 200.",
        status: "solved",
        score: 100,
        timeSpentSeconds: 10,
        submittedAt: "2026-12-20T10:00:00Z",
      });

    const { Wrapper, queryClient } = createWrapper("u-1");
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(
      () => useAptitudeQuestionWorkspace("percent-1"),
      { wrapper: Wrapper }
    );

    await waitFor(() => {
      expect(result.current.workspace).toEqual(workspaceData);
    });

    await act(async () => {
      const response = await result.current.submitAnswer({
        questionId: "q-1",
        selectedOption: "b",
        timeSpentSeconds: 10,
      });
      expect(response.isCorrect).toBe(true);
    });

    expect(submitSpy).toHaveBeenCalledWith("u-1", {
      questionId: "q-1",
      selectedOption: "b",
      timeSpentSeconds: 10,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.practice.all,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.dashboard.summary("u-1"),
    });
  });

  it("gates feedback query until enabled and retrieves feedback via RPC", async () => {
    const fbSpy = vi
      .spyOn(aptitudeService, "fetchAptitudeQuestionFeedback")
      .mockResolvedValue({
        questionId: "q-1",
        correctOptionId: "b",
        explanation: "Explained.",
      });

    const { Wrapper } = createWrapper("u-1");

    const { result, rerender } = renderHook(
      ({ enabled }) => useAptitudeQuestionFeedback("q-1", { enabled }),
      {
        wrapper: Wrapper,
        initialProps: { enabled: false },
      }
    );

    expect(fbSpy).not.toHaveBeenCalled();
    expect(result.current.feedback).toBeNull();

    rerender({ enabled: true });

    await waitFor(() => {
      expect(result.current.feedback).toEqual({
        questionId: "q-1",
        correctOptionId: "b",
        explanation: "Explained.",
      });
    });
    expect(fbSpy).toHaveBeenCalledWith("u-1", "q-1");
  });
});
