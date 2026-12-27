import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import AuthPasswordField from "../../components/auth/AuthPasswordField.jsx";
import PasswordStrengthIndicator from "../../components/auth/PasswordStrengthIndicator.jsx";
import { toast } from "../../components/ui/toast.js";
import { useAuth } from "../../hooks/useAuth.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { toAppError } from "../../shared/errors.js";
import {
  establishSessionFromTokens,
  exchangeAuthCode,
  updatePassword,
  verifyAuthOtp,
} from "../../shared/services/authService.js";
import { validateResetPasswordFields } from "../../shared/utils/validators.js";
import { parseAuthCallbackParams } from "./authUrlParams.js";
import "./Signup.css";

function ResetPassword() {
  usePageTitle(
    "Set New Password",
    "Choose a strong new password for your PlacementPilot account."
  );

  const location = useLocation();
  const navigate = useNavigate();
  const {
    isAuthenticated,
    isRecoverySession,
    isLoading: authLoading,
    authError,
    signOut,
  } = useAuth();
  const configError =
    authError?.code === "SUPABASE_NOT_CONFIGURED" ? authError : null;

  const callbackParams = parseAuthCallbackParams(location.search, location.hash);
  const urlError =
    callbackParams.error || callbackParams.errorDescription
      ? callbackParams.errorDescription ||
        "This password reset link is invalid or has expired. Please request a new one."
      : "";
  const needsTokenExchange =
    !urlError &&
    Boolean(
      callbackParams.code ||
        (callbackParams.tokenHash && callbackParams.type === "recovery") ||
        callbackParams.hasRecoveryHashToken
    );

  const [values, setValues] = useState({
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifyingLink, setIsVerifyingLink] = useState(needsTokenExchange);
  const [linkVerified, setLinkVerified] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [formError, setFormError] = useState("");
  const [resetComplete, setResetComplete] = useState(false);
  const [isLeavingToLogin, setIsLeavingToLogin] = useState(false);

  useEffect(() => {
    if (configError || !needsTokenExchange || linkVerified) {
      return undefined;
    }

    let active = true;

    async function verifyRecoveryToken() {
      try {
        if (callbackParams.code) {
          await exchangeAuthCode(callbackParams.code);
        } else if (callbackParams.tokenHash && callbackParams.type === "recovery") {
          await verifyAuthOtp({
            tokenHash: callbackParams.tokenHash,
            type: "recovery",
          });
        } else if (callbackParams.hasRecoveryHashToken) {
          await establishSessionFromTokens({
            accessToken: callbackParams.accessToken,
            refreshToken: callbackParams.refreshToken,
          });
        }

        if (active) {
          if (typeof window !== "undefined") {
            window.history.replaceState(null, "", location.pathname);
          }
          setLinkVerified(true);
          setLinkError("");
        }
      } catch (err) {
        if (active) {
          const appError = toAppError(
            err,
            "This password reset link is invalid or has expired."
          );
          setLinkError(appError.message);
        }
      } finally {
        if (active) {
          setIsVerifyingLink(false);
        }
      }
    }

    verifyRecoveryToken();

    return () => {
      active = false;
    };
  }, [
    callbackParams.accessToken,
    callbackParams.code,
    callbackParams.hasRecoveryHashToken,
    callbackParams.refreshToken,
    callbackParams.tokenHash,
    callbackParams.type,
    linkVerified,
    location.pathname,
    needsTokenExchange,
    configError,
  ]);

  const effectiveLinkError = configError?.message || urlError || linkError;
  const canResetPassword =
    !effectiveLinkError &&
    (isRecoverySession ||
      isAuthenticated ||
      linkVerified ||
      callbackParams.hasRecoveryHashToken);

  function handleChange(field) {
    return (event) => {
      setValues((prev) => ({ ...prev, [field]: event.target.value }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
      if (formError) {
        setFormError("");
      }
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = validateResetPasswordFields(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setFormError("");
      return;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      await updatePassword({ password: values.password });
      setValues({ password: "", confirmPassword: "" });
      setResetComplete(true);
      toast.success("Password updated successfully.");
    } catch (err) {
      const appError = toAppError(
        err,
        "Unable to update password. Please request a fresh reset link."
      );
      setFormError(appError.message);
      toast.error(appError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isVerifyingLink || (authLoading && !effectiveLinkError && !linkVerified)) {
    return (
      <div className="auth-card-shell">
        <h1 className="auth-card-title">Set New Password</h1>
        <div className="auth-loading-state" role="status" aria-live="polite">
          <span className="pp-spinner pp-spinner--lg" aria-hidden="true" />
          <p>Validating your password reset link...</p>
        </div>
      </div>
    );
  }

  async function handleContinueToLogin() {
    if (isLeavingToLogin) return;
    setIsLeavingToLogin(true);
    try {
      await signOut();
    } catch {
      // Proceed to login route even if remote signout was already invalidated
    } finally {
      setIsLeavingToLogin(false);
      navigate(ROUTES.LOGIN, { replace: true });
    }
  }

  if (resetComplete) {
    return (
      <div className="auth-card-shell">
        <h1 className="auth-card-title">Password Updated</h1>
        <div
          className="auth-status-banner auth-status-banner--success"
          role="status"
        >
          Your password has been changed successfully. You can now sign in with
          your new password.
        </div>

        <div className="auth-actions-stack">
          <button
            type="button"
            className="signup-button"
            onClick={handleContinueToLogin}
            disabled={isLeavingToLogin}
          >
            {isLeavingToLogin ? "Returning to Login..." : "Continue to Login"}
          </button>
        </div>
      </div>
    );
  }

  if (!canResetPassword) {
    return (
      <div className="auth-card-shell">
        <h1 className="auth-card-title">Reset Link Expired or Invalid</h1>
        <div
          className="auth-status-banner auth-status-banner--error"
          role="alert"
        >
          {effectiveLinkError ||
            "No active password recovery session was found. Please request a new password reset link from your email."}
        </div>

        <div className="auth-actions-stack">
          <Link to={ROUTES.FORGOT_PASSWORD} className="signup-button">
            Request New Reset Link
          </Link>
          <Link to={ROUTES.LOGIN} className="auth-secondary-button">
            Back to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-card-shell">
      <h1 className="auth-card-title">Set New Password</h1>
      <p className="auth-card-subtitle">
        Create a strong new password for your PlacementPilot account.
      </p>

      <form
        className="auth-card-form"
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isSubmitting}
      >
        {formError ? (
          <div
            className="auth-status-banner auth-status-banner--error"
            role="alert"
          >
            {formError}
          </div>
        ) : null}

        <AuthPasswordField
          id="reset-password"
          label="New Password"
          value={values.password}
          onChange={handleChange("password")}
          error={errors.password}
          autoComplete="new-password"
          placeholder="Enter your new password"
          disabled={isSubmitting}
          extraDescribedBy={
            values.password ? "reset-password-strength" : undefined
          }
        >
          <PasswordStrengthIndicator
            password={values.password}
            id="reset-password-strength"
          />
        </AuthPasswordField>

        <AuthPasswordField
          id="reset-confirm-password"
          label="Confirm New Password"
          value={values.confirmPassword}
          onChange={handleChange("confirmPassword")}
          error={errors.confirmPassword}
          autoComplete="new-password"
          placeholder="Confirm your new password"
          disabled={isSubmitting}
          showLabel="Show confirm password"
          hideLabel="Hide confirm password"
        />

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
              Updating password...
            </>
          ) : (
            "Update Password"
          )}
        </button>
      </form>

      <p className="signup-login">
        Remembered your password? <Link to={ROUTES.LOGIN}>Back to Login</Link>
      </p>
    </div>
  );
}

export default ResetPassword;
