import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "./useAuth.js";
import {
  useInterviewQuestionReference,
  useInterviewQuestionWorkspace,
  useTechnicalInterview,
} from "./useInterviewPrep.js";
import * as interviewService from "../services/interviewService.js";
import { queryKeys } from "../shared/constants/queryKeys.js";

function createWrapper(userId = "u-1") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const authValue = {
    session: { access_token: "tok" },
    user: { id: userId, email: "student@example.edu" },
    profile: { id: userId, full_name: "Student One", role: "student", is_active: true },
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

  function Wrapper({ children }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={authValue}>{children}</AuthContext.Provider>
      </QueryClientProvider>
    );
  }

  return { Wrapper, queryClient };
}

describe("useInterviewPrep hooks", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads technical interview data and invalidates caches on bookmark toggle", async () => {
    const mockData = {
      stats: {
        availableQuestions: 1,
        attemptedQuestions: 0,
        reviewedQuestions: 0,
        bookmarkedQuestions: 0,
        completionPercentage: 0,
      },
      categoryGroups: [],
      availableTopics: ["SQL"],
      nextQuestionSlug: "sql-index",
      questions: [],
    };

    const fetchSpy = vi
      .spyOn(interviewService, "fetchTechnicalInterviewData")
      .mockResolvedValue(mockData);
    const bmSpy = vi
      .spyOn(interviewService, "toggleInterviewQuestionBookmark")
      .mockResolvedValue({ bookmarked: true, bookmark: { id: "bm-1" } });

    const { Wrapper, queryClient } = createWrapper("u-1");
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(() => useTechnicalInterview(), {
      wrapper: Wrapper,
    });

    await waitFor(() => {
      expect(result.current.data).toEqual(mockData);
    });
    expect(fetchSpy).toHaveBeenCalledWith("u-1");

    await act(async () => {
      await result.current.toggleBookmark({ questionId: "q-1" });
    });
    expect(bmSpy).toHaveBeenCalledWith("u-1", { questionId: "q-1" });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.interview.all,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.dashboard.summary("u-1"),
    });
  });

  it("saves workspace responses and invalidates interview and dashboard queries", async () => {
    const wsData = {
      question: { id: "q-1", slug: "sql-index", title: "SQL Index" },
      practiceStatus: "not_started",
      isBookmarked: false,
      latestAttempt: null,
      responseHistory: [],
      relatedQuestions: [],
      previousSlug: null,
      nextSlug: null,
    };
    vi.spyOn(interviewService, "fetchInterviewQuestionWorkspace").mockResolvedValue(
      wsData
    );
    const saveSpy = vi
      .spyOn(interviewService, "saveInterviewResponse")
      .mockResolvedValue({ id: "att-1", status: "reviewed", score: null });

    const { Wrapper, queryClient } = createWrapper("u-1");
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const { result } = renderHook(
      () => useInterviewQuestionWorkspace("sql-index"),
      { wrapper: Wrapper }
    );

    await waitFor(() => {
      expect(result.current.workspace).toEqual(wsData);
    });

    await act(async () => {
      await result.current.saveResponse({
        questionId: "q-1",
        answer: "B-tree explanation",
        status: "reviewed",
      });
    });

    expect(saveSpy).toHaveBeenCalledWith("u-1", {
      questionId: "q-1",
      answer: "B-tree explanation",
      status: "reviewed",
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.interview.all,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.dashboard.summary("u-1"),
    });
  });

  it("fetches protected reference answers strictly when enabled", async () => {
    const refSpy = vi
      .spyOn(interviewService, "fetchInterviewQuestionReference")
      .mockResolvedValue({
        questionId: "q-1",
        domain: "technical",
        referenceAnswer: "Balanced tree structure.",
        keyPoints: ["Logarithmic lookup"],
        sampleCode: null,
        starSample: null,
      });

    const { Wrapper } = createWrapper("u-1");

    const { result, rerender } = renderHook(
      ({ enabled }) => useInterviewQuestionReference("q-1", { enabled }),
      { wrapper: Wrapper, initialProps: { enabled: false } }
    );

    expect(refSpy).not.toHaveBeenCalled();
    expect(result.current.reference).toBeNull();

    rerender({ enabled: true });

    await waitFor(() => {
      expect(result.current.reference?.referenceAnswer).toBe(
        "Balanced tree structure."
      );
    });
    expect(refSpy).toHaveBeenCalledWith("u-1", "q-1");
  });
});
