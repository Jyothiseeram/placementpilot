import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchCodingDashboardData,
  fetchCodingProblemBySlug,
  requestCodeExecution,
  saveCodingAttemptDraft,
  saveDsaTrackerProgress,
  toggleCodingBookmark,
} from "../services/codingService.js";
import { safeSyncGlobalProgress } from "../services/progressSyncService.js";
import { queryKeys } from "../shared/constants/queryKeys.js";
import { useAuth } from "./useAuth.js";

/**
 * Fetches published coding problems and student coding statistics for /app/practice/coding.
 */
export function useCodingDashboard() {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: queryKeys.practice.codingDashboard(userId || "anonymous"),
    queryFn: () => fetchCodingDashboardData(userId),
    enabled: Boolean(!authLoading && isAuthenticated && userId),
  });

  async function invalidateDashboardCaches() {
    if (!userId) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.dashboard.summary(userId),
      }),
      queryClient.invalidateQueries({ queryKey: queryKeys.companies.all }),
    ]);
  }

  const updateTrackerMutation = useMutation({
    mutationFn: (payload) => saveDsaTrackerProgress(userId, payload),
    onSuccess: async () => {
      await safeSyncGlobalProgress(userId, "coding_practice");
      await invalidateDashboardCaches();
    },
  });

  const toggleBookmarkMutation = useMutation({
    mutationFn: (payload) => toggleCodingBookmark(userId, payload),
    onSuccess: async () => {
      await invalidateDashboardCaches();
    },
  });

  return {
    data: query.data ?? null,
    isLoading:
      authLoading || (Boolean(isAuthenticated && userId) && query.isLoading),
    isFetching: query.isFetching,
    error: query.error ?? null,
    refetch: query.refetch,
    saveTrackerProgress: updateTrackerMutation.mutateAsync,
    isSavingTracker: updateTrackerMutation.isPending,
    toggleBookmark: toggleBookmarkMutation.mutateAsync,
    isTogglingBookmark: toggleBookmarkMutation.isPending,
  };
}

/**
 * Fetches and manages one coding problem workspace (/app/practice/coding/:slug),
 * keeping coding dashboard and StudentDashboard caches synchronized after draft saves.
 * @param {string} slug
 */
export function useCodingProblemWorkspace(slug) {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: queryKeys.practice.codingProblem(userId || "anonymous", slug || ""),
    queryFn: () => fetchCodingProblemBySlug(userId, slug),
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

  const saveDraftMutation = useMutation({
    mutationFn: (payload) => saveCodingAttemptDraft(userId, payload),
    onSuccess: async () => {
      await safeSyncGlobalProgress(userId, "coding_practice");
      await invalidatePracticeAndDashboard();
      await queryClient.invalidateQueries({ queryKey: queryKeys.companies.all });
    },
  });

  const executeMutation = useMutation({
    mutationFn: () => requestCodeExecution(userId),
  });

  const updateTrackerMutation = useMutation({
    mutationFn: (payload) => saveDsaTrackerProgress(userId, payload),
    onSuccess: async (_data, variables) => {
      if (!variables?.markOpened) {
        await safeSyncGlobalProgress(userId, "coding_practice");
      }
      await invalidatePracticeAndDashboard();
      await queryClient.invalidateQueries({ queryKey: queryKeys.companies.all });
    },
  });

  const toggleBookmarkMutation = useMutation({
    mutationFn: (payload) => toggleCodingBookmark(userId, payload),
    onSuccess: async () => {
      await invalidatePracticeAndDashboard();
    },
  });

  return {
    workspace: query.data ?? null,
    isLoading:
      authLoading || (Boolean(isAuthenticated && userId && slug) && query.isLoading),
    isFetching: query.isFetching,
    error: query.error ?? null,
    refetch: query.refetch,
    saveDraft: saveDraftMutation.mutateAsync,
    isSavingDraft: saveDraftMutation.isPending,
    requestExecution: executeMutation.mutateAsync,
    isExecuting: executeMutation.isPending,
    saveTrackerProgress: updateTrackerMutation.mutateAsync,
    isSavingTracker: updateTrackerMutation.isPending,
    toggleBookmark: toggleBookmarkMutation.mutateAsync,
    isTogglingBookmark: toggleBookmarkMutation.isPending,
  };
}
