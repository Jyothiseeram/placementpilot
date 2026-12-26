import { ArrowRight, Bookmark } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate } from "../../shared/utils/format.js";
import Badge from "../ui/Badge.jsx";
import "./AptitudeComponents.css";

const DIFFICULTY_VARIANTS = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

const ATTEMPT_META = {
  correct: { label: "Correct", variant: "success" },
  incorrect: { label: "Attempted (Incorrect)", variant: "warning" },
  unattempted: { label: "Unattempted", variant: "neutral" },
};

/**
 * Discovery card for a single published aptitude question.
 */
function AptitudeQuestionCard({
  question,
  onToggleBookmark,
  isBookmarkPending = false,
}) {
  const attemptMeta =
    ATTEMPT_META[question.attemptStatus] || ATTEMPT_META.unattempted;

  return (
    <article className="pp-apt-q-card">
      <div className="pp-apt-q-card__main">
        <Link
          to={`/app/practice/aptitude/${question.slug}`}
          className="pp-apt-q-card__title"
        >
          {question.title}
        </Link>

        <div className="pp-apt-q-card__badges">
          <Badge variant="primary">{question.category}</Badge>
          <Badge
            variant={DIFFICULTY_VARIANTS[question.difficulty] || "neutral"}
          >
            {question.difficultyLabel}
          </Badge>
          <Badge variant={attemptMeta.variant}>{attemptMeta.label}</Badge>
        </div>

        {question.attemptCount > 0 ? (
          <div className="pp-apt-q-card__meta">
            {question.attemptCount}{" "}
            {question.attemptCount === 1 ? "attempt" : "attempts"}
            {question.latestScore !== null
              ? ` · Last score: ${question.latestScore}%`
              : ""}
            {question.latestAttemptAt
              ? ` · ${formatDate(question.latestAttemptAt)}`
              : ""}
          </div>
        ) : null}
      </div>

      <div className="pp-apt-q-card__actions">
        <button
          type="button"
          className={`pp-apt-bookmark-btn ${
            question.isBookmarked ? "pp-apt-bookmark-btn--active" : ""
          }`.trim()}
          aria-pressed={question.isBookmarked}
          aria-label={
            question.isBookmarked
              ? `Remove bookmark for ${question.title}`
              : `Bookmark ${question.title}`
          }
          disabled={isBookmarkPending}
          onClick={() => onToggleBookmark(question.id)}
        >
          <Bookmark size={14} aria-hidden="true" />
          <span>{question.isBookmarked ? "Saved" : "Bookmark"}</span>
        </button>

        <Link
          to={`/app/practice/aptitude/${question.slug}`}
          className="pp-apt-cta"
        >
          <span>{question.hasAttempted ? "Review / Retry" : "Practice"}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export default AptitudeQuestionCard;
