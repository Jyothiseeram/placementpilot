import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import { toast } from "../../components/ui/toast.js";
import { useAuth } from "../../hooks/useAuth.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { toAppError } from "../../shared/errors.js";
import { resendVerificationEmail } from "../../shared/services/authService.js";
import { isValidEmail } from "../../shared/utils/validators.js";
import "./Signup.css";

function CheckEmail() {
  usePageTitle(
    "Email Verification Status",
    "Check your email verification status or resend a verification link for PlacementPilot."
  );

  const location = useLocation();
  const { isAuthenticated, isEmailVerified, user, authError } = useAuth();
  const configError =
    authError?.code === "SUPABASE_NOT_CONFIGURED" ? authError : null;

  const searchParams = new URLSearchParams(location.search);
  const initialEmail =
    location.state?.email || searchParams.get("email") || user?.email || "";
  const queryStatus =
    location.state?.status || searchParams.get("status") || "pending";
  const queryMessage =
    location.state?.message || searchParams.get("message") || "";

  const effectiveStatus =
    isAuthenticated && isEmailVerified && queryStatus !== "error"
      ? "verified"
      : queryStatus;

  const [email, setEmail] = useState(initialEmail);
  const [emailError, setEmailError] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState("");
  const [resendError, setResendError] = useState("");

  async function handleResend(event) {
    event.preventDefault();
    if (isResending) return;

    if (!isValidEmail(email)) {
      setEmailError("Please enter a valid email address.");
      setResendError("");
      setResendSuccess("");
      return;
    }

    setEmailError("");
    setResendError("");
    setResendSuccess("");

    if (configError) {
      setResendError(configError.message);
      toast.error(configError.message);
      return;
    }

    setIsResending(true);

    try {
      const trimmedEmail = email.trim();
      await resendVerificationEmail({
        email: trimmedEmail,
        emailRedirectTo: `${window.location.origin}${ROUTES.AUTH_CALLBACK}`,
      });

      const message = `Verification email sent to ${trimmedEmail}. Please check your inbox and spam folder.`;
      setResendSuccess(message);
      toast.success("Verification email sent.");
    } catch (err) {
      const appError = toAppError(
        err,
        "Unable to resend verification email. Please try again."
      );
      setResendError(appError.message);
      toast.error(appError.message);
    } finally {
      setIsResending(false);
    }
  }

  return (
    <div className="auth-card-shell">
      <h1 className="auth-card-title">Email Verification Status</h1>

      {effectiveStatus === "verified" ? (
        <>
          <div
            className="auth-status-banner auth-status-banner--success"
            role="status"
          >
            Your email address{email ? ` (${email})` : ""} is verified and ready
            to use.
          </div>

          <div className="auth-actions-stack">
            <Link to={ROUTES.DASHBOARD} className="signup-button">
              Continue to Dashboard
            </Link>
            <Link to={ROUTES.LOGIN} className="auth-secondary-button">
              Go to Login
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="auth-card-subtitle">
            {effectiveStatus === "error"
              ? "We could not verify your email link. Enter your email below to request a new verification link."
              : "Verify your email address to activate your PlacementPilot account."}
          </p>

          <div className="auth-card-form">
            {effectiveStatus === "error" ? (
              <div
                className="auth-status-banner auth-status-banner--error"
                role="alert"
              >
                {queryMessage ||
                  "This verification link is invalid or has expired."}
              </div>
            ) : (
              <div
                className="auth-status-banner auth-status-banner--warning"
                role="status"
              >
                {email
                  ? `Verification pending for ${email}. Click the confirmation link we sent to your inbox.`
                  : "Verification pending. Check your inbox for the confirmation link, or enter your email below to resend it."}
              </div>
            )}

            {configError && !resendError ? (
              <div
                className="auth-status-banner auth-status-banner--error"
                role="alert"
              >
                {configError.message}
              </div>
            ) : null}

            {resendError ? (
              <div
                className="auth-status-banner auth-status-banner--error"
                role="alert"
              >
                {resendError}
              </div>
            ) : null}

            {resendSuccess ? (
              <div
                className="auth-status-banner auth-status-banner--success"
                role="status"
              >
                {resendSuccess}
              </div>
            ) : null}

            <form
              className="auth-card-form"
              onSubmit={handleResend}
              noValidate
              aria-busy={isResending}
            >
              <div className="signup-field">
                <label htmlFor="verification-email">Email Address</label>
                <input
                  id="verification-email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (emailError) setEmailError("");
                    if (resendError) setResendError("");
                  }}
                  disabled={isResending}
                  className={emailError ? "auth-input-error" : undefined}
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={
                    emailError ? "verification-email-error" : undefined
                  }
                />
                {emailError ? (
                  <span
                    id="verification-email-error"
                    className="auth-field-error"
                    role="alert"
                  >
                    {emailError}
                  </span>
                ) : null}
              </div>

              <button
                type="submit"
                className="signup-button"
                disabled={isResending}
              >
                {isResending ? (
                  <>
                    <span
                      className="pp-spinner pp-spinner--sm auth-btn-spinner"
                      aria-hidden="true"
                    />
                    Sending verification email...
                  </>
                ) : (
                  "Resend Verification Email"
                )}
              </button>
            </form>
          </div>

          <p className="signup-login">
            Already verified? <Link to={ROUTES.LOGIN}>Back to Login</Link>
          </p>
        </>
      )}
    </div>
  );
}

export default CheckEmail;
