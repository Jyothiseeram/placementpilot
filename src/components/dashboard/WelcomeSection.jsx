import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Brain,
  Code2,
  Cpu,
  GraduationCap,
  Plus,
  Sparkles,
  User,
} from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import { isValidHttpUrl } from "../../shared/utils/validators.js";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import { getProfileInitials } from "./dashboardHelpers.js";

/**
 * Personalized welcome banner driven by the authenticated student's database profile.
 */
function WelcomeSection({
  student,
  learningProgress,
  companyOverview,
  hasAnyLearningActivity,
}) {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const fullName = student?.fullName || "Student";
  const safeAvatarUrl = isValidHttpUrl(student?.avatarUrl)
    ? student.avatarUrl.trim()
    : null;
  const showAvatarImage = Boolean(
    safeAvatarUrl && failedAvatarUrl !== safeAvatarUrl
  );
  const initials = getProfileInitials(fullName);
  const academicParts = [
    student?.collegeName,
    student?.branch,
    student?.graduationYear ? `Class of ${student.graduationYear}` : null,
  ].filter(Boolean);

  const percentage =
    companyOverview?.totalApplications > 0
      ? companyOverview.averagePreparationCoverage
      : learningProgress?.overallPercentage ?? 0;
  let learningStatus = "Ready to Begin";
  let statusVariant = "neutral";

  if (hasAnyLearningActivity || percentage > 0) {
    learningStatus =
      percentage >= 100
        ? "Target Ready"
        : `In Progress · ${percentage}% Ready`;
    statusVariant = percentage >= 100 ? "success" : "info";
  }

  return (
    <Card className="pp-dash-welcome" elevated>
      <div className="pp-dash-welcome__main">
        <div className="pp-dash-welcome__identity">
          {showAvatarImage ? (
            <img
              src={safeAvatarUrl}
              alt={fullName}
              className="pp-dash-welcome__avatar-img"
              onError={() => setFailedAvatarUrl(safeAvatarUrl)}
            />
          ) : (
            <div className="pp-dash-welcome__avatar" aria-hidden="true">
              {initials}
            </div>
          )}

          <div className="pp-dash-welcome__copy">
            <div className="pp-dash-welcome__eyebrow">
              <Sparkles size={14} aria-hidden="true" />
              <span>Personalized Workspace</span>
            </div>
            <h1 className="pp-dash-welcome__title">Welcome back, {fullName}</h1>
            <p className="pp-dash-welcome__subtitle">
              {hasAnyLearningActivity
                ? "Track your company applications, Aptitude and Technical roadmaps, and coding practice readiness in one place."
                : "Start by adding a target company application or practicing Aptitude and Technical roadmap topics."}
            </p>

            {academicParts.length > 0 ? (
              <div className="pp-dash-welcome__meta">
                <GraduationCap size={15} aria-hidden="true" />
                <span>{academicParts.join(" · ")}</span>
              </div>
            ) : (
              <div className="pp-dash-welcome__meta">
                <GraduationCap size={15} aria-hidden="true" />
                <Link to={ROUTES.PROFILE} className="pp-dash-inline-link">
                  Add college, branch &amp; graduation year in My Profile
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="pp-dash-welcome__status">
          <span className="pp-dash-welcome__status-label">Learning Status</span>
          <Badge variant={statusVariant}>{learningStatus}</Badge>
          {student?.targetRole ? (
            <span className="pp-dash-welcome__target">
              Target: {student.targetRole}
            </span>
          ) : null}
        </div>
      </div>

      <nav className="pp-dash-quick-actions" aria-label="Quick actions">
        <Link
          to={ROUTES.COMPANY_APPLICATIONS}
          className="pp-dash-quick-btn pp-dash-quick-btn--primary"
        >
          <Plus size={14} aria-hidden="true" />
          <span>Add Company Application</span>
        </Link>
        <Link to={ROUTES.CODING_LIST} className="pp-dash-quick-btn">
          <Code2 size={14} aria-hidden="true" />
          <span>Continue Coding Practice</span>
        </Link>
        <Link to={ROUTES.APTITUDE_HOME} className="pp-dash-quick-btn">
          <Brain size={14} aria-hidden="true" />
          <span>Start Aptitude Practice</span>
        </Link>
        <Link to={ROUTES.INTERVIEW_TECHNICAL} className="pp-dash-quick-btn">
          <Cpu size={14} aria-hidden="true" />
          <span>Continue Technical Prep</span>
        </Link>
        <Link to={ROUTES.PROFILE} className="pp-dash-quick-btn">
          <User size={14} aria-hidden="true" />
          <span>View Profile</span>
        </Link>
      </nav>
    </Card>
  );
}

export default WelcomeSection;
