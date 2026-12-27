import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import AuthPasswordField from "../../components/auth/AuthPasswordField.jsx";
import PasswordStrengthIndicator from "../../components/auth/PasswordStrengthIndicator.jsx";
import { toast } from "../../components/ui/toast.js";
import { useAuth } from "../../hooks/useAuth.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { toAppError } from "../../shared/errors.js";
import { signUpWithPassword } from "../../shared/services/authService.js";
import { validateSignupFields } from "../../shared/utils/validators.js";
import "./Signup.css";

function Signup() {
  usePageTitle(
    "Create Account",
    "Create your PlacementPilot student account to follow structured placement roadmaps and track readiness."
  );

  const navigate = useNavigate();
  const { authError } = useAuth();
  const configError =
    authError?.code === "SUPABASE_NOT_CONFIGURED" ? authError : null;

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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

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
      if (formError) {
        setFormError("");
      }
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = validateSignupFields(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setSuccessMessage("");
      setFormError("");
      return;
    }

    setIsSubmitting(true);
    setFormError("");
    setSuccessMessage("");

    if (configError) {
      setFormError(configError.message);
      toast.error(configError.message);
      setIsSubmitting(false);
      return;
    }

    try {
      const trimmedEmail = values.email.trim();
      const emailRedirectTo = `${window.location.origin}${ROUTES.AUTH_CALLBACK}`;

      const result = await signUpWithPassword({
        fullName: values.fullName,
        email: trimmedEmail,
        password: values.password,
        collegeName: values.college,
        graduationYear: values.graduationYear,
        emailRedirectTo,
      });

      setValues((prev) => ({
        ...prev,
        password: "",
        confirmPassword: "",
      }));

      if (result.isExistingUnconfirmedOrObfuscated) {
        const notice =
          "An account with this email may already exist. Try logging in, resetting your password, or resending verification.";
        setFormError(notice);
        toast.info(notice);
        return;
      }

      if (result.requiresEmailConfirmation) {
        toast.success(
          "Account created! Please check your email to verify your address."
        );
        navigate(
          `${ROUTES.CHECK_EMAIL}?email=${encodeURIComponent(trimmedEmail)}&status=pending`,
          {
            replace: true,
            state: {
              email: trimmedEmail,
              status: "pending",
              justRegistered: true,
            },
          }
        );
        return;
      }

      const message = "Account created successfully! Redirecting to your workspace...";
      setSuccessMessage(message);
      toast.success("Account created successfully!");
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      const appError = toAppError(
        err,
        "Unable to create your account. Please try again."
      );
      setFormError(appError.message);
      toast.error(appError.message);
    } finally {
      setIsSubmitting(false);
    }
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

          <form
            className="signup-form"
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
                disabled={isSubmitting}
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
                disabled={isSubmitting}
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

            {/* PASSWORD + STRENGTH INDICATOR */}
            <AuthPasswordField
              id="password"
              label="Password"
              value={values.password}
              onChange={handleChange("password")}
              error={errors.password}
              autoComplete="new-password"
              placeholder="Create a password"
              disabled={isSubmitting}
              extraDescribedBy={
                values.password ? "signup-password-strength" : undefined
              }
            >
              <PasswordStrengthIndicator
                password={values.password}
                id="signup-password-strength"
              />
            </AuthPasswordField>

            {/* CONFIRM PASSWORD */}
            <AuthPasswordField
              id="confirmPassword"
              label="Confirm Password"
              value={values.confirmPassword}
              onChange={handleChange("confirmPassword")}
              error={errors.confirmPassword}
              autoComplete="new-password"
              placeholder="Confirm your password"
              disabled={isSubmitting}
              showLabel="Show confirm password"
              hideLabel="Hide confirm password"
            />

            {/* COLLEGE */}
            <div className="signup-field">
              <label htmlFor="college">College Name (Optional)</label>
              <input
                id="college"
                type="text"
                autoComplete="organization"
                placeholder="Enter your college name"
                value={values.college}
                onChange={handleChange("college")}
                disabled={isSubmitting}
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
                disabled={isSubmitting}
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
                  disabled={isSubmitting}
                  aria-invalid={Boolean(errors.termsAccepted)}
                  aria-describedby={
                    errors.termsAccepted ? "termsAccepted-error" : undefined
                  }
                />
                <span>
                  I agree to the <Link to={ROUTES.TERMS}>Terms of Service</Link>{" "}
                  and <Link to={ROUTES.PRIVACY}>Privacy Policy</Link>.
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
                  Creating account...
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <p className="signup-login">
            Already have an account? <Link to={ROUTES.LOGIN}>Login</Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Signup;
