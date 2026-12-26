import { Link } from "react-router-dom";
import { ArrowRight, Cpu } from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import { formatDate, formatPercent } from "../../shared/utils/format.js";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import ProgressBar from "../ui/ProgressBar.jsx";

/**
 * Technical preparation roadmap progress and question review metrics from real DB records.
 */
function InterviewProgress({ interviewProgress, technicalRoadmapProgress }) {
  const {
    completedSessions = 0,
    pendingActivities = 0,
    totalActivities = 0,
    completionPercentage = 0,
    reviewedCount = 0,
    availableCount = 0,
    assessmentCount = 0,
    averageAssessmentScore = null,
    recentInterviewAttempt = null,
  } = interviewProgress || {};

  const {
    totalTopics = 0,
    completedTopics = 0,
    completionPercentage: topicCompletionPercentage = 0,
    nextTopic = null,
  } = technicalRoadmapProgress || {};

  const hasTopics = totalTopics > 0;
  const effectiveCompleted = hasTopics ? completedTopics : completedSessions;
  const effectiveTotal = hasTopics ? totalTopics : totalActivities;
  const effectivePending = hasTopics
    ? Math.max(0, totalTopics - completedTopics)
    : pendingActivities;
  const effectivePct = hasTopics
    ? topicCompletionPercentage
    : completionPercentage;
  const hasData =
    hasTopics ||
    totalActivities > 0 ||
    reviewedCount > 0 ||
    assessmentCount > 0 ||
    Boolean(recentInterviewAttempt);

  return (
    <Card className="pp-dash-card">
      <div className="pp-dash-card__header">
        <div>
          <h2 className="pp-dash-card__title">Technical Preparation</h2>
          <p className="pp-dash-card__subtitle">
            Core CS topic roadmap completion and technical question readiness
          </p>
        </div>
        <Link to={ROUTES.INTERVIEW_TECHNICAL} className="pp-dash-card__link">
          <span>Technical Roadmap</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {!hasData ? (
        <EmptyState
          icon={<Cpu size={24} />}
          title="No technical preparation records yet"
          description="Explore Programming Fundamentals, OOP, DSA, DBMS, OS, and Computer Networks to track completion here."
          action={
            <Link to={ROUTES.INTERVIEW_TECHNICAL} className="pp-dash-cta-link">
              Open Technical Preparation
            </Link>
          }
        />
      ) : (
        <div className="pp-dash-interview">
          <ProgressBar
            value={effectivePct}
            max={100}
            label={`Technical Topics (${effectiveCompleted}/${effectiveTotal} completed)`}
          />

          {nextTopic ? (
            <Link to={nextTopic.to} className="pp-dash-card__link">
              <span>Next topic: {nextTopic.title}</span>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          ) : null}

          <div className="pp-dash-metrics-row">
            <div className="pp-dash-metric">
              <span className="pp-dash-metric__value">{effectiveCompleted}</span>
              <span className="pp-dash-metric__label">Topics Done</span>
            </div>
            <div className="pp-dash-metric">
              <span className="pp-dash-metric__value">{effectivePending}</span>
              <span className="pp-dash-metric__label">Remaining</span>
            </div>
            <div className="pp-dash-metric">
              <span className="pp-dash-metric__value">
                {assessmentCount > 0 && averageAssessmentScore !== null
                  ? formatPercent(averageAssessmentScore)
                  : `${reviewedCount}/${availableCount}`}
              </span>
              <span className="pp-dash-metric__label">
                {assessmentCount > 0
                  ? `Avg Score (${assessmentCount})`
                  : "Questions Reviewed"}
              </span>
            </div>
          </div>

          {recentInterviewAttempt ? (
            <div className="pp-dash-recent-chip">
              <div>
                <span className="pp-dash-recent-chip__label">
                  Latest Technical Activity
                </span>
                <div className="pp-dash-recent-chip__title">
                  {recentInterviewAttempt.title}
                </div>
                <span className="pp-dash-recent-chip__time">
                  {formatDate(recentInterviewAttempt.timestamp)}
                </span>
              </div>
              <Badge
                variant={
                  recentInterviewAttempt.status === "solved" ||
                  recentInterviewAttempt.status === "reviewed"
                    ? "success"
                    : "info"
                }
              >
                {recentInterviewAttempt.status}
              </Badge>
            </div>
          ) : null}
        </div>
      )}
    </Card>
  );
}

export default InterviewProgress;
