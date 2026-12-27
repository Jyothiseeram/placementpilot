import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../hooks/useAuth.js";
import * as authService from "../../shared/services/authService.js";
import AuthCallback from "./AuthCallback.jsx";
import CheckEmail from "./CheckEmail.jsx";
import ForgotPassword from "./ForgotPassword.jsx";
import Login from "./Login.jsx";
import ResetPassword from "./ResetPassword.jsx";
import Signup from "./Signup.jsx";

vi.mock("../../shared/services/authService.js", async () => {
  const actual = await vi.importActual("../../shared/services/authService.js");
  return {
    ...actual,
    signInWithPassword: vi.fn(),
    signUpWithPassword: vi.fn(),
    requestPasswordReset: vi.fn(),
    updatePassword: vi.fn(),
    resendVerificationEmail: vi.fn(),
    exchangeAuthCode: vi.fn(),
    verifyAuthOtp: vi.fn(),
    getSession: vi.fn(),
  };
});

function renderWithAuth(ui, { route = "/", authValue = {} } = {}) {
  const defaultAuth = {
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
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
    updateProfile: vi.fn(),
    clearSessionExpired: vi.fn(),
    ...authValue,
  };

  return render(
    <AuthContext.Provider value={defaultAuth}>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Signup />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/check-email" element={<CheckEmail />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/app/dashboard" element={<div>Student Dashboard Page</div>} />
          <Route path="*" element={ui} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe("Phase 4 Authentication Interfaces", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  describe("Login", () => {
    it("validates fields, toggles password visibility, and shows loading + unverified error", async () => {
      renderWithAuth(<Login />, { route: "/login" });

      const passwordInput = screen.getByLabelText("Password");
      const toggle = screen.getByRole("button", { name: "Show password" });

      expect(passwordInput).toHaveAttribute("type", "password");
      expect(toggle).toHaveAttribute("aria-pressed", "false");
      fireEvent.click(toggle);
      expect(passwordInput).toHaveAttribute("type", "text");
      expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute(
        "aria-pressed",
        "true"
      );

      // Empty submit validation
      fireEvent.click(screen.getByRole("button", { name: "Login" }));
      expect(
        screen.getByText("Please enter a valid email address.")
      ).toBeInTheDocument();
      expect(screen.getByText("Please enter your password.")).toBeInTheDocument();

      // Unverified email error displays link to Check Email
      authService.signInWithPassword.mockRejectedValueOnce({
        message:
          "Your email address is not verified yet. Please check your inbox or request a new verification link.",
        code: "EMAIL_NOT_CONFIRMED",
      });

      fireEvent.change(screen.getByLabelText("Email Address"), {
        target: { value: "student@example.edu" },
      });
      fireEvent.change(passwordInput, { target: { value: "StrongPass1!" } });
      fireEvent.click(screen.getByRole("button", { name: "Login" }));

      expect(
        await screen.findByRole("link", { name: /go to email verification/i })
      ).toHaveAttribute(
        "href",
        "/check-email?email=student%40example.edu&status=pending"
      );
    });

    it("shows loading state during sign-in, redirects on success, and never stores password in localStorage", async () => {
      let resolveLogin;
      authService.signInWithPassword.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveLogin = resolve;
          })
      );

      renderWithAuth(<Login />, { route: "/login" });

      fireEvent.change(screen.getByLabelText("Email Address"), {
        target: { value: "student@example.edu" },
      });
      fireEvent.change(screen.getByLabelText("Password"), {
        target: { value: "SecretPass#99" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Login" }));

      const loadingBtn = screen.getByRole("button", { name: /signing in/i });
      expect(loadingBtn).toBeDisabled();

      resolveLogin({ user: { id: "u1" }, session: { access_token: "tok" } });

      expect(
        await screen.findByText("Student Dashboard Page")
      ).toBeInTheDocument();
      expect(JSON.stringify(window.localStorage)).not.toContain("SecretPass#99");
    });

    it("displays session-expired and inactive-account notices passed via navigation state", () => {
      const first = renderWithAuth(<Login />, {
        route: { pathname: "/login", state: { sessionExpired: true } },
      });
      expect(
        screen.getByText(/your session has expired\. please log in again/i)
      ).toBeInTheDocument();
      first.unmount();

      renderWithAuth(<Login />, {
        route: { pathname: "/login", state: { inactiveAccount: true } },
      });
      expect(screen.getByRole("alert")).toHaveTextContent(
        /your account is inactive/i
      );
    });

    it("surfaces a clear configuration error instead of invoking auth when Supabase env vars are missing", () => {
      renderWithAuth(<Login />, {
        route: "/login",
        authValue: {
          authError: {
            code: "SUPABASE_NOT_CONFIGURED",
            message:
              "Authentication service is not configured. Missing VITE_SUPABASE_URL.",
          },
        },
      });

      expect(screen.getByRole("alert")).toHaveTextContent(
        /missing VITE_SUPABASE_URL/i
      );

      fireEvent.change(screen.getByLabelText("Email Address"), {
        target: { value: "student@example.edu" },
      });
      fireEvent.change(screen.getByLabelText("Password"), {
        target: { value: "StrongPass1!" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Login" }));

      expect(authService.signInWithPassword).not.toHaveBeenCalled();
    });
  });

  describe("Registration (Signup)", () => {
    it("validates all fields, shows live password strength, and redirects to check-email when confirmation is required", async () => {
      let resolveSignup;
      authService.signUpWithPassword.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSignup = resolve;
          })
      );

      renderWithAuth(<Signup />, { route: "/register" });

      const passwordInput = screen.getByLabelText("Password");
      const confirmInput = screen.getByLabelText("Confirm Password");

      fireEvent.click(screen.getByRole("button", { name: "Show password" }));
      expect(passwordInput).toHaveAttribute("type", "text");
      fireEvent.click(
        screen.getByRole("button", { name: "Show confirm password" })
      );
      expect(confirmInput).toHaveAttribute("type", "text");

      // Empty submit validation
      fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
      expect(screen.getByText("Please enter your full name.")).toBeInTheDocument();
      expect(
        screen.getByText("Please enter a valid email address.")
      ).toBeInTheDocument();
      expect(
        screen.getByText("Password must be at least 8 characters.")
      ).toBeInTheDocument();
      expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
      expect(
        screen.getByText("Please accept the Terms of Service and Privacy Policy.")
      ).toBeInTheDocument();

      // Password strength indicator transitions
      fireEvent.change(passwordInput, { target: { value: "abc" } });
      expect(screen.getByText("Weak")).toBeInTheDocument();

      fireEvent.change(passwordInput, { target: { value: "StrongPass#1" } });
      expect(screen.getByText("Strong")).toBeInTheDocument();

      // Mismatch check
      fireEvent.change(confirmInput, { target: { value: "Different#1" } });
      fireEvent.change(screen.getByLabelText("Full Name"), {
        target: { value: "Aarav Sharma" },
      });
      fireEvent.change(screen.getByLabelText("Email Address"), {
        target: { value: "aarav@example.edu" },
      });
      fireEvent.click(screen.getByRole("checkbox"));
      fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
      expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();

      // Fix confirm password & submit
      fireEvent.change(confirmInput, { target: { value: "StrongPass#1" } });
      fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

      expect(
        screen.getByRole("button", { name: /creating account/i })
      ).toBeDisabled();

      resolveSignup({
        user: { id: "u2", identities: [{ id: "id-1" }] },
        session: null,
        requiresEmailConfirmation: true,
        isExistingUnconfirmedOrObfuscated: false,
      });

      expect(
        await screen.findByRole("heading", {
          name: "Email Verification Status",
        })
      ).toBeInTheDocument();
      expect(
        screen.getByText(/verification pending for aarav@example\.edu/i)
      ).toBeInTheDocument();
      expect(JSON.stringify(window.localStorage)).not.toContain("StrongPass#1");
    });

    it("surfaces server error and obfuscated existing-account guidance", async () => {
      authService.signUpWithPassword.mockResolvedValueOnce({
        user: { id: "u3", identities: [] },
        session: null,
        requiresEmailConfirmation: true,
        isExistingUnconfirmedOrObfuscated: true,
      });

      renderWithAuth(<Signup />, { route: "/register" });
      fireEvent.change(screen.getByLabelText("Full Name"), {
        target: { value: "Aarav Sharma" },
      });
      fireEvent.change(screen.getByLabelText("Email Address"), {
        target: { value: "existing@example.edu" },
      });
      fireEvent.change(screen.getByLabelText("Password"), {
        target: { value: "StrongPass#1" },
      });
      fireEvent.change(screen.getByLabelText("Confirm Password"), {
        target: { value: "StrongPass#1" },
      });
      fireEvent.click(screen.getByRole("checkbox"));
      fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        /may already exist/i
      );
    });
  });

  describe("Forgot Password", () => {
    it("validates email, handles loading, and displays privacy-safe success or error", async () => {
      authService.requestPasswordReset.mockResolvedValueOnce(undefined);

      renderWithAuth(<ForgotPassword />, { route: "/forgot-password" });

      fireEvent.click(screen.getByRole("button", { name: "Send Reset Link" }));
      expect(
        screen.getByText("Please enter a valid email address.")
      ).toBeInTheDocument();

      fireEvent.change(screen.getByLabelText("Email Address"), {
        target: { value: "student@college.edu" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Send Reset Link" }));

      expect(await screen.findByRole("status")).toHaveTextContent(
        /if an account exists for student@college\.edu/i
      );

      authService.requestPasswordReset.mockRejectedValueOnce({
        message: "Too many requests in a short time. Please wait a moment.",
      });
      fireEvent.click(screen.getByRole("button", { name: "Send Reset Link" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(
        /too many requests/i
      );
    });
  });

  describe("Reset Password", () => {
    it("shows expired/invalid link state when no recovery session or token exists", () => {
      const { unmount } = renderWithAuth(<ResetPassword />, {
        route: "/reset-password",
      });
      expect(
        screen.getByRole("heading", { name: "Reset Link Expired or Invalid" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Request New Reset Link" })
      ).toHaveAttribute("href", "/forgot-password");
      unmount();

      renderWithAuth(<ResetPassword />, {
        route:
          "/reset-password?error=access_denied&error_description=Recovery+link+expired",
      });
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Recovery link expired"
      );
    });

    it("validates new password, shows strength indicator, and updates password on active recovery session", async () => {
      const signOut = vi.fn().mockResolvedValueOnce(undefined);
      authService.updatePassword.mockResolvedValueOnce({ user: { id: "u1" } });

      renderWithAuth(<ResetPassword />, {
        route: "/reset-password",
        authValue: { isRecoverySession: true, signOut },
      });

      const newPass = screen.getByLabelText("New Password");
      const confirmPass = screen.getByLabelText("Confirm New Password");

      fireEvent.click(screen.getByRole("button", { name: "Show password" }));
      expect(newPass).toHaveAttribute("type", "text");

      // Validation errors on empty submit
      fireEvent.click(screen.getByRole("button", { name: "Update Password" }));
      expect(
        screen.getByText("Password must be at least 8 characters.")
      ).toBeInTheDocument();
      expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();

      // Strength indicator + mismatch
      fireEvent.change(newPass, { target: { value: "ResetPass#2026" } });
      expect(screen.getByText("Strong")).toBeInTheDocument();
      fireEvent.change(confirmPass, { target: { value: "Mismatch#1" } });
      fireEvent.click(screen.getByRole("button", { name: "Update Password" }));
      expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();

      // Valid submission
      fireEvent.change(confirmPass, { target: { value: "ResetPass#2026" } });
      fireEvent.click(screen.getByRole("button", { name: "Update Password" }));

      expect(
        await screen.findByRole("heading", { name: "Password Updated" })
      ).toBeInTheDocument();
      expect(authService.updatePassword).toHaveBeenCalledWith({
        password: "ResetPass#2026",
      });
      expect(
        screen.queryByRole("link", { name: /go to dashboard/i })
      ).not.toBeInTheDocument();

      const continueButton = screen.getByRole("button", {
        name: "Continue to Login",
      });
      expect(continueButton).toBeInTheDocument();

      fireEvent.click(continueButton);

      await waitFor(() => {
        expect(signOut).toHaveBeenCalledTimes(1);
      });
      expect(
        await screen.findByRole("button", { name: "Login" })
      ).toBeInTheDocument();
    });

    it("exchanges PKCE code when arriving on /reset-password?code=...", async () => {
      authService.exchangeAuthCode.mockResolvedValueOnce({
        user: { id: "u1" },
        session: { access_token: "tok" },
      });

      renderWithAuth(<ResetPassword />, {
        route: "/reset-password?code=recovery-code-123",
      });

      expect(
        await screen.findByRole("heading", { name: "Set New Password" })
      ).toBeInTheDocument();
      expect(authService.exchangeAuthCode).toHaveBeenCalledWith(
        "recovery-code-123"
      );
    });
  });

  describe("Email Verification Status & AuthCallback", () => {
    it("renders pending state, validates resend email, and sends resend request", async () => {
      authService.resendVerificationEmail.mockResolvedValueOnce(undefined);

      renderWithAuth(<CheckEmail />, {
        route: "/check-email?email=student@example.edu&status=pending",
      });

      expect(
        screen.getByText(/verification pending for student@example\.edu/i)
      ).toBeInTheDocument();

      const emailInput = screen.getByLabelText("Email Address");
      expect(emailInput).toHaveValue("student@example.edu");

      fireEvent.change(emailInput, { target: { value: "invalid" } });
      fireEvent.click(
        screen.getByRole("button", { name: "Resend Verification Email" })
      );
      expect(
        screen.getByText("Please enter a valid email address.")
      ).toBeInTheDocument();

      fireEvent.change(emailInput, { target: { value: "student@example.edu" } });
      fireEvent.click(
        screen.getByRole("button", { name: "Resend Verification Email" })
      );

      await waitFor(() => {
        expect(authService.resendVerificationEmail).toHaveBeenCalledWith({
          email: "student@example.edu",
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        });
      });
      expect(
        await screen.findByText(/verification email sent to student@example\.edu/i)
      ).toBeInTheDocument();
    });

    it("renders verified status when user email is confirmed", () => {
      renderWithAuth(<CheckEmail />, {
        route: "/check-email",
        authValue: {
          isAuthenticated: true,
          isEmailVerified: true,
          user: { id: "u1", email: "verified@example.edu" },
        },
      });

      expect(
        screen.getByText(/your email address \(verified@example\.edu\) is verified/i)
      ).toBeInTheDocument();
    });

    it("handles AuthCallback verification success and error links", async () => {
      authService.exchangeAuthCode.mockResolvedValueOnce({
        user: { id: "u1" },
        session: { access_token: "tok" },
      });

      renderWithAuth(<AuthCallback />, {
        route: "/auth/callback?code=verify-code-123",
      });

      expect(
        await screen.findByText(/email address has been verified successfully/i)
      ).toBeInTheDocument();

      renderWithAuth(<AuthCallback />, {
        route: "/auth/callback?error=access_denied&error_description=Link+expired",
      });
      expect(await screen.findByRole("alert")).toHaveTextContent("Link expired");
      expect(
        screen.getByRole("link", { name: "Resend Verification Email" })
      ).toHaveAttribute(
        "href",
        "/check-email?status=error&message=Link%20expired"
      );
    });
  });
});
