import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "../../components/ui/toast.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { LIMITS } from "../../shared/constants/limits.js";
import {
  isNonEmptyString,
  isValidEmail,
  isValidGraduationYear,
  isValidPassword,
} from "../../shared/utils/validators.js";
import "./Signup.css";

function validateSignup(values) {
  const errors = {};

  if (!isNonEmptyString(values.fullName)) {
    errors.fullName = "Please enter your full name.";
  }

  if (!isValidEmail(values.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!isValidPassword(values.password)) {
    errors.password = `Password must be at least ${LIMITS.PASSWORD_MIN_LENGTH} characters.`;
  }

  if (values.confirmPassword !== values.password || !values.confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  if (
    isNonEmptyString(values.graduationYear) &&
    !isValidGraduationYear(values.graduationYear)
  ) {
    errors.graduationYear = "Please enter a valid graduation year (e.g. 2027).";
  }

  if (!values.termsAccepted) {
    errors.termsAccepted = "Please accept the Terms of Service and Privacy Policy.";
  }

  return errors;
}

function Signup() {
  usePageTitle(
    "Create Account",
    "Create your PlacementPilot student account to follow structured placement roadmaps and track readiness."
  );

  const [values, setValues] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    college: "",
    graduationYear: "",
    termsAccepted: false,
  });
  const [errors, setErrors] = useState({});
  const [submittedNotice, setSubmittedNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  function handleChange(field) {
    return (event) => {
      const nextValue =
        event.target.type === "checkbox"
          ? event.target.checked
          : event.target.value;

      setValues((prev) => ({ ...prev, [field]: nextValue }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    };
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateSignup(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setSubmittedNotice("");
      return;
    }

    const message =
      "Form validated! Live account registration connects to Supabase in Phase 3.";
    setSubmittedNotice(message);
    toast.info(message);
  }

  return (
    <div className="signup-page">
      {/* LEFT BRANDING SECTION */}
      <section className="signup-left">
        <Link to="/" className="signup-brand">
          PlacementPilot
        </Link>

        <h1>Your Placement Journey Starts Here.</h1>

        <p className="signup-description">
          Build your skills, prepare for interviews, and move confidently
          towards your dream career.
        </p>

        <div className="signup-benefits">
          <div className="signup-benefit">
            <span className="benefit-icon">✓</span>
            Structured learning roadmaps
          </div>

          <div className="signup-benefit">
            <span className="benefit-icon">✓</span>
            Interview preparation and practice
          </div>

          <div className="signup-benefit">
            <span className="benefit-icon">✓</span>
            Track your placement preparation
          </div>
        </div>
      </section>

      {/* RIGHT SIGNUP SECTION */}
      <section className="signup-right">
        <div className="signup-card">
          <h2>Create Account</h2>

          <p className="signup-subtitle">
            Join PlacementPilot and start preparing today.
          </p>

          <form className="signup-form" onSubmit={handleSubmit} noValidate>
            {submittedNotice ? (
              <div className="auth-status-banner" role="status">
                {submittedNotice}
              </div>
            ) : null}

            {/* FULL NAME */}
            <div className="signup-field">
              <label htmlFor="fullName">Full Name</label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                placeholder="Enter your full name"
                value={values.fullName}
                onChange={handleChange("fullName")}
                className={errors.fullName ? "auth-input-error" : undefined}
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? "fullName-error" : undefined}
              />
              {errors.fullName ? (
                <span id="fullName-error" className="auth-field-error" role="alert">
                  {errors.fullName}
                </span>
              ) : null}
            </div>

            {/* EMAIL */}
            <div className="signup-field">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="Enter your email"
                value={values.email}
                onChange={handleChange("email")}
                className={errors.email ? "auth-input-error" : undefined}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
              />
              {errors.email ? (
                <span id="email-error" className="auth-field-error" role="alert">
                  {errors.email}
                </span>
              ) : null}
            </div>

            {/* PASSWORD */}
            <div className="signup-field">
              <label htmlFor="password">Password</label>

              <div className="password-input-wrapper">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={values.password}
                  onChange={handleChange("password")}
                  className={errors.password ? "auth-input-error" : undefined}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "password-error" : undefined}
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
                <span id="password-error" className="auth-field-error" role="alert">
                  {errors.password}
                </span>
              ) : null}
            </div>

            {/* CONFIRM PASSWORD */}
            <div className="signup-field">
              <label htmlFor="confirmPassword">Confirm Password</label>

              <div className="password-input-wrapper">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Confirm your password"
                  value={values.confirmPassword}
                  onChange={handleChange("confirmPassword")}
                  className={errors.confirmPassword ? "auth-input-error" : undefined}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword ? "confirmPassword-error" : undefined
                  }
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  aria-pressed={showConfirmPassword}
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
              {errors.confirmPassword ? (
                <span
                  id="confirmPassword-error"
                  className="auth-field-error"
                  role="alert"
                >
                  {errors.confirmPassword}
                </span>
              ) : null}
            </div>

            {/* COLLEGE */}
            <div className="signup-field">
              <label htmlFor="college">College Name (Optional)</label>
              <input
                id="college"
                type="text"
                placeholder="Enter your college name"
                value={values.college}
                onChange={handleChange("college")}
              />
            </div>

            {/* GRADUATION YEAR */}
            <div className="signup-field">
              <label htmlFor="graduationYear">Graduation Year (Optional)</label>
              <input
                id="graduationYear"
                type="number"
                placeholder="e.g. 2027"
                value={values.graduationYear}
                onChange={handleChange("graduationYear")}
                className={errors.graduationYear ? "auth-input-error" : undefined}
                aria-invalid={Boolean(errors.graduationYear)}
                aria-describedby={
                  errors.graduationYear ? "graduationYear-error" : undefined
                }
              />
              {errors.graduationYear ? (
                <span
                  id="graduationYear-error"
                  className="auth-field-error"
                  role="alert"
                >
                  {errors.graduationYear}
                </span>
              ) : null}
            </div>

            {/* TERMS CHECKBOX */}
            <div className="signup-field">
              <label className="auth-terms-row" htmlFor="termsAccepted">
                <input
                  id="termsAccepted"
                  type="checkbox"
                  checked={values.termsAccepted}
                  onChange={handleChange("termsAccepted")}
                  aria-invalid={Boolean(errors.termsAccepted)}
                  aria-describedby={
                    errors.termsAccepted ? "termsAccepted-error" : undefined
                  }
                />
                <span>
                  I agree to the <Link to="/terms">Terms of Service</Link> and{" "}
                  <Link to="/privacy">Privacy Policy</Link>.
                </span>
              </label>
              {errors.termsAccepted ? (
                <span
                  id="termsAccepted-error"
                  className="auth-field-error"
                  role="alert"
                >
                  {errors.termsAccepted}
                </span>
              ) : null}
            </div>

            <button type="submit" className="signup-button">
              Create Account
            </button>
          </form>

          <p className="signup-login">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Signup;
