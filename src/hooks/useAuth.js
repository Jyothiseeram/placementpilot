import { createContext, useContext } from "react";

export const AuthContext = createContext({
  session: null,
  user: null,
  profile: null,
  isAuthenticated: false,
  isAdmin: false,
  isEmailVerified: false,
  isRecoverySession: false,
  isLoading: false,
  isProfileLoading: false,
  sessionExpired: false,
  authEvent: null,
  authError: null,
  signOut: async () => {},
  refreshProfile: async () => null,
  updateProfile: async () => null,
  clearSessionExpired: () => {},
});

/**
 * Returns the current authentication context state.
 */
export function useAuth() {
  return useContext(AuthContext);
}
