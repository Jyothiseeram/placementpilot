import { useState } from "react";
import { ENGINEERING_BRANCHES } from "../../shared/constants/branches.js";
import { toAppError } from "../../shared/errors.js";
import {
  isValidHttpUrl,
  validateProfileFields,
} from "../../shared/utils/validators.js";
import { getProfileInitials } from "../dashboard/dashboardHelpers.js";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import Input from "../ui/Input.jsx";
import Select from "../ui/Select.jsx";
import { toast } from "../ui/toast.js";

function buildInitialState(profile, user) {
  return {
    fullName:
      profile?.full_name || user?.user_metadata?.full_name || "",
    collegeName: profile?.college_name || "",
    branch: profile?.branch || "",
    graduationYear:
      profile?.graduation_year !== null && profile?.graduation_year !== undefined
        ? String(profile.graduation_year)
        : "",
    avatarUrl: profile?.avatar_url || "",
  };
}

/**
 * Editable form for mutable student identity and academic fields on public.profiles.
 * Privileged fields (role, is_active, id) are never sent or editable.
 */
function AcademicProfileForm({
  profile,
  user,
  onSave,
  isSaving = false,
  submitLabel = "Save Profile",
}) {
  const baseValues = buildInitialState(profile, user);
  const [draft, setDraft] = useState(null);
  const values = draft ? { ...baseValues, ...draft } : baseValues;
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [failedAvatarUrl, setFailedAvatarUrl] = useState("");

  const branchOptions = [
    { value: "", label: "Not specified" },
    ...ENGINEERING_BRANCHES.map((branch) => ({
      value: branch,
      label: branch,
    })),
  ];

  if (
    values.branch &&
    !ENGINEERING_BRANCHES.includes(values.branch)
  ) {
    branchOptions.push({ value: values.branch, label: values.branch });
  }

  function handleChange(field, nextValue) {
    setDraft((prev) => ({ ...(prev ?? {}), [field]: nextValue }));
    if (field === "avatarUrl" && failedAvatarUrl) {
      setFailedAvatarUrl("");
    }
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (serverError) setServerError("");
    if (saveSuccess) setSaveSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");
    setSaveSuccess("");

    const validationErrors = validateProfileFields(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      await onSave({
        fullName: values.fullName,
        collegeName: values.collegeName || null,
        branch: values.branch || null,
        graduationYear: values.graduationYear || null,
        avatarUrl: values.avatarUrl || null,
      });
      setDraft(null);
      setSaveSuccess("Academic profile updated.");
      toast.success("Academic profile updated.");
    } catch (err) {
      const appError = toAppError(err, "Unable to update your profile.");
      setServerError(appError.message);
      toast.error(appError.message);
    }
  }

  const trimmedAvatarUrl = values.avatarUrl.trim();
  const previewValidUrl =
    isValidHttpUrl(trimmedAvatarUrl) && failedAvatarUrl !== trimmedAvatarUrl
      ? trimmedAvatarUrl
      : null;
  const initials = getProfileInitials(values.fullName || user?.email || "Student");

  return (
    <Card className="pp-profile-card">
      <div className="pp-profile-card__header">
        <div>
          <h2 className="pp-profile-card__title">Personal &amp; Academic Details</h2>
          <p className="pp-profile-card__subtitle">
            Keep your student name, college, branch, and graduation year up to date
          </p>
        </div>
      </div>

      <form className="pp-profile-form" onSubmit={handleSubmit} noValidate>
        <div className="pp-profile-avatar-row">
          {previewValidUrl ? (
            <img
              src={previewValidUrl}
              alt="Profile avatar preview"
              className="pp-profile-avatar-preview"
              onError={() => setFailedAvatarUrl(trimmedAvatarUrl)}
            />
          ) : (
            <div className="pp-profile-avatar-fallback" aria-hidden="true">
              {initials}
            </div>
          )}
          <div className="pp-profile-avatar-help">
            <strong>Profile Avatar</strong>
            <span>
              Provide an external <code>https://</code> image link or leave blank
              to display your initials ({initials}).
            </span>
          </div>
        </div>

        <Input
          id="profile-full-name"
          label="Full Name"
          required
          value={values.fullName}
          onChange={(e) => handleChange("fullName", e.target.value)}
          error={errors.fullName}
          placeholder="Enter your full name"
          disabled={isSaving}
        />

        <Input
          id="profile-college-name"
          label="College / University"
          value={values.collegeName}
          onChange={(e) => handleChange("collegeName", e.target.value)}
          error={errors.collegeName}
          placeholder="e.g., NIT Trichy"
          disabled={isSaving}
        />

        <div className="pp-profile-form__row">
          <Select
            id="profile-branch"
            label="Branch / Department"
            options={branchOptions}
            value={values.branch}
            onChange={(e) => handleChange("branch", e.target.value)}
            error={errors.branch}
            disabled={isSaving}
          />

          <Input
            id="profile-grad-year"
            label="Graduation Year"
            type="number"
            min={1990}
            max={2100}
            value={values.graduationYear}
            onChange={(e) => handleChange("graduationYear", e.target.value)}
            error={errors.graduationYear}
            placeholder="e.g., 2027"
            disabled={isSaving}
          />
        </div>

        <Input
          id="profile-avatar-url"
          label="Avatar Image URL"
          type="url"
          value={values.avatarUrl}
          onChange={(e) => handleChange("avatarUrl", e.target.value)}
          error={errors.avatarUrl}
          placeholder="https://example.com/avatar.png"
          hint="Optional http:// or https:// URL"
          disabled={isSaving}
        />

        {serverError ? (
          <div className="pp-profile-alert pp-profile-alert--error" role="alert">
            {serverError}
          </div>
        ) : null}

        {saveSuccess ? (
          <div className="pp-profile-alert pp-profile-alert--success" role="status">
            {saveSuccess}
          </div>
        ) : null}

        <div className="pp-profile-form__actions">
          <Button type="submit" loading={isSaving} disabled={isSaving}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default AcademicProfileForm;
