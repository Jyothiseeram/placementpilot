import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchAptitudeDashboardData,
  fetchAptitudeQuestionFeedback,
  fetchAptitudeQuestionWorkspace,
  fetchAptitudeTopicWorkspace,
  saveAptitudeTopicChecklistProgress,
  submitAptitudeAnswer,
  toggleAptitudeQuestionBookmark,
} from "../services/aptitudeService.js";
import { safeSyncGlobalProgress } from "../services/progressSyncService.js";
import {
  toggleRoadmapItemBookmark,
  updateRoadmapItemProgress,
} from "../services/roadmapService.js";
import { queryKeys } from "../shared/constants/queryKeys.js";
import { useAuth } from "./useAuth.js";

/**
 * Fetches published aptitude questions, student progress stats, and question bookmarks.
 */
export function useAptitudeDashboard() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: queryKeys.practice.aptitudeDashboard(userId || "anonymous"),
    queryFn: () => fetchAptitudeDashboardData(userId),
    enabled: Boolean(!authLoading && isAuthenticated && userId),
  });

  const queryClient = useQueryClient();

  const bookmarkMutation = useMutation({
    mutationFn: (payload) => toggleAptitudeQuestionBookmark(userId, payload),
    onSuccess: async () => {
      if (!userId) return;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.practice.all }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.dashboard.summary(userId),
        }),
      ]);
    },
  });

  const topicBookmarkMutation = useMutation({
    mutationFn: (payload) => toggleRoadmapItemBookmark(userId, payload),
    onSuccess: async () => {
      if (!userId) return;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.practice.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.roadmaps.all }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.dashboard.summary(userId),
        }),
      ]);
    },
  });

  return {
    data: query.data ?? null,
    isLoading:
      authLoading || (Boolean(isAuthenticated && userId) && query.isLoading),
    isFetching: query.isFetching,
    error: query.error ?? null,
    refetch: query.refetch,
    toggleBookmark: bookmarkMutation.mutateAsync,
    pendingBookmarkQuestionId: bookmarkMutation.isPending
      ? bookmarkMutation.variables?.questionId ?? null
      : null,
    toggleTopicBookmark: topicBookmarkMutation.mutateAsync,
    pendingBookmarkTopicId: topicBookmarkMutation.isPending
      ? topicBookmarkMutation.variables?.roadmapItemId ?? null
      : null,
  };
}

/**
 * Manages the dedicated Aptitude Topic learning & practice workspace
 * (/app/practice/aptitude/topics/:topicSlug).
 */
export function useAptitudeTopicWorkspace(topicSlug) {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: ["practice", "aptitude", "topic", userId || "anonymous", topicSlug || ""],
    queryFn: () => fetchAptitudeTopicWorkspace(userId, topicSlug),
    enabled: Boolean(!authLoading && isAuthenticated && userId && topicSlug),
  });

  async function invalidateAllPreparation() {
    if (!userId) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.roadmaps.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.companies.all }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.dashboard.summary(userId),
      }),
    ]);
  }

  const submitMutation = useMutation({
    mutationFn: (payload) => submitAptitudeAnswer(userId, payload),
    onSuccess: async () => {
      await safeSyncGlobalProgress(userId, "aptitude_assessment");
      await invalidateAllPreparation();
    },
  });

  const progressMutation = useMutation({
    mutationFn: (payload) => updateRoadmapItemProgress(userId, payload),
    onSuccess: async () => {
      await safeSyncGlobalProgress(userId, "aptitude_topic");
      await invalidateAllPreparation();
    },
  });

  const checklistMutation = useMutation({
    mutationFn: (payload) => saveAptitudeTopicChecklistProgress(userId, payload),
    onSuccess: async () => {
      await safeSyncGlobalProgress(userId, "aptitude_topic");
      await invalidateAllPreparation();
    },
  });

  const topicBookmarkMutation = useMutation({
    mutationFn: (payload) => toggleRoadmapItemBookmark(userId, payload),
    onSuccess: invalidateAllPreparation,
  });

  const questionBookmarkMutation = useMutation({
    mutationFn: (payload) => toggleAptitudeQuestionBookmark(userId, payload),
    onSuccess: invalidateAllPreparation,
  });

  return {
    workspace: query.data ?? null,
    isLoading:
      authLoading ||
      (Boolean(isAuthenticated && userId && topicSlug) && query.isLoading),
    isFetching: query.isFetching,
    error: query.error ?? null,
    refetch: query.refetch,
    submitAnswer: submitMutation.mutateAsync,
    isSubmitting: submitMutation.isPending,
    updateTopicProgress: progressMutation.mutateAsync,
    isUpdatingProgress: progressMutation.isPending,
    saveChecklistProgress: checklistMutation.mutateAsync,
    isSavingChecklist: checklistMutation.isPending,
    toggleTopicBookmark: topicBookmarkMutation.mutateAsync,
    isTogglingTopicBookmark: topicBookmarkMutation.isPending,
    toggleQuestionBookmark: questionBookmarkMutation.mutateAsync,
    pendingBookmarkQuestionId: questionBookmarkMutation.isPending
      ? questionBookmarkMutation.variables?.questionId ?? null
      : null,
  };
}

/**
 * Manages the individual aptitude MCQ workspace (/app/practice/aptitude/:slug),
 * server-side grading submission, bookmarking, and dashboard cache synchronization.
 * @param {string} slug
 */
export function useAptitudeQuestionWorkspace(slug) {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: queryKeys.practice.aptitudeQuestion(userId || "anonymous", slug || ""),
    queryFn: () => fetchAptitudeQuestionWorkspace(userId, slug),
    enabled: Boolean(!authLoading && isAuthenticated && userId && slug),
  });

  async function invalidatePracticeAndDashboard() {
    if (!userId) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.dashboard.summary(userId),
      }),
    ]);
  }

  const submitMutation = useMutation({
    mutationFn: (payload) => submitAptitudeAnswer(userId, payload),
    onSuccess: async () => {
      await safeSyncGlobalProgress(userId, "aptitude_assessment");
      await invalidatePracticeAndDashboard();
      await queryClient.invalidateQueries({ queryKey: queryKeys.companies.all });
    },
  });

  const bookmarkMutation = useMutation({
    mutationFn: (payload) => toggleAptitudeQuestionBookmark(userId, payload),
    onSuccess: invalidatePracticeAndDashboard,
  });

  return {
    workspace: query.data ?? null,
    isLoading:
      authLoading || (Boolean(isAuthenticated && userId && slug) && query.isLoading),
    isFetching: query.isFetching,
    error: query.error ?? null,
    refetch: query.refetch,
    submitAnswer: submitMutation.mutateAsync,
    isSubmitting: submitMutation.isPending,
    toggleBookmark: bookmarkMutation.mutateAsync,
    isTogglingBookmark: bookmarkMutation.isPending,
  };
}

/**
 * Retrieves authorized answer feedback through the secure feedback RPC for an attempted question.
 * @param {string | null} questionId
 * @param {{ enabled?: boolean }} [options]
 */
export function useAptitudeQuestionFeedback(questionId, { enabled = false } = {}) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: queryKeys.practice.aptitudeFeedback(
      userId || "anonymous",
      questionId || ""
    ),
    queryFn: () => fetchAptitudeQuestionFeedback(userId, questionId),
    enabled: Boolean(
      !authLoading && isAuthenticated && userId && questionId && enabled
    ),
  });

  return {
    feedback: query.data ?? null,
    isLoading:
      authLoading ||
      (Boolean(isAuthenticated && userId && questionId && enabled) &&
        query.isLoading),
    error: query.error ?? null,
    refetch: query.refetch,
  };
}
