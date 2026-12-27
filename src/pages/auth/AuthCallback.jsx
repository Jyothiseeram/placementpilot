import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import { useAuth } from "../../hooks/useAuth.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { toAppError } from "../../shared/errors.js";
import {
  establishSessionFromTokens,
  exchangeAuthCode,
  getSession,
  verifyAuthOtp,
} from "../../shared/services/authService.js";
import { parseAuthCallbackParams } from "./authUrlParams.js";
import "./Signup.css";

function AuthCallback() {
  usePageTitle(
    "Email Verification",
    "Completing email verification for your PlacementPilot account."
  );

  const location = useLocation();
  const navigate = useNavigate();
  const { authError } = useAuth();
  const configError =
    authError?.code === "SUPABASE_NOT_CONFIGURED" ? authError : null;

  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState(
    "Verifying your email confirmation link..."
  );

  useEffect(() => {
    let active = true;

    async function handleCallback() {
      if (configError) {
        if (!active) return;
        setStatus("error");
        setMessage(configError.message);
        return;
      }

      const params = parseAuthCallbackParams(location.search, location.hash);

      if (params.error || params.errorDescription) {
        if (!active) return;
        setStatus("error");
        setMessage(
          params.errorDescription ||
            "This verification link is invalid or has expired."
        );
        return;
      }

      try {
        if (params.code) {
          await exchangeAuthCode(params.code);
          if (!active) return;

          if (typeof window !== "undefined") {
            window.history.replaceState(null, "", location.pathname);
          }

          if (params.type === "recovery") {
            navigate(ROUTES.RESET_PASSWORD, { replace: true });
            return;
          }

          setStatus("verified");
          setMessage("Your email address has been verified successfully.");
          return;
        }

        if (params.tokenHash && params.type) {
          await verifyAuthOtp({
            tokenHash: params.tokenHash,
            type: params.type,
          });
          if (!active) return;

          if (typeof window !== "undefined") {
            window.history.replaceState(null, "", location.pathname);
          }

          if (params.type === "recovery") {
            navigate(ROUTES.RESET_PASSWORD, { replace: true });
            return;
          }

          setStatus("verified");
          setMessage("Your email address has been verified successfully.");
          return;
        }

        if (params.accessToken && params.refreshToken) {
          await establishSessionFromTokens({
            accessToken: params.accessToken,
            refreshToken: params.refreshToken,
          });
          if (!active) return;

          if (typeof window !== "undefined") {
            window.history.replaceState(null, "", location.pathname);
          }

          if (params.type === "recovery") {
            navigate(ROUTES.RESET_PASSWORD, { replace: true });
            return;
          }

          setStatus("verified");
          setMessage("Your email address has been verified successfully.");
          return;
        }

        const session = await getSession();
        if (!active) return;

        if (params.type === "recovery" && session) {
          navigate(ROUTES.RESET_PASSWORD, { replace: true });
          return;
        }

        if (session?.user?.email_confirmed_at) {
          setStatus("verified");
          setMessage("Your email address has been verified successfully.");
          return;
        }

        setStatus("error");
        setMessage(
          "No valid verification token was found in this link. Please request a new verification email."
        );
      } catch (err) {
        if (!active) return;
        const appError = toAppError(
          err,
          "Verification failed. Please request a new verification email."
        );
        setStatus("error");
        setMessage(appError.message);
      }
    }

    handleCallback();

    return () => {
      active = false;
    };
  }, [configError, location.hash, location.pathname, location.search, navigate]);

  return (
    <div className="auth-card-shell">
      <h1 className="auth-card-title">Email Verification</h1>

      {status === "verifying" ? (
        <div className="auth-loading-state" role="status" aria-live="polite">
          <span className="pp-spinner pp-spinner--lg" aria-hidden="true" />
          <p>{message}</p>
        </div>
      ) : null}

      {status === "verified" ? (
        <>
          <div
            className="auth-status-banner auth-status-banner--success"
            role="status"
          >
            {message}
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
      ) : null}

      {status === "error" ? (
        <>
          <div
            className="auth-status-banner auth-status-banner--error"
            role="alert"
          >
            {message}
          </div>

          <div className="auth-actions-stack">
            <Link
              to={`${ROUTES.CHECK_EMAIL}?status=error&message=${encodeURIComponent(message)}`}
              className="signup-button"
            >
              Resend Verification Email
            </Link>
            <Link to={ROUTES.LOGIN} className="auth-secondary-button">
              Back to Login
            </Link>
          </div>
        </>
      ) : null}
    </div>
  );
}

export default AuthCallback;
