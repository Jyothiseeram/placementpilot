import { useState } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import { toast } from "../../components/ui/toast.js";
import { useAuth } from "../../hooks/useAuth.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { toAppError } from "../../shared/errors.js";
import { requestPasswordReset } from "../../shared/services/authService.js";
import { validateForgotPasswordFields } from "../../shared/utils/validators.js";
import "./Signup.css";

function ForgotPassword() {
  usePageTitle(
    "Forgot Password",
    "Request a password reset link for your PlacementPilot account."
  );

  const { authError } = useAuth();
  const configError =
    authError?.code === "SUPABASE_NOT_CONFIGURED" ? authError : null;

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = validateForgotPasswordFields({ email });
    if (nextErrors.email) {
      setError(nextErrors.email);
      setFormError("");
      setSuccessMessage("");
      return;
    }

    setError("");
    setFormError("");
    setSuccessMessage("");

    if (configError) {
      setFormError(configError.message);
      toast.error(configError.message);
      return;
    }

    setIsSubmitting(true);

    try {
      const trimmedEmail = email.trim();
      await requestPasswordReset({
        email: trimmedEmail,
        redirectTo: `${window.location.origin}${ROUTES.RESET_PASSWORD}`,
      });

      const message = `If an account exists for ${trimmedEmail}, we have sent a password reset link. Please check your inbox and spam folder.`;
      setSuccessMessage(message);
      toast.success("Password reset instructions sent.");
    } catch (err) {
      const appError = toAppError(
        err,
        "Unable to send password reset link. Please try again."
      );
      setFormError(appError.message);
      toast.error(appError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-card-shell">
      <h1 className="auth-card-title">Reset Your Password</h1>
      <p className="auth-card-subtitle">
        Enter the email address associated with your account and we will send
        you a reset link.
      </p>

      <form
        className="auth-card-form"
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isSubmitting}
      >
        {configError && !formError ? (
          <div
            className="auth-status-banner auth-status-banner--error"
            role="alert"
          >
            {configError.message}
          </div>
        ) : null}

        {formError ? (
          <div
            className="auth-status-banner auth-status-banner--error"
            role="alert"
          >
            {formError}
          </div>
        ) : null}

        {successMessage ? (
          <div
            className="auth-status-banner auth-status-banner--success"
            role="status"
          >
            {successMessage}
          </div>
        ) : null}

        <div className="signup-field">
          <label htmlFor="forgot-email">Email Address</label>
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) setError("");
              if (formError) setFormError("");
            }}
            disabled={isSubmitting}
            className={error ? "auth-input-error" : undefined}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "forgot-email-error" : undefined}
          />
          {error ? (
            <span id="forgot-email-error" className="auth-field-error" role="alert">
              {error}
            </span>
          ) : null}
        </div>

        <button
          type="submit"
          className="signup-button"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <span
                className="pp-spinner pp-spinner--sm auth-btn-spinner"
                aria-hidden="true"
              />
              Sending reset link...
            </>
          ) : (
            "Send Reset Link"
          )}
        </button>
      </form>

      <p className="signup-login">
        Remembered your password? <Link to={ROUTES.LOGIN}>Back to Login</Link>
      </p>
    </div>
  );
}

export default ForgotPassword;
