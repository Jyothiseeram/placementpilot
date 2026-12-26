import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CheckCircle2, Clock } from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import { formatDate } from "../../shared/utils/format.js";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";

const TOPIC_STATUS_BADGE = {
  completed: { label: "Completed", variant: "success" },
  in_progress: { label: "In Progress", variant: "info" },
  not_started: { label: "Not Started", variant: "neutral" },
};

/**
 * Displays recently accessed Aptitude & Technical preparation topics with direct resumption links.
 */
function RecentPreparationTopics({
  recentTopics = [],
  aptitudeRoadmapProgress,
  technicalRoadmapProgress,
}) {
  const safeTopics = Array.isArray(recentTopics) ? recentTopics : [];
  const nextAptitude = aptitudeRoadmapProgress?.nextTopic || null;
  const nextTechnical = technicalRoadmapProgress?.nextTopic || null;

  return (
    <Card className="pp-dash-card">
      <div className="pp-dash-card__header">
        <div>
          <h2 className="pp-dash-card__title">Recently Accessed Topics</h2>
          <p className="pp-dash-card__subtitle">
            Continue Aptitude Practice and Technical Preparation where you left off
          </p>
        </div>
        <Link to={ROUTES.INTERVIEW_TECHNICAL} className="pp-dash-card__link">
          <span>Browse Topics</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {safeTopics.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={24} />}
          title="No topics accessed yet"
          description="Open an Aptitude Practice or Technical Preparation topic to start tracking completion across your company applications."
          action={
            <div className="pp-dash-empty-actions">
              <Link
                to={nextAptitude?.to || ROUTES.APTITUDE_HOME}
                className="pp-dash-cta-link"
              >
                Start Aptitude Roadmap
              </Link>
              <Link
                to={nextTechnical?.to || ROUTES.INTERVIEW_TECHNICAL}
                className="pp-dash-cta-secondary"
              >
                Start Technical Roadmap
              </Link>
            </div>
          }
        />
      ) : (
        <div className="pp-dash-recent-topics-wrap">
          <ul className="pp-dash-timeline">
            {safeTopics.map((topic) => {
              const badge =
                TOPIC_STATUS_BADGE[topic.status] || TOPIC_STATUS_BADGE.not_started;
              return (
                <li key={topic.id} className="pp-dash-timeline__item">
                  <span className="pp-dash-timeline__icon" aria-hidden="true">
                    {topic.status === "completed" ? (
                      <CheckCircle2 size={15} />
                    ) : (
                      <Clock size={15} />
                    )}
                  </span>
                  <div className="pp-dash-timeline__body">
                    <Link to={topic.to} className="pp-dash-timeline__title">
                      {topic.title}
                    </Link>
                    <div className="pp-dash-timeline__meta">
                      <span>{topic.category}</span>
                      {topic.timestamp ? (
                        <span>· {formatDate(topic.timestamp)}</span>
                      ) : null}
                    </div>
                  </div>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}

export default RecentPreparationTopics;
