import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchPublishedRoadmapsForStudent,
  fetchRoadmapDetailForStudent,
  toggleRoadmapItemBookmark,
  updateRoadmapItemProgress,
} from "../services/roadmapService.js";
import { safeSyncGlobalProgress } from "../services/progressSyncService.js";
import { queryKeys } from "../shared/constants/queryKeys.js";
import { useAuth } from "./useAuth.js";

/**
 * Fetches published roadmaps and student progress/bookmark aggregates for /app/roadmaps.
 */
export function useStudentRoadmaps() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: queryKeys.roadmaps.studentList(userId || "anonymous"),
    queryFn: () => fetchPublishedRoadmapsForStudent(userId),
    enabled: Boolean(!authLoading && isAuthenticated && userId),
  });

  return {
    roadmaps: query.data?.roadmaps ?? [],
    isLoading:
      authLoading || (Boolean(isAuthenticated && userId) && query.isLoading),
    isFetching: query.isFetching,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}

/**
 * Fetches and mutates a single published roadmap detail view, synchronizing roadmap
 * and StudentDashboard query caches on progress or bookmark changes.
 * @param {string} slug
 */
export function useStudentRoadmapDetail(slug) {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const detailQuery = useQuery({
    queryKey: queryKeys.roadmaps.studentDetail(userId || "anonymous", slug || ""),
    queryFn: () => fetchRoadmapDetailForStudent(userId, slug),
    enabled: Boolean(!authLoading && isAuthenticated && userId && slug),
  });

  async function invalidateRelatedCaches() {
    if (!userId) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.roadmaps.all }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.dashboard.summary(userId),
      }),
    ]);
  }

  const progressMutation = useMutation({
    mutationFn: (payload) => updateRoadmapItemProgress(userId, payload),
    onSuccess: async () => {
      await safeSyncGlobalProgress(userId, "roadmap_progress");
      await invalidateRelatedCaches();
      await queryClient.invalidateQueries({ queryKey: queryKeys.companies.all });
    },
  });

  const bookmarkMutation = useMutation({
    mutationFn: (payload) => toggleRoadmapItemBookmark(userId, payload),
    onSuccess: invalidateRelatedCaches,
  });

  return {
    detail: detailQuery.data ?? null,
    isLoading:
      authLoading || (Boolean(isAuthenticated && userId && slug) && detailQuery.isLoading),
    isFetching: detailQuery.isFetching,
    error: detailQuery.error ?? null,
    refetch: detailQuery.refetch,
    updateItemProgress: progressMutation.mutateAsync,
    pendingProgressItemId: progressMutation.isPending
      ? progressMutation.variables?.roadmapItemId ?? null
      : null,
    toggleItemBookmark: bookmarkMutation.mutateAsync,
    pendingBookmarkItemId: bookmarkMutation.isPending
      ? bookmarkMutation.variables?.roadmapItemId ?? null
      : null,
  };
}
