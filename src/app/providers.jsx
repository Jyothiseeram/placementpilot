import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "../lib/queryClient.js";
import { useUiStore } from "../stores/uiStore.js";
import { AuthContext } from "../hooks/useAuth.js";
import {
  getSupabaseConfigError,
  initializeSupabase,
  isSupabaseConfigured,
} from "../services/supabase.js";
import { hasSupabaseClient } from "../shared/supabaseRegistry.js";
import { queryKeys } from "../shared/constants/queryKeys.js";
import { toAppError } from "../shared/errors.js";
import {
  fetchProfile,
  getSession,
  isSessionExpired,
  refreshSession,
  signOut as authSignOut,
  subscribeToAuthState,
  updateProfile as authUpdateProfile,
} from "../shared/services/authService.js";
import ToastProvider from "../components/ui/Toast.jsx";
import ErrorBoundary from "../components/common/ErrorBoundary.jsx";

/**
 * Real Supabase AuthProvider managing session persistence, expiry recovery,
 * recovery-link state, and profile synchronization.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [isRecoverySession, setIsRecoverySession] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [authEvent, setAuthEvent] = useState(null);
  const [authError, setAuthError] = useState(null);
  const profileReqRef = useRef(0);
  const wasAuthenticatedRef = useRef(false);
  const manualSignOutRef = useRef(false);

  const loadProfileForSession = useCallback(async (nextSession) => {
    const reqId = ++profileReqRef.current;
    const userId = nextSession?.user?.id;

    if (!userId) {
      setProfile(null);
      setIsProfileLoading(false);
      return null;
    }

    setIsProfileLoading(true);
    try {
      const nextProfile = await fetchProfile(userId);
      if (profileReqRef.current === reqId) {
        setProfile(nextProfile);
        if (nextProfile) {
          queryClient.setQueryData(queryKeys.auth.profile(userId), nextProfile);
        }
      }
      return nextProfile;
    } catch {
      if (profileReqRef.current === reqId) {
        setProfile(null);
      }
      return null;
    } finally {
      if (profileReqRef.current === reqId) {
        setIsProfileLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};

    async function initAuth() {
      try {
        if (!hasSupabaseClient()) {
          if (isSupabaseConfigured) {
            initializeSupabase();
          } else {
            const configError = getSupabaseConfigError();
            if (configError) {
              throw configError;
            }
          }
        }

        unsubscribe = subscribeToAuthState((event, nextSession) => {
          if (!active) return;
          setAuthEvent(event);
          setAuthError(null);

          if (event === "PASSWORD_RECOVERY") {
            setIsRecoverySession(true);
          } else if (event === "SIGNED_OUT" || event === "USER_UPDATED") {
            setIsRecoverySession(false);
          }

          if (event === "SIGNED_OUT" || !nextSession?.user) {
            if (wasAuthenticatedRef.current && !manualSignOutRef.current) {
              setSessionExpired(true);
            }
            wasAuthenticatedRef.current = false;
            manualSignOutRef.current = false;
            setSession(null);
            setProfile(null);
            setIsProfileLoading(false);
            queryClient.clear();
            return;
          }

          wasAuthenticatedRef.current = true;
          setSessionExpired(false);
          setSession(nextSession);
          loadProfileForSession(nextSession);
        });

        let currentSession = await getSession();
        if (!active) return;

        if (currentSession && isSessionExpired(currentSession)) {
          try {
            currentSession = await refreshSession();
          } catch {
            currentSession = null;
            if (active) {
              setSessionExpired(true);
            }
          }
          if (!active) return;
          if (!currentSession) {
            setSession(null);
            setProfile(null);
            queryClient.clear();
            return;
          }
        }

        if (currentSession?.user) {
          wasAuthenticatedRef.current = true;
          setSessionExpired(false);
        }
        setSession(currentSession ?? null);
        await loadProfileForSession(currentSession ?? null);
      } catch (err) {
        if (!active) return;
        setAuthError(toAppError(err));
        setSession(null);
        setProfile(null);
        setIsProfileLoading(false);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    initAuth();

    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadProfileForSession]);

  const handleSignOut = useCallback(async () => {
    manualSignOutRef.current = true;
    try {
      await authSignOut();
      profileReqRef.current += 1;
      wasAuthenticatedRef.current = false;
      setSession(null);
      setProfile(null);
      setIsProfileLoading(false);
      setIsRecoverySession(false);
      setSessionExpired(false);
      queryClient.clear();
    } catch (err) {
      manualSignOutRef.current = false;
      throw err;
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    return loadProfileForSession(session);
  }, [loadProfileForSession, session]);

  const handleUpdateProfile = useCallback(
    async (updates) => {
      const userId = session?.user?.id;
      const updated = await authUpdateProfile(userId, updates);
      setProfile(updated);
      queryClient.setQueryData(queryKeys.auth.profile(userId), updated);
      return updated;
    },
    [session?.user?.id]
  );

  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false);
  }, []);

  const user = session?.user ?? null;
  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      isAuthenticated: Boolean(user),
      isAdmin: Boolean(profile?.role === "admin" && profile?.is_active !== false),
      isEmailVerified: Boolean(user?.email_confirmed_at),
      isRecoverySession,
      isLoading,
      isProfileLoading,
      sessionExpired,
      authEvent,
      authError,
      signOut: handleSignOut,
      refreshProfile,
      updateProfile: handleUpdateProfile,
      clearSessionExpired,
    }),
    [
      session,
      user,
      profile,
      isRecoverySession,
      isLoading,
      isProfileLoading,
      sessionExpired,
      authEvent,
      authError,
      handleSignOut,
      refreshProfile,
      handleUpdateProfile,
      clearSessionExpired,
    ]
  );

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
