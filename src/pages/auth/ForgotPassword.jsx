import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "../../components/ui/toast.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { isValidEmail } from "../../shared/utils/validators.js";
import "./Signup.css";

function ForgotPassword() {
  usePageTitle(
    "Forgot Password",
    "Request a password reset link for your PlacementPilot account."
  );

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      setSubmittedNotice("");
      return;
    }

    setError("");
    const message =
      "Email validated! Password reset links connect to Supabase Auth in Phase 3.";
    setSubmittedNotice(message);
    toast.info(message);
  }

  return (
    <div>
      <h1 className="auth-card-title">Reset Your Password</h1>
      <p className="auth-card-subtitle">
        Enter the email address associated with your account and we will send
        you a reset link.
      </p>

      <form className="auth-card-form" onSubmit={handleSubmit} noValidate>
        {submittedNotice ? (
          <div className="auth-status-banner" role="status">
            {submittedNotice}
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
            }}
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

        <button type="submit" className="signup-button">
          Send Reset Link
        </button>
      </form>

      <p className="signup-login">
        Remembered your password? <Link to="/login">Back to Login</Link>
      </p>
    </div>
  );
}

export default ForgotPassword;
