import { Bookmark, CheckCircle2, FileQuestion, PenTool } from "lucide-react";
import "./InterviewComponents.css";

/**
 * Displays four real-data KPI cards for Technical Preparation:
 * Available Questions, Unique Questions Attempted, Questions Reviewed, and Bookmarked Topics.
 */
function InterviewStats({
  stats,
  hasRoadmap = false,
  label = "Technical preparation statistics",
}) {
  const safeStats = stats || {
    availableQuestions: 0,
    attemptedQuestions: 0,
    reviewedQuestions: 0,
    bookmarkedQuestions: 0,
    bookmarkedTopics: 0,
  };

  const bookmarkValue = hasRoadmap
    ? (safeStats.bookmarkedTopics ?? 0)
    : (safeStats.bookmarkedTopics ?? safeStats.bookmarkedQuestions ?? 0);

  return (
    <section className="pp-int-stats-grid" aria-label={label}>
      <div className="pp-int-stat-card">
        <div className="pp-int-stat-card__top">
          <span className="pp-int-stat-card__label">Available Questions</span>
          <span className="pp-int-stat-card__icon" aria-hidden="true">
            <FileQuestion size={16} />
          </span>
        </div>
        <span className="pp-int-stat-card__value">
          {safeStats.availableQuestions ?? 0}
        </span>
        <span className="pp-int-stat-card__hint">Published prompt bank</span>
      </div>

      <div className="pp-int-stat-card">
        <div className="pp-int-stat-card__top">
          <span className="pp-int-stat-card__label">
            Unique Questions Attempted
          </span>
          <span className="pp-int-stat-card__icon" aria-hidden="true">
            <PenTool size={16} />
          </span>
        </div>
        <span className="pp-int-stat-card__value">
          {safeStats.attemptedQuestions ?? 0}
        </span>
        <span className="pp-int-stat-card__hint">Responses drafted or saved</span>
      </div>

      <div className="pp-int-stat-card pp-int-stat-card--accent">
        <div className="pp-int-stat-card__top">
          <span className="pp-int-stat-card__label">Questions Reviewed</span>
          <span
            className="pp-int-stat-card__icon pp-int-stat-card__icon--accent"
            aria-hidden="true"
          >
            <CheckCircle2 size={16} />
          </span>
        </div>
        <span className="pp-int-stat-card__value">
          {safeStats.reviewedQuestions ?? 0}
        </span>
        <span className="pp-int-stat-card__hint">Self-evaluated answers</span>
      </div>

      <div className="pp-int-stat-card">
        <div className="pp-int-stat-card__top">
          <span className="pp-int-stat-card__label">Bookmarked Topics</span>
          <span className="pp-int-stat-card__icon" aria-hidden="true">
            <Bookmark size={16} />
          </span>
        </div>
        <span className="pp-int-stat-card__value">{bookmarkValue}</span>
        <span className="pp-int-stat-card__hint">Saved for revision</span>
      </div>
    </section>
  );
}

export default InterviewStats;
