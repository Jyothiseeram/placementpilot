import { Link } from "react-router-dom";
import { ArrowRight, Brain } from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import { formatDate, formatPercent } from "../../shared/utils/format.js";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import ProgressBar from "../ui/ProgressBar.jsx";

/**
 * Aptitude preparation roadmap progress and evaluated aptitude attempt statistics.
 */
function AptitudeStatistics({ aptitudeStats, aptitudeRoadmapProgress }) {
  const {
    availableQuestions = 0,
    attemptedQuestions = 0,
    solvedQuestions = 0,
    easySolved = 0,
    mediumSolved = 0,
    hardSolved = 0,
    totalAttempts = 0,
    accuracyPercentage = 0,
    recentAttempt = null,
  } = aptitudeStats || {};

  const {
    totalTopics = 0,
    completedTopics = 0,
    completionPercentage = 0,
    nextTopic = null,
  } = aptitudeRoadmapProgress || {};

  const hasStarted = totalAttempts > 0;
  const hasTopics = totalTopics > 0;
  const recentLink = recentAttempt?.slug
    ? `/app/practice/aptitude/${recentAttempt.slug}`
    : ROUTES.APTITUDE_HOME;

  return (
    <Card className="pp-dash-card">
      <div className="pp-dash-card__header">
        <div>
          <h2 className="pp-dash-card__title">Aptitude Preparation</h2>
          <p className="pp-dash-card__subtitle">
            Topic roadmap completion, unique questions solved, and accuracy
          </p>
        </div>
        <Link to={ROUTES.APTITUDE_HOME} className="pp-dash-card__link">
          <span>Aptitude Roadmap</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {hasTopics ? (
        <div className="pp-dash-topic-prog-box">
          <ProgressBar
            value={completionPercentage}
            max={100}
            label={`Aptitude Topics (${completedTopics}/${totalTopics} completed)`}
          />
          {nextTopic ? (
            <Link to={nextTopic.to} className="pp-dash-card__link">
              <span>Next topic: {nextTopic.title}</span>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      ) : null}

      {!hasStarted && !hasTopics ? (
        <EmptyState
          icon={<Brain size={24} />}
          title={
            availableQuestions > 0
              ? "No aptitude submissions yet"
              : "Aptitude practice not started yet"
          }
          description={
            availableQuestions > 0
              ? `${availableQuestions} published aptitude questions are ready. Submit an answer to track unique solves and accuracy.`
              : "Your unique aptitude solves, accuracy percentage, and recent attempts will appear here."
          }
          action={
            <Link to={ROUTES.APTITUDE_HOME} className="pp-dash-cta-link">
              Open Aptitude Practice
            </Link>
          }
        />
      ) : !hasStarted && hasTopics ? (
        <div className="pp-dash-metrics-row">
          <div className="pp-dash-metric">
            <span className="pp-dash-metric__value">{completedTopics}</span>
            <span className="pp-dash-metric__label">Topics Done</span>
          </div>
          <div className="pp-dash-metric">
            <span className="pp-dash-metric__value">{availableQuestions}</span>
            <span className="pp-dash-metric__label">MCQs Ready</span>
          </div>
          <div className="pp-dash-metric">
            <span className="pp-dash-metric__value">{solvedQuestions}</span>
            <span className="pp-dash-metric__label">Solved</span>
          </div>
        </div>
      ) : (
        <div className="pp-dash-coding">
          <div className="pp-dash-metrics-row">
            <div className="pp-dash-metric">
              <span className="pp-dash-metric__value">{solvedQuestions}</span>
              <span className="pp-dash-metric__label">Unique Solved</span>
            </div>
            <div className="pp-dash-metric">
              <span className="pp-dash-metric__value">{attemptedQuestions}</span>
              <span className="pp-dash-metric__label">Attempted</span>
            </div>
            <div className="pp-dash-metric">
              <span className="pp-dash-metric__value">
                {formatPercent(accuracyPercentage)}
              </span>
              <span className="pp-dash-metric__label">Accuracy</span>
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
                  Latest Aptitude Activity
                </span>
                <Link
                  to={recentLink}
                  className="pp-dash-recent-chip__title"
                  style={{ display: "block" }}
                >
                  {recentAttempt.questionTitle}
                </Link>
                <span className="pp-dash-recent-chip__time">
                  {formatDate(recentAttempt.timestamp)}
                </span>
              </div>
              <Badge
                variant={
                  recentAttempt.isCorrect || recentAttempt.status === "solved"
                    ? "success"
                    : "warning"
                }
              >
                {recentAttempt.isCorrect || recentAttempt.status === "solved"
                  ? "Solved"
                  : "Attempted"}
              </Badge>
            </div>
          ) : null}
        </div>
      )}
    </Card>
  );
}

export default AptitudeStatistics;
