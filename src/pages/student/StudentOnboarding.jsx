import { useState } from "react";
import { ArrowLeft, CheckCircle2, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import Card from "../../components/ui/Card.jsx";
import Checkbox from "../../components/ui/Checkbox.jsx";
import ErrorState from "../../components/ui/ErrorState.jsx";
import Input from "../../components/ui/Input.jsx";
import Select from "../../components/ui/Select.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { toast } from "../../components/ui/toast.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useStudentProfile } from "../../hooks/useStudentProfile.js";
import { ENGINEERING_BRANCHES } from "../../shared/constants/branches.js";
import { DOMAINS } from "../../shared/constants/domains.js";
import { toAppError } from "../../shared/errors.js";
import {
  validatePreferencesFields,
  validateProfileFields,
} from "../../shared/utils/validators.js";
import "./StudentProfile.css";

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

function buildOnboardingState(profile, preferences, user) {
  return {
    fullName: profile?.full_name || user?.user_metadata?.full_name || "",
    collegeName: profile?.college_name || "",
    branch: profile?.branch || "",
    graduationYear:
      profile?.graduation_year !== null && profile?.graduation_year !== undefined
        ? String(profile.graduation_year)
        : "",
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
 * Guided Student Onboarding page updating academic profile and study preferences together.
 */
function StudentOnboarding() {
  usePageTitle(
    "Student Onboarding",
    "Configure your PlacementPilot academic background, target role, and daily study goal."
  );

  const navigate = useNavigate();
  const {
    user,
    profile,
    preferences,
    isLoading,
    error,
    refetch,
    completeOnboarding,
    isCompletingOnboarding,
  } = useStudentProfile();

  const baseValues = buildOnboardingState(profile, preferences, user);
  const [draft, setDraft] = useState(null);
  const values = draft ? { ...baseValues, ...draft } : baseValues;
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");

  if (isLoading) {
    return (
      <div
        className="pp-profile-page"
        role="status"
        aria-live="polite"
        aria-label="Loading onboarding setup"
      >
        <Card>
          <div style={{ display: "grid", gap: "12px" }}>
            <Skeleton width="45%" height="1.5rem" />
            <Skeleton width="75%" height="1rem" />
            <Skeleton width="100%" height="2.6rem" />
            <Skeleton width="100%" height="2.6rem" />
          </div>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pp-profile-page">
        <Card>
          <ErrorState
            title="Unable to load onboarding setup"
            message={error.message || "We could not load your profile records."}
            onRetry={() => refetch()}
            retryLabel="Retry Loading Onboarding"
          />
        </Card>
      </div>
    );
  }

  const branchOptions = [
    { value: "", label: "Not specified" },
    ...ENGINEERING_BRANCHES.map((branch) => ({ value: branch, label: branch })),
  ];
  if (values.branch && !ENGINEERING_BRANCHES.includes(values.branch)) {
    branchOptions.push({ value: values.branch, label: values.branch });
  }

  function handleChange(field, nextValue) {
    setDraft((prev) => ({ ...(prev ?? {}), [field]: nextValue }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (serverError) setServerError("");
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
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    const profileErrors = validateProfileFields({
      fullName: values.fullName,
      collegeName: values.collegeName,
      branch: values.branch,
      graduationYear: values.graduationYear,
    });
    const prefErrors = validatePreferencesFields({
      targetRole: values.targetRole,
      targetGraduationMonth: values.targetGraduationMonth,
      preferredDomains: values.preferredDomains,
      dailyStudyMinutes: values.dailyStudyMinutes,
    });

    const combinedErrors = { ...profileErrors, ...prefErrors };
    if (Object.keys(combinedErrors).length > 0) {
      setErrors(combinedErrors);
      return;
    }

    try {
      await completeOnboarding({
        profileValues: {
          fullName: values.fullName,
          collegeName: values.collegeName || null,
          branch: values.branch || null,
          graduationYear: values.graduationYear || null,
          avatarUrl: profile?.avatar_url ?? null,
        },
        preferenceValues: {
          targetRole: values.targetRole || null,
          targetGraduationMonth: values.targetGraduationMonth || null,
          preferredDomains: values.preferredDomains,
          dailyStudyMinutes: Number(values.dailyStudyMinutes),
        },
      });
      toast.success("Onboarding setup saved.");
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      const appError = toAppError(
        err,
        "Unable to save your onboarding details."
      );
      setServerError(appError.message);
      toast.error(appError.message);
    }
  }

  const onboardingDone = Boolean(preferences?.onboarding_completed);

  return (
    <div className="pp-profile-page">
      <div className="pp-profile-nav-bar">
        <Link to={ROUTES.DASHBOARD} className="pp-profile-nav-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Dashboard</span>
        </Link>
        <Link to={ROUTES.PROFILE} className="pp-profile-nav-link">
          <span>Go to Full Profile</span>
        </Link>
      </div>

      <Card className="pp-profile-summary" elevated>
        <div className="pp-profile-summary__main">
          <div className="pp-profile-summary__copy">
            <div className="pp-profile-summary__meta">
              <Sparkles size={14} aria-hidden="true" />
              <span>Guided Study Setup</span>
            </div>
            <h1 className="pp-profile-summary__name">
              Tailor Your PlacementPilot Plan
            </h1>
            <p className="pp-profile-card__subtitle">
              Share your academic timeline and focus domains so your dashboard
              highlights relevant preparation goals.
            </p>
          </div>
          <Badge variant={onboardingDone ? "success" : "info"}>
            <CheckCircle2 size={13} aria-hidden="true" />
            <span>
              {onboardingDone ? "Onboarding Complete" : "Setup In Progress"}
            </span>
          </Badge>
        </div>
      </Card>

      <Card className="pp-profile-card">
        <form className="pp-profile-form" onSubmit={handleSubmit} noValidate>
          <div className="pp-profile-card__header">
            <div>
              <h2 className="pp-profile-card__title">1. Academic Information</h2>
              <p className="pp-profile-card__subtitle">
                Saved to your PlacementPilot student profile
              </p>
            </div>
          </div>

          <Input
            id="onboard-full-name"
            label="Full Name"
            required
            value={values.fullName}
            onChange={(e) => handleChange("fullName", e.target.value)}
            error={errors.fullName}
            disabled={isCompletingOnboarding}
          />

          <div className="pp-profile-form__row">
            <Input
              id="onboard-college-name"
              label="College / University"
              value={values.collegeName}
              onChange={(e) => handleChange("collegeName", e.target.value)}
              error={errors.collegeName}
              placeholder="e.g., NIT Trichy"
              disabled={isCompletingOnboarding}
            />

            <Select
              id="onboard-branch"
              label="Branch / Department"
              options={branchOptions}
              value={values.branch}
              onChange={(e) => handleChange("branch", e.target.value)}
              error={errors.branch}
              disabled={isCompletingOnboarding}
            />
          </div>

          <div className="pp-profile-form__row">
            <Input
              id="onboard-grad-year"
              label="Graduation Year"
              type="number"
              min={1990}
              max={2100}
              value={values.graduationYear}
              onChange={(e) => handleChange("graduationYear", e.target.value)}
              error={errors.graduationYear}
              placeholder="e.g., 2027"
              disabled={isCompletingOnboarding}
            />

            <Select
              id="onboard-grad-month"
              label="Target Placement Month"
              options={MONTH_OPTIONS}
              value={values.targetGraduationMonth}
              onChange={(e) =>
                handleChange("targetGraduationMonth", e.target.value)
              }
              error={errors.targetGraduationMonth}
              disabled={isCompletingOnboarding}
            />
          </div>

          <div className="pp-profile-card__header">
            <div>
              <h2 className="pp-profile-card__title">2. Preparation Preferences</h2>
              <p className="pp-profile-card__subtitle">
                Choose your target role, domains, and daily study commitment
              </p>
            </div>
          </div>

          <div className="pp-profile-form__row">
            <Input
              id="onboard-target-role"
              label="Target Role"
              value={values.targetRole}
              onChange={(e) => handleChange("targetRole", e.target.value)}
              error={errors.targetRole}
              placeholder="e.g., Software Development Engineer"
              disabled={isCompletingOnboarding}
            />

            <Input
              id="onboard-study-minutes"
              label="Daily Study Goal (minutes)"
              type="number"
              required
              min={10}
              max={720}
              value={values.dailyStudyMinutes}
              onChange={(e) => handleChange("dailyStudyMinutes", e.target.value)}
              error={errors.dailyStudyMinutes}
              hint="Between 10 and 720 minutes/day"
              disabled={isCompletingOnboarding}
            />
          </div>

          <fieldset className="pp-profile-domains" disabled={isCompletingOnboarding}>
            <legend className="pp-field__label">
              Preferred Preparation Domains
            </legend>
            <div className="pp-profile-domains__grid">
              {DOMAINS.map((domain) => (
                <Checkbox
                  key={domain.id}
                  id={`onboard-domain-${domain.id}`}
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

          <div className="pp-profile-form__actions">
            <Button
              type="submit"
              loading={isCompletingOnboarding}
              disabled={isCompletingOnboarding}
            >
              Complete Setup &amp; Continue
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default StudentOnboarding;
