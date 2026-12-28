import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createCompanyApplication,
  deleteCompanyApplication,
  fetchCompanyApplicationDetail,
  fetchCompanyApplicationsList,
  generateOrRegenerateApplicationRoadmap,
  previewRoadmapRegeneration,
  reorderApplicationRounds,
  runApplicationAnalysis,
  updateApplicationStatus,
  updateApplicationTopicProgress,
  updateCompanyApplication,
} from "../services/companyApplicationsService.js";
import { syncGlobalProgressAcrossApplications } from "../services/progressSyncService.js";
import { queryKeys } from "../shared/constants/queryKeys.js";
import { toAppError } from "../shared/errors.js";
import { useAuth } from "./useAuth.js";

/**
 * Fetches and manages the student's Company Applications dashboard list.
 */
export function useCompanyApplications() {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading, authError } = useAuth();
  const userId = user?.id ?? null;

  const listQuery = useQuery({
    queryKey: queryKeys.companies.list(userId || "anonymous"),
    queryFn: () => fetchCompanyApplicationsList(userId),
    enabled: Boolean(!authLoading && isAuthenticated && userId && !authError),
  });

  const refetchApplications = useCallback(() => {
    if (listQuery.isFetching) {
      return Promise.resolve();
    }
    return listQuery.refetch();
  }, [listQuery]);

  async function invalidateCompaniesAndDashboard() {
    if (!userId) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.companies.all }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.dashboard.summary(userId),
      }),
    ]);
  }

  const createMutation = useMutation({
    mutationFn: (formValues) => createCompanyApplication(userId, formValues),
    onSuccess: invalidateCompaniesAndDashboard,
  });

  const updateMutation = useMutation({
    mutationFn: ({ applicationId, values }) =>
      updateCompanyApplication(userId, applicationId, values),
    onSuccess: invalidateCompaniesAndDashboard,
  });

  const deleteMutation = useMutation({
    mutationFn: (applicationId) => deleteCompanyApplication(userId, applicationId),
    onSuccess: invalidateCompaniesAndDashboard,
  });

  const statusMutation = useMutation({
    mutationFn: ({ applicationId, status }) =>
      updateApplicationStatus(userId, applicationId, status),
    onSuccess: invalidateCompaniesAndDashboard,
  });

  const analyzeMutation = useMutation({
    mutationFn: ({ applicationId, reviewedAnalysis }) =>
      runApplicationAnalysis(userId, applicationId, { reviewedAnalysis }),
    onSuccess: invalidateCompaniesAndDashboard,
  });

  const generateRoadmapMutation = useMutation({
    mutationFn: ({ applicationId, confirmRegenerate = true }) =>
      generateOrRegenerateApplicationRoadmap(userId, applicationId, {
        confirmRegenerate,
      }),
    onSuccess: invalidateCompaniesAndDashboard,
  });

  const syncMutation = useMutation({
    mutationFn: () =>
      syncGlobalProgressAcrossApplications(userId, { triggerSource: "manual" }),
    onSuccess: invalidateCompaniesAndDashboard,
  });

  const normalizedError = authError
    ? toAppError(authError)
    : listQuery.error
      ? toAppError(listQuery.error, "Unable to load company applications.")
      : null;

  return {
    overview: listQuery.data?.overview ?? {
      totalApplications: 0,
      preparingCount: 0,
      upcomingRoundsCount: 0,
      completedRoadmapsCount: 0,
      coverageEligibleCount: 0,
      averagePreparationCoverage: 0,
    },
    applications: listQuery.data?.applications ?? [],
    isLoading:
      authLoading ||
      (Boolean(isAuthenticated && userId && !authError) && listQuery.isLoading),
    isFetching: listQuery.isFetching,
    isRetrying: Boolean(normalizedError && listQuery.isFetching),
    error: normalizedError,
    refetch: refetchApplications,
    createApplication: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateApplication: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteApplication: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
    updateStatus: statusMutation.mutateAsync,
    analyzeApplication: analyzeMutation.mutateAsync,
    isAnalyzing: analyzeMutation.isPending,
    generateRoadmap: generateRoadmapMutation.mutateAsync,
    isGeneratingRoadmap: generateRoadmapMutation.isPending,
    syncProgress: syncMutation.mutateAsync,
    isSyncing: syncMutation.isPending,
  };
}

/**
 * Fetches and mutates a single Company Application workspace (/app/companies/:slug).
 * @param {string} applicationId
 */
export function useCompanyApplicationDetail(applicationId) {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading, authError } = useAuth();
  const userId = user?.id ?? null;

  const detailQuery = useQuery({
    queryKey: queryKeys.companies.detail(
      userId || "anonymous",
      applicationId || ""
    ),
    queryFn: () => fetchCompanyApplicationDetail(userId, applicationId),
    enabled: Boolean(
      !authLoading && isAuthenticated && userId && applicationId && !authError
    ),
  });

  const refetchDetail = useCallback(() => {
    if (detailQuery.isFetching) {
      return Promise.resolve();
    }
    return detailQuery.refetch();
  }, [detailQuery]);

  async function invalidateAll() {
    if (!userId) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.companies.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.interview.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.dashboard.summary(userId),
      }),
    ]);
  }

  const updateAppMutation = useMutation({
    mutationFn: (values) =>
      updateCompanyApplication(userId, applicationId, values),
    onSuccess: invalidateAll,
  });

  const statusMutation = useMutation({
    mutationFn: (nextStatus) =>
      updateApplicationStatus(userId, applicationId, nextStatus),
    onSuccess: invalidateAll,
  });

  const analyzeMutation = useMutation({
    mutationFn: ({ reviewedAnalysis } = {}) =>
      runApplicationAnalysis(userId, applicationId, { reviewedAnalysis }),
    onSuccess: invalidateAll,
  });

  const previewRegenMutation = useMutation({
    mutationFn: () => previewRoadmapRegeneration(userId, applicationId),
  });

  const generateRoadmapMutation = useMutation({
    mutationFn: ({ confirmRegenerate = false } = {}) =>
      generateOrRegenerateApplicationRoadmap(userId, applicationId, {
        confirmRegenerate,
      }),
    onSuccess: invalidateAll,
  });

  const topicProgressMutation = useMutation({
    mutationFn: (payload) =>
      updateApplicationTopicProgress(userId, {
        applicationId,
        ...payload,
      }),
    onSuccess: invalidateAll,
  });

  const reorderRoundsMutation = useMutation({
    mutationFn: (orderedRoundIds) =>
      reorderApplicationRounds(userId, applicationId, orderedRoundIds),
    onSuccess: invalidateAll,
  });

  const syncMutation = useMutation({
    mutationFn: () =>
      syncGlobalProgressAcrossApplications(userId, {
        triggerSource: "detail_sync",
      }),
    onSuccess: invalidateAll,
  });

  const normalizedError = authError
    ? toAppError(authError)
    : detailQuery.error
      ? toAppError(detailQuery.error, "Unable to load company application details.")
      : null;

  return {
    detail: detailQuery.data ?? null,
    isLoading:
      authLoading ||
      (Boolean(isAuthenticated && userId && applicationId && !authError) &&
        detailQuery.isLoading),
    isFetching: detailQuery.isFetching,
    isRetrying: Boolean(normalizedError && detailQuery.isFetching),
    error: normalizedError,
    refetch: refetchDetail,
    updateApplication: updateAppMutation.mutateAsync,
    isUpdating: updateAppMutation.isPending,
    updateStatus: statusMutation.mutateAsync,
    isUpdatingStatus: statusMutation.isPending,
    analyzeApplication: analyzeMutation.mutateAsync,
    isAnalyzing: analyzeMutation.isPending,
    previewRegeneration: previewRegenMutation.mutateAsync,
    isPreviewingRegen: previewRegenMutation.isPending,
    generateRoadmap: generateRoadmapMutation.mutateAsync,
    isGeneratingRoadmap: generateRoadmapMutation.isPending,
    updateTopicProgress: topicProgressMutation.mutateAsync,
    pendingTopicId: topicProgressMutation.isPending
      ? topicProgressMutation.variables?.topicId ?? null
      : null,
    reorderRounds: reorderRoundsMutation.mutateAsync,
    isReorderingRounds: reorderRoundsMutation.isPending,
    syncProgress: syncMutation.mutateAsync,
    isSyncing: syncMutation.isPending,
  };
}
