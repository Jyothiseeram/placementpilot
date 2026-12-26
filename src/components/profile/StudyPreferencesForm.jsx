import { useState } from "react";
import { DOMAINS } from "../../shared/constants/domains.js";
import { toAppError } from "../../shared/errors.js";
import { validatePreferencesFields } from "../../shared/utils/validators.js";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import Checkbox from "../ui/Checkbox.jsx";
import Input from "../ui/Input.jsx";
import Select from "../ui/Select.jsx";
import { toast } from "../ui/toast.js";

const MONTH_OPTIONS = [
  { value: "", label: "Not specified" },
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

function buildInitialPreferences(preferences) {
  return {
    targetRole: preferences?.target_role || "",
    targetGraduationMonth:
      preferences?.target_graduation_month !== null &&
      preferences?.target_graduation_month !== undefined
        ? String(preferences.target_graduation_month)
        : "",
    preferredDomains: Array.isArray(preferences?.preferred_domains)
      ? preferences.preferred_domains
      : [],
    dailyStudyMinutes:
      preferences?.daily_study_minutes !== null &&
      preferences?.daily_study_minutes !== undefined
        ? String(preferences.daily_study_minutes)
        : "60",
  };
}

/**
 * Editable form for public.student_preferences (target role, graduation month,
 * preferred domains, and daily study goal).
 */
function StudyPreferencesForm({
  preferences,
  onSave,
  isSaving = false,
  submitLabel = "Save Study Preferences",
}) {
  const baseValues = buildInitialPreferences(preferences);
  const [draft, setDraft] = useState(null);
  const values = draft ? { ...baseValues, ...draft } : baseValues;
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");

  function handleFieldChange(field, nextValue) {
    setDraft((prev) => ({ ...(prev ?? {}), [field]: nextValue }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (serverError) setServerError("");
    if (saveSuccess) setSaveSuccess("");
  }

  function handleDomainToggle(domainId) {
    setDraft((prev) => {
      const currentDomains = prev?.preferredDomains ?? baseValues.preferredDomains;
      const exists = currentDomains.includes(domainId);
      const nextDomains = exists
        ? currentDomains.filter((item) => item !== domainId)
        : [...currentDomains, domainId];
      return { ...(prev ?? {}), preferredDomains: nextDomains };
    });
    if (errors.preferredDomains) {
      setErrors((prev) => ({ ...prev, preferredDomains: undefined }));
    }
    if (serverError) setServerError("");
    if (saveSuccess) setSaveSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");
    setSaveSuccess("");

    const validationErrors = validatePreferencesFields(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      await onSave({
        targetRole: values.targetRole || null,
        targetGraduationMonth: values.targetGraduationMonth || null,
        preferredDomains: values.preferredDomains,
        dailyStudyMinutes: Number(values.dailyStudyMinutes),
        onboardingCompleted: true,
      });
      setDraft(null);
      setSaveSuccess("Study preferences saved.");
      toast.success("Study preferences saved.");
    } catch (err) {
      const appError = toAppError(err, "Unable to save your study preferences.");
      setServerError(appError.message);
      toast.error(appError.message);
    }
  }

  return (
    <Card className="pp-profile-card">
      <div className="pp-profile-card__header">
        <div>
          <h2 className="pp-profile-card__title">Study Goals &amp; Preferences</h2>
          <p className="pp-profile-card__subtitle">
            Customize your target placement role, focus areas, and daily study time
          </p>
        </div>
        <Badge variant={preferences ? "info" : "neutral"}>
          {preferences ? "Configured" : "Not saved yet"}
        </Badge>
      </div>

      <form className="pp-profile-form" onSubmit={handleSubmit} noValidate>
        <Input
          id="pref-target-role"
          label="Target Role"
          value={values.targetRole}
          onChange={(e) => handleFieldChange("targetRole", e.target.value)}
          error={errors.targetRole}
          placeholder="e.g., Software Development Engineer"
          disabled={isSaving}
        />

        <div className="pp-profile-form__row">
          <Select
            id="pref-grad-month"
            label="Target Placement / Graduation Month"
            options={MONTH_OPTIONS}
            value={values.targetGraduationMonth}
            onChange={(e) =>
              handleFieldChange("targetGraduationMonth", e.target.value)
            }
            error={errors.targetGraduationMonth}
            disabled={isSaving}
          />

          <Input
            id="pref-study-minutes"
            label="Daily Study Goal (minutes)"
            type="number"
            required
            min={10}
            max={720}
            value={values.dailyStudyMinutes}
            onChange={(e) =>
              handleFieldChange("dailyStudyMinutes", e.target.value)
            }
            error={errors.dailyStudyMinutes}
            hint="10 to 720 minutes/day"
            disabled={isSaving}
          />
        </div>

        <fieldset className="pp-profile-domains" disabled={isSaving}>
          <legend className="pp-field__label">
            Preferred Preparation Domains
          </legend>
          <div className="pp-profile-domains__grid">
            {DOMAINS.map((domain) => (
              <Checkbox
                key={domain.id}
                id={`pref-domain-${domain.id}`}
                label={domain.label}
                checked={values.preferredDomains.includes(domain.id)}
                onChange={() => handleDomainToggle(domain.id)}
              />
            ))}
          </div>
          {errors.preferredDomains ? (
            <span className="pp-field__error" role="alert">
              {errors.preferredDomains}
            </span>
          ) : null}
        </fieldset>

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

export default StudyPreferencesForm;
