import { useState } from "react";
import { KeyRound, Shield, User } from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import PasswordStrengthIndicator from "../../components/auth/PasswordStrengthIndicator.jsx";
import SignOutButton from "../../components/auth/SignOutButton.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import Card from "../../components/ui/Card.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import PasswordInput from "../../components/ui/PasswordInput.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { toast } from "../../components/ui/toast.js";
import { useAuth } from "../../hooks/useAuth.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { toAppError } from "../../shared/errors.js";
import { updatePassword } from "../../shared/services/authService.js";
import { formatDate } from "../../shared/utils/format.js";
import { validateResetPasswordFields } from "../../shared/utils/validators.js";
import "./StudentProfile.css";

/**
 * Signed-in Account Settings page for security status, password update, and session control.
 */
function AccountSettings() {
  usePageTitle(
    "Account Settings",
    "Review your PlacementPilot account status, update your password, and manage your active session."
  );

  const { user, profile, isLoading, isProfileLoading, isEmailVerified } =
    useAuth();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  if (isLoading || isProfileLoading) {
    return (
      <div
        className="pp-profile-page"
        role="status"
        aria-live="polite"
        aria-label="Loading account settings"
      >
        <div className="pp-profile-grid">
          {[1, 2].map((slot) => (
            <Card key={slot}>
              <div style={{ display: "grid", gap: "12px" }}>
                <Skeleton width="50%" height="1.2rem" />
                <Skeleton width="100%" height="2.4rem" />
                <Skeleton width="100%" height="2.4rem" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setServerError("");
    setSuccessMessage("");

    const validationErrors = validateResetPasswordFields({
      password,
      confirmPassword,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await updatePassword({ password });
      setPassword("");
      setConfirmPassword("");
      setErrors({});
      setSuccessMessage("Your password has been updated successfully.");
      toast.success("Password updated successfully.");
    } catch (err) {
      const appError = toAppError(err, "Unable to update your password.");
      setServerError(appError.message);
      toast.error(appError.message);
    } finally {
      setIsUpdatingPassword(false);
    }
  }

  const isAdmin = profile?.role === "admin";
  const isActive = profile?.is_active !== false;

  return (
    <div className="pp-profile-page">
      <PageHeader
        breadcrumbs={[
          { label: "Workspace", to: ROUTES.DASHBOARD },
          { label: "Settings" },
        ]}
        title="Settings"
        description="Review your verification status, active session, and update your PlacementPilot password."
        actions={
          <Link to={ROUTES.PROFILE} className="pp-profile-header-action">
            <User size={15} aria-hidden="true" />
            <span>Edit My Profile</span>
          </Link>
        }
      />

      <div className="pp-profile-grid">
        <Card className="pp-profile-card">
          <div className="pp-profile-card__header">
            <div>
              <h2 className="pp-profile-card__title">Account Security</h2>
              <p className="pp-profile-card__subtitle">
                Read-only verification, role, and session status managed by Supabase Auth
              </p>
            </div>
            <Shield size={20} aria-hidden="true" />
          </div>

          <dl className="pp-settings-kv-list">
            <div className="pp-settings-kv">
              <dt>Account Email</dt>
              <dd>{user?.email || "Unavailable"}</dd>
            </div>
            <div className="pp-settings-kv">
              <dt>Email Verification</dt>
              <dd>
                <Badge variant={isEmailVerified ? "success" : "warning"}>
                  {isEmailVerified ? "Verified" : "Pending Verification"}
                </Badge>
              </dd>
            </div>
            <div className="pp-settings-kv">
              <dt>Account Role</dt>
              <dd>
                <Badge variant={isAdmin ? "info" : "primary"}>
                  {isAdmin ? "Administrator" : "Student"}
                </Badge>
              </dd>
            </div>
            <div className="pp-settings-kv">
              <dt>Account Status</dt>
              <dd>
                <Badge variant={isActive ? "success" : "danger"}>
                  {isActive ? "Active" : "Inactive"}
                </Badge>
              </dd>
            </div>
            {profile?.created_at ? (
              <div className="pp-settings-kv">
                <dt>Member Since</dt>
                <dd>{formatDate(profile.created_at)}</dd>
              </div>
            ) : null}
          </dl>

          <div className="pp-profile-form__actions">
            <SignOutButton
              redirectTo={ROUTES.LOGIN}
              className="pp-btn pp-btn--outline pp-btn--md"
            >
              Sign Out of Session
            </SignOutButton>
          </div>
        </Card>

        <Card className="pp-profile-card">
          <div className="pp-profile-card__header">
            <div>
              <h2 className="pp-profile-card__title">Change Password</h2>
              <p className="pp-profile-card__subtitle">
                Use a strong password of at least 8 characters
              </p>
            </div>
            <KeyRound size={20} aria-hidden="true" />
          </div>

          <form
            className="pp-profile-form"
            onSubmit={handlePasswordSubmit}
            noValidate
          >
            <PasswordInput
              id="settings-new-password"
              label="New Password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) {
                  setErrors((prev) => ({ ...prev, password: undefined }));
                }
                if (serverError) setServerError("");
                if (successMessage) setSuccessMessage("");
              }}
              error={errors.password}
              placeholder="Enter new password"
              disabled={isUpdatingPassword}
            />

            <PasswordStrengthIndicator
              id="settings-password-strength"
              password={password}
            />

            <PasswordInput
              id="settings-confirm-password"
              label="Confirm New Password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }
                if (serverError) setServerError("");
                if (successMessage) setSuccessMessage("");
              }}
              error={errors.confirmPassword}
              placeholder="Re-enter new password"
              disabled={isUpdatingPassword}
            />

            {serverError ? (
              <div
                className="pp-profile-alert pp-profile-alert--error"
                role="alert"
              >
                {serverError}
              </div>
            ) : null}

            {successMessage ? (
              <div
                className="pp-profile-alert pp-profile-alert--success"
                role="status"
              >
                {successMessage}
              </div>
            ) : null}

            <div className="pp-profile-form__actions">
              <Button
                type="submit"
                loading={isUpdatingPassword}
                disabled={isUpdatingPassword}
              >
                Update Password
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default AccountSettings;
