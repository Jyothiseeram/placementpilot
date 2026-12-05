import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "../lib/queryClient.js";
import { useUiStore } from "../stores/uiStore.js";
import { AuthContext } from "../hooks/useAuth.js";
import ToastProvider from "../components/ui/Toast.jsx";
import ErrorBoundary from "../components/common/ErrorBoundary.jsx";

/**
 * Placeholder AuthProvider (wired to Supabase Auth in Phase 3).
 */
export function AuthProvider({ children }) {
  const value = {
    user: null,
    profile: null,
    isAuthenticated: false,
    isLoading: false,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Top-level application providers: ErrorBoundary, TanStack Query, AuthProvider, and Toaster.
 */
export function AppProviders({ children }) {
  const theme = useUiStore((s) => s.theme);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          {children}
          <ToastProvider theme={theme} />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default AppProviders;
