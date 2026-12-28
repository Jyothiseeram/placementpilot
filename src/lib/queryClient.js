import { QueryClient } from "@tanstack/react-query";
import { isNonRetryableQueryError } from "../shared/errors.js";

/**
 * Shared TanStack Query client configuration for the web app.
 * Prevents infinite retry loops and avoids retrying non-transient/auth/config errors.
 * @returns {QueryClient}
 */
export function createAppQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 2,
        gcTime: 1000 * 60 * 10,
        retry: (failureCount, error) => {
          if (failureCount >= 1) return false;
          return !isNonRetryableQueryError(error);
        },
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

export const queryClient = createAppQueryClient();
