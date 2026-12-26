import { Link } from "react-router-dom";
import {
  ArrowRight,
  Brain,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Code2,
  Cpu,
  Sparkles,
} from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import { APPLICATION_STATUS_MAP } from "../../shared/constants/companyApplications.js";
import { formatDate } from "../../shared/utils/format.js";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import ProgressBar from "../ui/ProgressBar.jsx";

/**
 * Prioritized Performance Overview KPI strip + Company-Specific Preparation cards
 * derived strictly from real Supabase application, roadmap, coding, and aptitude records.
 */
function CompanyReadinessOverview({
  companyOverview,
  learningProgress,
  codingStats,
  aptitudeStats,
  technicalRoadmapProgress,
}) {
  const {
    totalApplications = 0,
    activeApplications = 0,
    completedRoadmaps = 0,
    averagePreparationCoverage = 0,
    applications = [],
  } = companyOverview || {};

  const overallReadiness =
    totalApplications > 0
      ? averagePreparationCoverage
      : learningProgress?.overallPercentage ?? 0;
  const codingSolved = codingStats?.totalSolved ?? 0;
  const aptitudeAttempted =
    aptitudeStats?.attemptedQuestions ?? aptitudeStats?.totalAttempts ?? 0;
  const technicalProgressPct =
    technicalRoadmapProgress?.completionPercentage ?? 0;

  return (
    <section
      className="pp-dash-company-section"
      aria-label="Performance overview and company readiness"
    >
      <div className="pp-dash-kpi-strip pp-dash-kpi-strip--overview">
        <Card className="pp-dash-kpi-card">
          <div className="pp-dash-kpi-card__top">
            <span className="pp-dash-kpi-card__label">Total Company Applications</span>
            <Building2 size={17} aria-hidden="true" />
          </div>
          <span className="pp-dash-kpi-card__value">{totalApplications}</span>
          <Link to={ROUTES.COMPANIES} className="pp-dash-kpi-card__link">
            <span>Manage applications</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </Card>

        <Card className="pp-dash-kpi-card">
          <div className="pp-dash-kpi-card__top">
            <span className="pp-dash-kpi-card__label">Active Applications</span>
            <Briefcase size={17} aria-hidden="true" />
          </div>
          <span className="pp-dash-kpi-card__value">{activeApplications}</span>
          <span className="pp-dash-kpi-card__hint">
            Planning, applied, assessment, or interviewing
          </span>
        </Card>

        <Card className="pp-dash-kpi-card">
          <div className="pp-dash-kpi-card__top">
            <span className="pp-dash-kpi-card__label">Completed Roadmaps</span>
            <CheckCircle2 size={17} aria-hidden="true" />
          </div>
          <span className="pp-dash-kpi-card__value">{completedRoadmaps}</span>
          <span className="pp-dash-kpi-card__hint">
            100% completed company plans
          </span>
        </Card>

        <Card className="pp-dash-kpi-card">
          <div className="pp-dash-kpi-card__top">
            <span className="pp-dash-kpi-card__label">Coding Solved</span>
            <Code2 size={17} aria-hidden="true" />
          </div>
          <span className="pp-dash-kpi-card__value">{codingSolved}</span>
          <Link to={ROUTES.CODING_LIST} className="pp-dash-kpi-card__link">
            <span>Open Coding</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </Card>

        <Card className="pp-dash-kpi-card">
          <div className="pp-dash-kpi-card__top">
            <span className="pp-dash-kpi-card__label">Aptitude Attempted</span>
            <Brain size={17} aria-hidden="true" />
          </div>
          <span className="pp-dash-kpi-card__value">{aptitudeAttempted}</span>
          <Link to={ROUTES.APTITUDE_HOME} className="pp-dash-kpi-card__link">
            <span>Open Aptitude</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </Card>

        <Card className="pp-dash-kpi-card">
          <div className="pp-dash-kpi-card__top">
            <span className="pp-dash-kpi-card__label">Technical Progress</span>
            <Cpu size={17} aria-hidden="true" />
          </div>
          <span className="pp-dash-kpi-card__value">{technicalProgressPct}%</span>
          <Link to={ROUTES.INTERVIEW_TECHNICAL} className="pp-dash-kpi-card__link">
            <span>Open Technical</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </Card>

        <Card className="pp-dash-kpi-card pp-dash-kpi-card--highlight">
          <div className="pp-dash-kpi-card__top">
            <span className="pp-dash-kpi-card__label">Overall Readiness</span>
            <Sparkles size={17} aria-hidden="true" />
          </div>
          <span className="pp-dash-kpi-card__value">{overallReadiness}%</span>
          <span className="pp-dash-kpi-card__hint">
            {totalApplications > 0
              ? `Across ${totalApplications} target ${
                  totalApplications === 1 ? "company" : "companies"
                }`
              : "Across structured roadmaps"}
          </span>
        </Card>
      </div>

      <Card className="pp-dash-card">
        <div className="pp-dash-card__header">
          <div>
            <h2 className="pp-dash-card__title">Company Preparation Overview</h2>
            <p className="pp-dash-card__subtitle">
              Track target roles, required skills vs gaps, upcoming selection rounds, and roadmap coverage
            </p>
          </div>
          <Link to={ROUTES.COMPANY_APPLICATIONS} className="pp-dash-card__link">
            <span>All Applications</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {applications.length === 0 ? (
          <EmptyState
            icon={<Building2 size={24} />}
            title="No company applications yet"
            description="Add a target company and role to derive required skills, identify gaps, and track a dedicated preparation roadmap."
            action={
              <Link to={ROUTES.COMPANY_APPLICATIONS} className="pp-dash-cta-link">
                Add Company Application
              </Link>
            }
          />
        ) : (
          <div className="pp-dash-company-grid">
            {applications.map((app) => {
              const statusMeta = APPLICATION_STATUS_MAP[app.applicationStatus] || {
                label: app.applicationStatus || "Planning",
                variant: "neutral",
              };
              const gapCount =
                app.skillGapCount ??
                Math.max(0, (app.skillCount || 0) - (app.coveredSkillCount || 0));

              return (
                <article key={app.id} className="pp-dash-company-card">
                  <div className="pp-dash-company-card__top">
                    <div className="pp-dash-company-card__identity">
                      <Link to={app.to} className="pp-dash-roadmap-item__title">
                        {app.companyName} — {app.jobRole}
                      </Link>
                    </div>
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  </div>

                  <ProgressBar
                    value={app.preparationProgress}
                    max={100}
                    label="Company readiness"
                  />

                  <div className="pp-dash-company-card__meta">
                    <span>
                      {app.coveredSkillCount}/{app.skillCount} skills covered
                    </span>
                    {gapCount > 0 ? (
                      <span className="pp-dash-company-card__gap">
                        {gapCount} skill {gapCount === 1 ? "gap" : "gaps"}
                      </span>
                    ) : null}
                    {app.totalTopicsCount > 0 ? (
                      <span>
                        {app.completedTopicsCount}/{app.totalTopicsCount} topics
                      </span>
                    ) : null}
                  </div>

                  {app.upcomingRound ? (
                    <div className="pp-dash-company-card__round">
                      <CalendarClock size={14} aria-hidden="true" />
                      <span>
                        Next round: <strong>{app.upcomingRound.name}</strong>
                        {app.upcomingRound.scheduledAt
                          ? ` (${formatDate(app.upcomingRound.scheduledAt)})`
                          : ""}
                      </span>
                    </div>
                  ) : null}

                  <div className="pp-dash-company-card__footer">
                    <Link to={app.to} className="pp-dash-cta-link">
                      <span>Continue Preparation</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Card>
    </section>
  );
}

export default CompanyReadinessOverview;
