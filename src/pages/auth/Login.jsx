import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import AuthPasswordField from "../../components/auth/AuthPasswordField.jsx";
import { toast } from "../../components/ui/toast.js";
import { useAuth } from "../../hooks/useAuth.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { toAppError } from "../../shared/errors.js";
import { signInWithPassword } from "../../shared/services/authService.js";
import { validateLoginFields } from "../../shared/utils/validators.js";
import "./Signup.css";

function Login() {
  usePageTitle(
    "Login",
    "Log in to your PlacementPilot account to continue your roadmaps, practice streaks, and readiness analytics."
  );

  const navigate = useNavigate();
  const location = useLocation();
  const { sessionExpired, clearSessionExpired, authError } = useAuth();
  const configError =
    authError?.code === "SUPABASE_NOT_CONFIGURED" ? authError : null;

  const showSessionExpired = Boolean(
    location.state?.sessionExpired || sessionExpired
  );
  const showInactiveAccount = Boolean(location.state?.inactiveAccount);

  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  function handleChange(field) {
    return (event) => {
      setValues((prev) => ({ ...prev, [field]: event.target.value }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
      if (formError) {
        setFormError(null);
      }
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = validateLoginFields(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setSuccessMessage("");
      setFormError(null);
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    setSuccessMessage("");

    if (configError) {
      setFormError(configError);
      toast.error(configError.message);
      setIsSubmitting(false);
      return;
    }

    try {
      await signInWithPassword({
        email: values.email,
        password: values.password,
      });

      const message = "Signed in successfully. Redirecting to your workspace...";
      clearSessionExpired?.();
      setSuccessMessage(message);
      setValues((prev) => ({ ...prev, password: "" }));
      toast.success("Welcome back to PlacementPilot!");

      const from = location.state?.from;
      const redirectTarget =
        typeof from === "string" &&
        from.startsWith("/") &&
        !from.startsWith("//")
          ? from
          : ROUTES.DASHBOARD;
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      const appError = toAppError(err, "Unable to sign in. Please try again.");
      setFormError(appError);
      toast.error(appError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="signup-page">
      <section className="signup-left">
        <Link to="/" className="signup-brand">
          PlacementPilot
        </Link>

        <h1>Welcome Back to Your Prep Workspace.</h1>

        <p className="signup-description">
          Pick up your active roadmap, resume daily coding and aptitude practice,
          and monitor your readiness score.
        </p>

        <div className="signup-benefits">
          <div className="signup-benefit">
            <span className="benefit-icon">✓</span>
            Resume your active roadmap
          </div>
          <div className="signup-benefit">
            <span className="benefit-icon">✓</span>
            Review bookmarks and private notes
          </div>
          <div className="signup-benefit">
            <span className="benefit-icon">✓</span>
            Check updated topic mastery
          </div>
        </div>
      </section>

      <section className="signup-right">
        <div className="signup-card">
          <h2>Welcome Back</h2>
          <p className="signup-subtitle">
            Log in to continue your placement preparation.
          </p>

          <form
            className="signup-form"
            onSubmit={handleSubmit}
            noValidate
            aria-busy={isSubmitting}
          >
            {showSessionExpired && !formError && !successMessage ? (
              <div
                className="auth-status-banner auth-status-banner--warning"
                role="status"
              >
                Your session has expired. Please log in again to continue.
              </div>
            ) : null}

            {showInactiveAccount && !formError && !successMessage ? (
              <div
                className="auth-status-banner auth-status-banner--error"
                role="alert"
              >
                Your account is inactive. Please contact support or sign in with
                an active account.
              </div>
            ) : null}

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
                <div>{formError.message}</div>
                {formError.code === "EMAIL_NOT_CONFIRMED" ? (
                  <Link
                    to={`${ROUTES.CHECK_EMAIL}?email=${encodeURIComponent(values.email.trim())}&status=pending`}
                    className="auth-banner-link"
                  >
                    Go to Email Verification
                  </Link>
                ) : null}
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
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="Enter your email"
                value={values.email}
                onChange={handleChange("email")}
                disabled={isSubmitting}
                className={errors.email ? "auth-input-error" : undefined}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "login-email-error" : undefined}
              />
              {errors.email ? (
                <span
                  id="login-email-error"
                  className="auth-field-error"
                  role="alert"
                >
                  {errors.email}
                </span>
              ) : null}
            </div>

            <AuthPasswordField
              id="login-password"
              label="Password"
              value={values.password}
              onChange={handleChange("password")}
              error={errors.password}
              autoComplete="current-password"
              placeholder="Enter your password"
              disabled={isSubmitting}
            />

            <div className="auth-forgot-row">
              <Link to={ROUTES.FORGOT_PASSWORD}>Forgot password?</Link>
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
                  Signing in...
                </>
              ) : (
                "Login"
              )}
            </button>
          </form>

          <p className="signup-login">
            Don&apos;t have an account?{" "}
            <Link to={ROUTES.REGISTER}>Create Account</Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Login;
