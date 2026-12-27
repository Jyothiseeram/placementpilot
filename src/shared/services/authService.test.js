import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetSupabaseClient,
  setSupabaseClient,
} from "../supabaseRegistry.js";
import {
  clearPendingAuthExchanges,
  exchangeAuthCode,
  fetchProfile,
  getSession,
  isSessionExpired,
  mapAuthError,
  refreshSession,
  requestPasswordReset,
  resendVerificationEmail,
  signInWithPassword,
  signOut,
  signUpWithPassword,
  subscribeToAuthState,
  updatePassword,
  updateProfile,
  verifyAuthOtp,
} from "./authService.js";

function createMockSupabase() {
  return {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      updateUser: vi.fn(),
      resend: vi.fn(),
      exchangeCodeForSession: vi.fn(),
      verifyOtp: vi.fn(),
      signOut: vi.fn(),
      getSession: vi.fn(),
      refreshSession: vi.fn(),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(),
        })),
      })),
    })),
  };
}

describe("authService", () => {
  let mockClient;

  beforeEach(() => {
    clearPendingAuthExchanges();
    mockClient = createMockSupabase();
    setSupabaseClient(mockClient);
  });

  afterEach(() => {
    clearPendingAuthExchanges();
    resetSupabaseClient();
    vi.restoreAllMocks();
  });

  it("maps Supabase auth errors to normalized AppError codes", () => {
    expect(
      mapAuthError({ message: "Invalid login credentials", status: 400 }).code
    ).toBe("INVALID_CREDENTIALS");
    expect(
      mapAuthError({ message: "Email not confirmed", code: "email_not_confirmed" })
        .code
    ).toBe("EMAIL_NOT_CONFIRMED");
    expect(
      mapAuthError({ message: "User already registered", status: 422 }).code
    ).toBe("USER_ALREADY_EXISTS");
    expect(
      mapAuthError({ message: "For security purposes, rate limit exceeded", status: 429 })
        .code
    ).toBe("RATE_LIMITED");
    expect(
      mapAuthError({ message: "New password should be different", code: "same_password" })
        .code
    ).toBe("SAME_PASSWORD");
    expect(
      mapAuthError({ message: "Token has expired", code: "otp_expired" }).code
    ).toBe("TOKEN_EXPIRED_OR_INVALID");
  });

  it("signs in with trimmed email and throws mapped error on failure", async () => {
    mockClient.auth.signInWithPassword.mockResolvedValueOnce({
      data: { user: { id: "u1" }, session: { access_token: "tok" } },
      error: null,
    });

    const result = await signInWithPassword({
      email: "  student@example.edu ",
      password: "Password1!",
    });
    expect(mockClient.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "student@example.edu",
      password: "Password1!",
    });
    expect(result.user.id).toBe("u1");

    mockClient.auth.signInWithPassword.mockResolvedValueOnce({
      data: null,
      error: { message: "Invalid login credentials", status: 400 },
    });
    await expect(
      signInWithPassword({ email: "a@b.com", password: "wrong" })
    ).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
  });

  it("signs up with student metadata (never sending role) and detects confirmation/repeat states", async () => {
    mockClient.auth.signUp.mockResolvedValueOnce({
      data: {
        user: { id: "u2", identities: [{ id: "id-1" }] },
        session: null,
      },
      error: null,
    });

    const result = await signUpWithPassword({
      fullName: "  Aarav Sharma ",
      email: " aarav@example.edu ",
      password: "Password1!",
      collegeName: " NIT Surathkal ",
      graduationYear: "2027",
      emailRedirectTo: "http://localhost:5173/auth/callback",
    });

    expect(mockClient.auth.signUp).toHaveBeenCalledWith({
      email: "aarav@example.edu",
      password: "Password1!",
      options: {
        emailRedirectTo: "http://localhost:5173/auth/callback",
        data: {
          full_name: "Aarav Sharma",
          college_name: "NIT Surathkal",
          graduation_year: "2027",
        },
      },
    });
    expect(result.requiresEmailConfirmation).toBe(true);
    expect(result.isExistingUnconfirmedOrObfuscated).toBe(false);

    mockClient.auth.signUp.mockResolvedValueOnce({
      data: {
        user: { id: "u3", identities: [] },
        session: null,
      },
      error: null,
    });
    const repeat = await signUpWithPassword({
      fullName: "Aarav Sharma",
      email: "aarav@example.edu",
      password: "Password1!",
    });
    expect(repeat.isExistingUnconfirmedOrObfuscated).toBe(true);
  });

  it("handles password reset, password update, resend, callback exchange, session, signout, and profile fallback", async () => {
    mockClient.auth.resetPasswordForEmail.mockResolvedValueOnce({ error: null });
    await requestPasswordReset({
      email: " user@example.edu ",
      redirectTo: "http://localhost:5173/reset-password",
    });
    expect(mockClient.auth.resetPasswordForEmail).toHaveBeenCalledWith(
      "user@example.edu",
      { redirectTo: "http://localhost:5173/reset-password" }
    );

    mockClient.auth.updateUser.mockResolvedValueOnce({
      data: { user: { id: "u1" } },
      error: null,
    });
    await expect(updatePassword({ password: "NewPass#123" })).resolves.toEqual({
      user: { id: "u1" },
    });

    mockClient.auth.resend.mockResolvedValueOnce({ error: null });
    await resendVerificationEmail({
      email: " user@example.edu ",
      emailRedirectTo: "http://localhost:5173/auth/callback",
    });
    expect(mockClient.auth.resend).toHaveBeenCalledWith({
      type: "signup",
      email: "user@example.edu",
      options: { emailRedirectTo: "http://localhost:5173/auth/callback" },
    });

    mockClient.auth.exchangeCodeForSession.mockResolvedValueOnce({
      data: { user: { id: "u1" }, session: { access_token: "abc" } },
      error: null,
    });
    await expect(exchangeAuthCode("pkce-code")).resolves.toMatchObject({
      user: { id: "u1" },
    });

    mockClient.auth.verifyOtp.mockResolvedValueOnce({
      data: { user: { id: "u1" }, session: { access_token: "abc" } },
      error: null,
    });
    await expect(
      verifyAuthOtp({ tokenHash: "hash", type: "signup" })
    ).resolves.toMatchObject({ user: { id: "u1" } });

    mockClient.auth.getSession.mockResolvedValueOnce({
      data: { session: { user: { id: "u1" } } },
      error: null,
    });
    await expect(getSession()).resolves.toMatchObject({ user: { id: "u1" } });

    const maybeSingleMock = vi
      .fn()
      .mockResolvedValueOnce({ data: null, error: { message: "relation missing" } });
    mockClient.from.mockReturnValueOnce({
      select: () => ({ eq: () => ({ maybeSingle: maybeSingleMock }) }),
    });
    await expect(fetchProfile("u1")).resolves.toBeNull();

    const unsubscribe = subscribeToAuthState(vi.fn());
    expect(typeof unsubscribe).toBe("function");
    unsubscribe();

    mockClient.auth.signOut.mockResolvedValueOnce({ error: null });
    await expect(signOut()).resolves.toBeUndefined();
  });

  it("deduplicates concurrent PKCE code exchanges for StrictMode safety", async () => {
    mockClient.auth.exchangeCodeForSession.mockResolvedValueOnce({
      data: { user: { id: "u1" }, session: { access_token: "tok" } },
      error: null,
    });

    const [first, second] = await Promise.all([
      exchangeAuthCode("same-code"),
      exchangeAuthCode("same-code"),
    ]);

    expect(mockClient.auth.exchangeCodeForSession).toHaveBeenCalledTimes(1);
    expect(first.user.id).toBe("u1");
    expect(second.user.id).toBe("u1");
  });

  it("detects expired sessions and refreshes session tokens", async () => {
    const now = Math.floor(Date.now() / 1000);
    expect(isSessionExpired(null)).toBe(false);
    expect(isSessionExpired({ expires_at: now + 300 })).toBe(false);
    expect(isSessionExpired({ expires_at: now - 5 })).toBe(true);

    mockClient.auth.refreshSession.mockResolvedValueOnce({
      data: { session: { access_token: "new-tok", expires_at: now + 3600 } },
      error: null,
    });
    await expect(refreshSession()).resolves.toMatchObject({
      access_token: "new-tok",
    });

    mockClient.auth.refreshSession.mockResolvedValueOnce({
      data: { session: null },
      error: { message: "Invalid Refresh Token", status: 400 },
    });
    await expect(refreshSession()).rejects.toMatchObject({
      code: "SESSION_EXPIRED",
    });
  });

  it("updates only whitelisted mutable profile fields and ignores privileged keys", async () => {
    const singleMock = vi.fn().mockResolvedValueOnce({
      data: {
        id: "u1",
        full_name: "Updated Student",
        college_name: "NIT Test",
        graduation_year: 2027,
        role: "student",
        branch: "CSE",
        avatar_url: null,
        is_active: true,
      },
      error: null,
    });
    const selectMock = vi.fn(() => ({ single: singleMock }));
    const eqMock = vi.fn(() => ({ select: selectMock }));
    const updateMock = vi.fn(() => ({ eq: eqMock }));
    mockClient.from.mockReturnValueOnce({ update: updateMock });

    const updated = await updateProfile("u1", {
      full_name: "  Updated Student ",
      college_name: " NIT Test ",
      graduation_year: "2027",
      branch: " CSE ",
      avatar_url: "   ",
      role: "admin",
      is_active: false,
    });

    expect(mockClient.from).toHaveBeenCalledWith("profiles");
    expect(updateMock).toHaveBeenCalledWith({
      full_name: "Updated Student",
      college_name: "NIT Test",
      graduation_year: 2027,
      branch: "CSE",
      avatar_url: null,
    });
    expect(eqMock).toHaveBeenCalledWith("id", "u1");
    expect(updated.role).toBe("student");
  });

  it("blocks auth service execution before a Supabase client is registered", async () => {
    resetSupabaseClient();

    await expect(
      signInWithPassword({ email: "student@example.edu", password: "Password1!" })
    ).rejects.toThrow(/Supabase client is not registered/i);
    await expect(getSession()).rejects.toThrow(
      /Supabase client is not registered/i
    );
    await expect(signOut()).rejects.toThrow(
      /Supabase client is not registered/i
    );
    expect(() => subscribeToAuthState(vi.fn())).toThrow(
      /Supabase client is not registered/i
    );
  });
});
