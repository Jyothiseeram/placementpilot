import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchStudentProfileBundle,
  fetchStudentTechnicalSkills,
  removeStudentTechnicalSkill,
  saveStudentOnboarding,
  saveStudentTechnicalSkill,
  updateStudentProfileDetails,
  upsertStudentPreferences,
} from "../services/profileService.js";
import { safeSyncGlobalProgress } from "../services/progressSyncService.js";
import { queryKeys } from "../shared/constants/queryKeys.js";
import { useAuth } from "./useAuth.js";

/**
 * Manages fetching and updating the authenticated student's profile and study preferences,
 * keeping AuthContext and StudentDashboard caches synchronized.
 */
export function useStudentProfile() {
  const queryClient = useQueryClient();
  const {
    user,
    profile: authProfile,
    isAuthenticated,
    isLoading: authLoading,
    refreshProfile,
  } = useAuth();

  const userId = user?.id ?? null;

  const bundleQuery = useQuery({
    queryKey: queryKeys.auth.preferences(userId || "anonymous"),
    queryFn: () => fetchStudentProfileBundle(userId),
    enabled: Boolean(!authLoading && isAuthenticated && userId),
  });

  async function syncCaches(updatedProfile, updatedPreferences) {
    if (!userId) return;

    queryClient.setQueryData(
      queryKeys.auth.preferences(userId),
      (previous) => ({
        user: previous?.user ?? user,
        profile: updatedProfile ?? previous?.profile ?? authProfile ?? null,
        preferences:
          updatedPreferences !== undefined
            ? updatedPreferences
            : previous?.preferences ?? null,
      })
    );

    if (updatedProfile) {
      queryClient.setQueryData(queryKeys.auth.profile(userId), updatedProfile);
    }

    await Promise.all([
      refreshProfile(),
      queryClient.invalidateQueries({
        queryKey: queryKeys.dashboard.summary(userId),
      }),
      safeSyncGlobalProgress(userId, "student_profile"),
      queryClient.invalidateQueries({ queryKey: queryKeys.companies.all }),
    ]);
  }

  const updateProfileMutation = useMutation({
    mutationFn: (values) => updateStudentProfileDetails(userId, values),
    onSuccess: async (updatedProfile) => {
      await syncCaches(updatedProfile, undefined);
    },
  });

  const upsertPreferencesMutation = useMutation({
    mutationFn: (values) => upsertStudentPreferences(userId, values),
    onSuccess: async (updatedPreferences) => {
      await syncCaches(undefined, updatedPreferences);
    },
  });

  const completeOnboardingMutation = useMutation({
    mutationFn: (payload) => saveStudentOnboarding(userId, payload),
    onSuccess: async ({ profile, preferences }) => {
      await syncCaches(profile, preferences);
    },
  });

  const profile = bundleQuery.data?.profile ?? authProfile ?? null;
  const preferences = bundleQuery.data?.preferences ?? null;

  return {
    user,
    profile,
    preferences,
    isLoading:
      authLoading || (Boolean(isAuthenticated && userId) && bundleQuery.isLoading),
    isFetching: bundleQuery.isFetching,
    error: bundleQuery.error ?? null,
    refetch: bundleQuery.refetch,
    saveProfile: updateProfileMutation.mutateAsync,
    isSavingProfile: updateProfileMutation.isPending,
    savePreferences: upsertPreferencesMutation.mutateAsync,
    isSavingPreferences: upsertPreferencesMutation.isPending,
    completeOnboarding: completeOnboardingMutation.mutateAsync,
    isCompletingOnboarding: completeOnboardingMutation.isPending,
  };
}

/**
 * Fetches and manages the student's self-declared and verified technical skills,
 * synchronizing changes into company skill gap assessments.
 */
export function useStudentTechnicalSkills() {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: queryKeys.auth.skills(userId || "anonymous"),
    queryFn: () => fetchStudentTechnicalSkills(userId),
    enabled: Boolean(!authLoading && isAuthenticated && userId),
  });

  async function syncAfterSkillChange() {
    if (!userId) return;
    await safeSyncGlobalProgress(userId, "student_profile");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.skills(userId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary(userId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.companies.all }),
    ]);
  }

  const saveSkillMutation = useMutation({
    mutationFn: (payload) => saveStudentTechnicalSkill(userId, payload),
    onSuccess: syncAfterSkillChange,
  });

  const removeSkillMutation = useMutation({
    mutationFn: (payload) => removeStudentTechnicalSkill(userId, payload),
    onSuccess: syncAfterSkillChange,
  });

  return {
    catalog: query.data?.catalog ?? [],
    skills: query.data?.skills ?? [],
    isLoading: query.isLoading,
    error: query.error ?? null,
    refetch: query.refetch,
    saveSkill: saveSkillMutation.mutateAsync,
    isSavingSkill: saveSkillMutation.isPending,
    removeSkill: removeSkillMutation.mutateAsync,
    isRemovingSkill: removeSkillMutation.isPending,
  };
}

export default useStudentProfile;
