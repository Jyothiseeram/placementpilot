import { useQuery } from "@tanstack/react-query";
import { fetchStudentDashboard } from "../services/dashboardService.js";
import { queryKeys } from "../shared/constants/queryKeys.js";
import { useAuth } from "./useAuth.js";

/**
 * Fetches and caches the authenticated student's personalized dashboard summary.
 */
export function useDashboard() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const query = useQuery({
    queryKey: queryKeys.dashboard.summary(userId || "anonymous"),
    queryFn: () => fetchStudentDashboard(userId),
    enabled: Boolean(!authLoading && isAuthenticated && userId),
  });

  return {
    data: query.data ?? null,
    isLoading: authLoading || (Boolean(isAuthenticated && userId) && query.isLoading),
    isFetching: query.isFetching,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}

export default useDashboard;
