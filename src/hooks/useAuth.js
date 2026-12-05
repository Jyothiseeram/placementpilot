import { createContext, useContext } from "react";

export const AuthContext = createContext({
  user: null,
  profile: null,
  isAuthenticated: false,
  isLoading: false,
});

/**
 * Returns the current authentication context state.
 */
export function useAuth() {
  return useContext(AuthContext);
}
