import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "../hooks/useAuth.js";
import {
  resetSupabaseClient,
  setSupabaseClient,
} from "../shared/supabaseRegistry.js";
import { AuthProvider } from "./providers.jsx";

function AuthConsumer() {
  const {
    isAuthenticated,
    isAdmin,
    isEmailVerified,
    isRecoverySession,
    isLoading,
    sessionExpired,
    user,
    profile,
    signOut,
    updateProfile,
  } = useAuth();
  return (
    <div>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="auth">{String(isAuthenticated)}</span>
      <span data-testid="admin">{String(isAdmin)}</span>
      <span data-testid="verified">{String(isEmailVerified)}</span>
      <span data-testid="recovery">{String(isRecoverySession)}</span>
      <span data-testid="expired">{String(sessionExpired)}</span>
      <span data-testid="email">{user?.email || "none"}</span>
      <span data-testid="fullname">{profile?.full_name || "none"}</span>
      <button type="button" onClick={() => signOut()}>
        Trigger SignOut
      </button>
      <button
        type="button"
        onClick={() => updateProfile({ full_name: "Synced Name" })}
      >
        Sync Profile
      </button>
    </div>
  );
}

describe("AuthProvider", () => {
  let authStateHandler;
  let mockClient;

  beforeEach(() => {
    authStateHandler = null;
    mockClient = {
      auth: {
        getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
        refreshSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
        onAuthStateChange: vi.fn((cb) => {
          authStateHandler = cb;
          return { data: { subscription: { unsubscribe: vi.fn() } } };
        }),
        signOut: vi.fn().mockResolvedValue({ error: null }),
      },
      from: vi.fn(() => ({
        select: () => ({
          eq: () => ({
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          }),
        }),
        update: () => ({
          eq: () => ({
            select: () => ({
              single: vi.fn().mockResolvedValue({
                data: { id: "u1", full_name: "Synced Name", role: "student", is_active: true },
                error: null,
              }),
            }),
          }),
        }),
      })),
    };
    setSupabaseClient(mockClient);
  });

  afterEach(() => {
    resetSupabaseClient();
    vi.restoreAllMocks();
  });

  it("loads session, detects unexpected expiry vs manual signOut, and syncs profile", async () => {
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("auth")).toHaveTextContent("false");
    expect(screen.getByTestId("expired")).toHaveTextContent("false");

    await act(async () => {
      authStateHandler("PASSWORD_RECOVERY", {
        user: { id: "u1", email: "user@example.edu", email_confirmed_at: "2026-12-16" },
      });
    });

    expect(screen.getByTestId("auth")).toHaveTextContent("true");
    expect(screen.getByTestId("verified")).toHaveTextContent("true");
    expect(screen.getByTestId("recovery")).toHaveTextContent("true");
    expect(screen.getByTestId("email")).toHaveTextContent("user@example.edu");

    // Profile update syncs into AuthContext
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Sync Profile" }));
    });
    expect(screen.getByTestId("fullname")).toHaveTextContent("Synced Name");

    // Unexpected SIGNED_OUT while authenticated marks sessionExpired = true
    await act(async () => {
      authStateHandler("SIGNED_OUT", null);
    });
    expect(screen.getByTestId("auth")).toHaveTextContent("false");
    expect(screen.getByTestId("recovery")).toHaveTextContent("false");
    expect(screen.getByTestId("expired")).toHaveTextContent("true");

    // Re-authenticate then perform manual signOut -> sessionExpired stays false
    await act(async () => {
      authStateHandler("SIGNED_IN", {
        user: { id: "u1", email: "user@example.edu", email_confirmed_at: "2026-12-16" },
      });
    });
    expect(screen.getByTestId("expired")).toHaveTextContent("false");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Trigger SignOut" }));
    });
    expect(screen.getByTestId("auth")).toHaveTextContent("false");
    expect(screen.getByTestId("expired")).toHaveTextContent("false");
  });

  it("refreshes an expired stored session on boot and flags expiry if refresh fails", async () => {
    const expiredAt = Math.floor(Date.now() / 1000) - 60;
    mockClient.auth.getSession.mockResolvedValueOnce({
      data: {
        session: {
          access_token: "old",
          expires_at: expiredAt,
          user: { id: "u1", email: "user@example.edu" },
        },
      },
      error: null,
    });
    mockClient.auth.refreshSession.mockResolvedValueOnce({
      data: { session: null },
      error: { message: "Refresh token expired", status: 401 },
    });

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(mockClient.auth.refreshSession).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("auth")).toHaveTextContent("false");
    expect(screen.getByTestId("expired")).toHaveTextContent("true");
  });
});
