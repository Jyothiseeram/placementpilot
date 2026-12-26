import { useState } from "react";
import { CheckCircle2, GraduationCap, Mail, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import { computeProfileCompletion } from "../../services/profileService.js";
import { formatDate } from "../../shared/utils/format.js";
import { isValidHttpUrl } from "../../shared/utils/validators.js";
import { getProfileInitials } from "../dashboard/dashboardHelpers.js";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import ProgressBar from "../ui/ProgressBar.jsx";

/**
 * Identity summary, account verification badges, and live Profile Completion checklist.
 */
function ProfileSummaryCard({
  user,
  profile,
  preferences,
  studentSkills = [],
  isEmailVerified,
}) {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email ||
    "Student";
  const safeAvatarUrl = isValidHttpUrl(profile?.avatar_url)
    ? profile.avatar_url.trim()
    : null;
  const showAvatarImage = Boolean(
    safeAvatarUrl && failedAvatarUrl !== safeAvatarUrl
  );
  const initials = getProfileInitials(displayName);
  const academicParts = [
    profile?.college_name,
    profile?.branch,
    profile?.graduation_year ? `Class of ${profile.graduation_year}` : null,
  ].filter(Boolean);

  const isAdmin = profile?.role === "admin";
  const isActive = profile?.is_active !== false;
  const onboardingDone = Boolean(preferences?.onboarding_completed);
  const completion = computeProfileCompletion({
    profile,
    preferences,
    studentSkills,
  });

  return (
    <Card className="pp-profile-summary" elevated>
      <div className="pp-profile-summary__main">
        <div className="pp-profile-summary__identity">
          {showAvatarImage ? (
            <img
              src={safeAvatarUrl}
              alt={displayName}
              className="pp-profile-summary__avatar-img"
              onError={() => setFailedAvatarUrl(safeAvatarUrl)}
            />
          ) : (
            <div className="pp-profile-summary__avatar" aria-hidden="true">
              {initials}
            </div>
          )}

          <div className="pp-profile-summary__copy">
            <h2 className="pp-profile-summary__name">{displayName}</h2>
            {user?.email ? (
              <div className="pp-profile-summary__meta">
                <Mail size={14} aria-hidden="true" />
                <span>{user.email}</span>
              </div>
            ) : null}
            <div className="pp-profile-summary__meta">
              <GraduationCap size={14} aria-hidden="true" />
              <span>
                {academicParts.length > 0
                  ? academicParts.join(" · ")
                  : "Academic details not added yet"}
              </span>
            </div>
            {profile?.created_at ? (
              <div className="pp-profile-summary__meta">
                <span>Member since {formatDate(profile.created_at)}</span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="pp-profile-summary__badges">
          <div className="pp-profile-summary__badge-row">
            <Badge variant={isAdmin ? "info" : "primary"}>
              <ShieldCheck size={13} aria-hidden="true" />
              <span>{isAdmin ? "Administrator" : "Student Account"}</span>
            </Badge>
            <Badge variant={isActive ? "success" : "danger"}>
              {isActive ? "Active" : "Inactive"}
            </Badge>
            <Badge variant={isEmailVerified ? "success" : "warning"}>
              {isEmailVerified ? "Email Verified" : "Verification Pending"}
            </Badge>
            <Badge variant={onboardingDone ? "success" : "neutral"}>
              <CheckCircle2 size={13} aria-hidden="true" />
              <span>
                {onboardingDone ? "Onboarding Complete" : "Onboarding Pending"}
              </span>
            </Badge>
          </div>
          {!onboardingDone ? (
            <Link to={ROUTES.ONBOARDING} className="pp-profile-inline-link">
              Launch Guided Onboarding Setup
            </Link>
          ) : null}
        </div>
      </div>

      <div className="pp-profile-completion">
        <ProgressBar
          value={completion.percentage}
          max={100}
          label={`Profile Completion (${completion.completedCount}/${completion.totalCount} milestones)`}
        />
        <div className="pp-profile-completion__items">
          {completion.checklist.map((item) => (
            <Badge
              key={item.key}
              variant={item.completed ? "success" : "neutral"}
            >
              {item.completed ? "✓ " : ""}
              {item.label}
            </Badge>
          ))}
        </div>
      </div>
    </Card>
  );
}

export default ProfileSummaryCard;
