import { Link } from "react-router-dom";
import { ArrowRight, BookOpenCheck } from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import ProgressBar from "../ui/ProgressBar.jsx";

/**
 * Learning progress overview and per-roadmap breakdown computed from actual DB records.
 */
function ProgressOverview({ learningProgress }) {
  const {
    overallPercentage = 0,
    completedCount = 0,
    inProgressCount = 0,
    pendingCount = 0,
    totalCount = 0,
    roadmaps = [],
  } = learningProgress || {};

  return (
    <Card className="pp-dash-card">
      <div className="pp-dash-card__header">
        <div>
          <h2 className="pp-dash-card__title">Technical &amp; Application Progress</h2>
          <p className="pp-dash-card__subtitle">
            Topic completion across Aptitude and Technical Preparation
          </p>
        </div>
        <Link to={ROUTES.COMPANY_APPLICATIONS} className="pp-dash-card__link">
          <span>Company Applications</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {totalCount === 0 ? (
        <EmptyState
          icon={<BookOpenCheck size={24} />}
          title="No active roadmap milestones yet"
          description="Published learning roadmaps and your completed topics will appear here as soon as you begin."
          action={
            <Link to={ROUTES.INTERVIEW_TECHNICAL} className="pp-dash-cta-link">
              Open Technical Preparation
            </Link>
          }
        />
      ) : (
        <div className="pp-dash-progress">
          <ProgressBar
            value={overallPercentage}
            max={100}
            label="Overall Learning Completion"
          />

          <div className="pp-dash-metrics-row">
            <div className="pp-dash-metric">
              <span className="pp-dash-metric__value">{completedCount}</span>
              <span className="pp-dash-metric__label">Completed</span>
            </div>
            <div className="pp-dash-metric">
              <span className="pp-dash-metric__value">{inProgressCount}</span>
              <span className="pp-dash-metric__label">In Progress</span>
            </div>
            <div className="pp-dash-metric">
              <span className="pp-dash-metric__value">{pendingCount}</span>
              <span className="pp-dash-metric__label">Pending</span>
            </div>
          </div>

          <div className="pp-dash-roadmap-list">
            {roadmaps.slice(0, 4).map((rm) => (
              <div key={rm.id} className="pp-dash-roadmap-item">
                <div className="pp-dash-roadmap-item__top">
                  <Link
                    to={
                      rm.domain === "aptitude"
                        ? ROUTES.APTITUDE_HOME
                        : ROUTES.INTERVIEW_TECHNICAL
                    }
                    className="pp-dash-roadmap-item__title"
                  >
                    {rm.title}
                  </Link>
                  <Badge variant="primary">{rm.domainLabel}</Badge>
                </div>
                <ProgressBar
                  value={rm.percentage}
                  max={100}
                  label={`${rm.completed} of ${rm.total} topics completed`}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

export default ProgressOverview;
