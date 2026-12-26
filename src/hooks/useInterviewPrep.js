import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchInterviewQuestionReference,
  fetchInterviewQuestionWorkspace,
  fetchTechnicalInterviewData,
  fetchTechnicalTopicWorkspace,
  saveInterviewResponse,
  toggleInterviewQuestionBookmark,
  trackTechnicalResourceInteraction,
} from "../services/interviewService.js";
import { safeSyncGlobalProgress } from "../services/progressSyncService.js";
import {
  toggleRoadmapItemBookmark,
  updateRoadmapItemProgress,
} from "../services/roadmapService.js";
import { TECHNICAL_DOMAINS } from "../shared/constants/interviewTopics.js";
import { queryKeys } from "../shared/constants/queryKeys.js";
import { useAuth } from "./useAuth.js";

/**
 * Fetches published Technical & System Design interview questions, topic breakdown,
 * personal progress stats, and question bookmarks.
 */
export function useTechnicalInterview() {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: queryKeys.interview.technicalList(userId || "anonymous"),
    queryFn: () => fetchTechnicalInterviewData(userId),
    enabled: Boolean(!authLoading && isAuthenticated && userId),
  });

  const bookmarkMutation = useMutation({
    mutationFn: (payload) => toggleInterviewQuestionBookmark(userId, payload),
    onSuccess: async () => {
      if (!userId) return;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.interview.all }),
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
        queryClient.invalidateQueries({ queryKey: queryKeys.interview.all }),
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
 * Manages the dedicated Technical Preparation Topic learning page
 * (/app/interview/technical/topics/:topicSlug).
 */
export function useTechnicalTopicWorkspace(topicSlug) {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: ["interview", "technical", "topic", userId || "anonymous", topicSlug || ""],
    queryFn: () => fetchTechnicalTopicWorkspace(userId, topicSlug),
    enabled: Boolean(!authLoading && isAuthenticated && userId && topicSlug),
  });

  async function invalidateAllPreparation() {
    if (!userId) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.interview.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.roadmaps.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.companies.all }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.dashboard.summary(userId),
      }),
    ]);
  }

  const progressMutation = useMutation({
    mutationFn: (payload) => updateRoadmapItemProgress(userId, payload),
    onSuccess: async () => {
      await safeSyncGlobalProgress(userId, "technical_topic");
      await invalidateAllPreparation();
    },
  });

  const topicBookmarkMutation = useMutation({
    mutationFn: (payload) => toggleRoadmapItemBookmark(userId, payload),
    onSuccess: invalidateAllPreparation,
  });

  const saveResponseMutation = useMutation({
    mutationFn: (payload) => saveInterviewResponse(userId, payload),
    onSuccess: async () => {
      await safeSyncGlobalProgress(userId, "interview_prep");
      await invalidateAllPreparation();
    },
  });

  const questionBookmarkMutation = useMutation({
    mutationFn: (payload) => toggleInterviewQuestionBookmark(userId, payload),
    onSuccess: invalidateAllPreparation,
  });

  const resourceInteractionMutation = useMutation({
    mutationFn: (payload) => trackTechnicalResourceInteraction(userId, payload),
    onSuccess: async () => {
      await invalidateAllPreparation();
    },
  });

  return {
    workspace: query.data ?? null,
    isLoading:
      authLoading ||
      (Boolean(isAuthenticated && userId && topicSlug) && query.isLoading),
    isFetching: query.isFetching,
    error: query.error ?? null,
    refetch: query.refetch,
    updateTopicProgress: progressMutation.mutateAsync,
    isUpdatingProgress: progressMutation.isPending,
    toggleTopicBookmark: topicBookmarkMutation.mutateAsync,
    isTogglingTopicBookmark: topicBookmarkMutation.isPending,
    saveResponse: saveResponseMutation.mutateAsync,
    isSavingResponse: saveResponseMutation.isPending,
    toggleQuestionBookmark: questionBookmarkMutation.mutateAsync,
    pendingBookmarkQuestionId: questionBookmarkMutation.isPending
      ? questionBookmarkMutation.variables?.questionId ?? null
      : null,
    trackResourceInteraction: resourceInteractionMutation.mutateAsync,
    pendingResourceId: resourceInteractionMutation.isPending
      ? resourceInteractionMutation.variables?.resourceId ?? null
      : null,
  };
}

/**
 * Manages the individual interview question workspace (/app/interview/technical/:slug),
 * personal response drafts/revisions, mark-as-reviewed, bookmarking, and dashboard sync.
 * @param {string} slug
 * @param {{ domains?: string[], domainGroup?: string }} [options]
 */
export function useInterviewQuestionWorkspace(
  slug,
  { domains = TECHNICAL_DOMAINS, domainGroup = "technical" } = {}
) {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: queryKeys.interview.question(
      userId || "anonymous",
      domainGroup,
      slug || ""
    ),
    queryFn: () => fetchInterviewQuestionWorkspace(userId, slug, { domains }),
    enabled: Boolean(!authLoading && isAuthenticated && userId && slug),
  });

  async function invalidateInterviewAndDashboard() {
    if (!userId) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.interview.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.dashboard.summary(userId),
      }),
    ]);
  }

  const saveMutation = useMutation({
    mutationFn: (payload) => saveInterviewResponse(userId, payload),
    onSuccess: async () => {
      await safeSyncGlobalProgress(userId, "interview_prep");
      await invalidateInterviewAndDashboard();
      await queryClient.invalidateQueries({ queryKey: queryKeys.companies.all });
    },
  });

  const bookmarkMutation = useMutation({
    mutationFn: (payload) => toggleInterviewQuestionBookmark(userId, payload),
    onSuccess: invalidateInterviewAndDashboard,
  });

  return {
    workspace: query.data ?? null,
    isLoading:
      authLoading ||
      (Boolean(isAuthenticated && userId && slug) && query.isLoading),
    isFetching: query.isFetching,
    error: query.error ?? null,
    refetch: query.refetch,
    saveResponse: saveMutation.mutateAsync,
    isSavingResponse: saveMutation.isPending,
    toggleBookmark: bookmarkMutation.mutateAsync,
    isTogglingBookmark: bookmarkMutation.isPending,
  };
}

/**
 * Fetches protected interview reference answer material via the scoped RPC only when explicitly requested.
 * @param {string | null} questionId
 * @param {{ enabled?: boolean }} [options]
 */
export function useInterviewQuestionReference(
  questionId,
  { enabled = false } = {}
) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: queryKeys.interview.reference(
      userId || "anonymous",
      questionId || ""
    ),
    queryFn: () => fetchInterviewQuestionReference(userId, questionId),
    enabled: Boolean(
      !authLoading && isAuthenticated && userId && questionId && enabled
    ),
  });

  return {
    reference: query.data ?? null,
    isLoading:
      authLoading ||
      (Boolean(isAuthenticated && userId && questionId && enabled) &&
        query.isLoading),
    error: query.error ?? null,
    refetch: query.refetch,
  };
}
