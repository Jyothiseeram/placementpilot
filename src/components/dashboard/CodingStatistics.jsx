import { Link } from "react-router-dom";
import { ArrowRight, Code2 } from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import { formatDate } from "../../shared/utils/format.js";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";

/**
 * Coding practice statistics derived strictly from authenticated student's coding attempts.
 */
function CodingStatistics({ codingStats }) {
  const {
    availableQuestions = 0,
    totalSolved = 0,
    easySolved = 0,
    mediumSolved = 0,
    hardSolved = 0,
    totalSubmissions = 0,
    recentAttempt = null,
  } = codingStats || {};

  const hasStarted = totalSubmissions > 0;

  return (
    <Card className="pp-dash-card">
      <div className="pp-dash-card__header">
        <div>
          <h2 className="pp-dash-card__title">Coding Practice Statistics</h2>
          <p className="pp-dash-card__subtitle">
            Problems solved by difficulty and recent coding activity
          </p>
        </div>
        <Link to={ROUTES.CODING_LIST} className="pp-dash-card__link">
          <span>Practice Coding</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {!hasStarted ? (
        <EmptyState
          icon={<Code2 size={24} />}
          title={
            availableQuestions > 0
              ? "No coding submissions yet"
              : "Coding practice not started yet"
          }
          description={
            availableQuestions > 0
              ? `${availableQuestions} published coding problems are ready. Solve your first problem to track Easy, Medium, and Hard stats.`
              : "Your solved problems and submission history will appear here once coding questions are attempted."
          }
          action={
            <Link to={ROUTES.CODING_LIST} className="pp-dash-cta-link">
              Open Coding Practice
            </Link>
          }
        />
      ) : (
        <div className="pp-dash-coding">
          <div className="pp-dash-metrics-row">
            <div className="pp-dash-metric">
              <span className="pp-dash-metric__value">{totalSolved}</span>
              <span className="pp-dash-metric__label">Total Solved</span>
            </div>
            <div className="pp-dash-metric">
              <span className="pp-dash-metric__value">{totalSubmissions}</span>
              <span className="pp-dash-metric__label">Submissions</span>
            </div>
          </div>

          <div className="pp-dash-difficulty-grid">
            <div className="pp-dash-diff-box pp-dash-diff-box--easy">
              <span className="pp-dash-diff-box__label">Easy</span>
              <span className="pp-dash-diff-box__value">{easySolved}</span>
            </div>
            <div className="pp-dash-diff-box pp-dash-diff-box--medium">
              <span className="pp-dash-diff-box__label">Medium</span>
              <span className="pp-dash-diff-box__value">{mediumSolved}</span>
            </div>
            <div className="pp-dash-diff-box pp-dash-diff-box--hard">
              <span className="pp-dash-diff-box__label">Hard</span>
              <span className="pp-dash-diff-box__value">{hardSolved}</span>
            </div>
          </div>

          {recentAttempt ? (
            <div className="pp-dash-recent-chip">
              <div>
                <span className="pp-dash-recent-chip__label">
                  Latest Coding Activity
                </span>
                <div className="pp-dash-recent-chip__title">
                  {recentAttempt.questionTitle}
                </div>
                <span className="pp-dash-recent-chip__time">
                  {formatDate(recentAttempt.timestamp)}
                </span>
              </div>
              <Badge
                variant={
                  recentAttempt.status === "solved" ? "success" : "info"
                }
              >
                {recentAttempt.status}
              </Badge>
            </div>
          ) : null}
        </div>
      )}
    </Card>
  );
}

export default CodingStatistics;
