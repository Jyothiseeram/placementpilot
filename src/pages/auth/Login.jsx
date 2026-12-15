import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "../../components/ui/toast.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { isNonEmptyString, isValidEmail } from "../../shared/utils/validators.js";
import "./Signup.css";

function validateLogin(values) {
  const errors = {};

  if (!isValidEmail(values.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!isNonEmptyString(values.password)) {
    errors.password = "Please enter your password.";
  }

  return errors;
}

function Login() {
  usePageTitle(
    "Login",
    "Log in to your PlacementPilot account to continue your roadmaps, practice streaks, and readiness analytics."
  );

  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState("");

  function handleChange(field) {
    return (event) => {
      setValues((prev) => ({ ...prev, [field]: event.target.value }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    };
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateLogin(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setSubmittedNotice("");
      return;
    }

    const message =
      "Form validated! Live sign-in connects to Supabase Auth in Phase 3.";
    setSubmittedNotice(message);
    toast.info(message);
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

          <form className="signup-form" onSubmit={handleSubmit} noValidate>
            {submittedNotice ? (
              <div className="auth-status-banner" role="status">
                {submittedNotice}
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

            <div className="signup-field">
              <label htmlFor="login-password">Password</label>
              <div className="password-input-wrapper">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={values.password}
                  onChange={handleChange("password")}
                  className={errors.password ? "auth-input-error" : undefined}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? "login-password-error" : undefined
                  }
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {errors.password ? (
                <span
                  id="login-password-error"
                  className="auth-field-error"
                  role="alert"
                >
                  {errors.password}
                </span>
              ) : null}
            </div>

            <div className="auth-forgot-row">
              <Link to="/forgot-password">Forgot password?</Link>
            </div>

            <button type="submit" className="signup-button">
              Login
            </button>
          </form>

          <p className="signup-login">
            Don&apos;t have an account? <Link to="/signup">Create Account</Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Login;
