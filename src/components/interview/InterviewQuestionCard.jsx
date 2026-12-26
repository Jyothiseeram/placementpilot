import { ArrowRight, Bookmark, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate } from "../../shared/utils/format.js";
import Badge from "../ui/Badge.jsx";
import "./InterviewComponents.css";

const DIFFICULTY_VARIANTS = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

const STATUS_META = {
  reviewed: { label: "Reviewed", variant: "success" },
  attempted: { label: "Attempted", variant: "info" },
  not_started: { label: "Not Started", variant: "neutral" },
};

/**
 * Discovery card for a single published Technical or HR interview question.
 */
function InterviewQuestionCard({
  question,
  basePath = "/app/interview/technical",
  onToggleBookmark,
  isBookmarkPending = false,
}) {
  const statusMeta =
    STATUS_META[question.practiceStatus] || STATUS_META.not_started;
  const detailPath = `${basePath}/${question.slug}`;

  return (
    <article className="pp-int-q-card">
      <div className="pp-int-q-card__main">
        <Link to={detailPath} className="pp-int-q-card__title">
          {question.title}
        </Link>

        <div className="pp-int-q-card__badges">
          <Badge variant="primary">{question.topic}</Badge>
          <Badge
            variant={DIFFICULTY_VARIANTS[question.difficulty] || "neutral"}
          >
            {question.difficultyLabel}
          </Badge>
          <Badge variant="neutral">{question.questionType}</Badge>
          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
        </div>

        {question.estimatedMinutes || question.attemptCount > 0 ? (
          <div className="pp-int-q-card__meta">
            {question.estimatedMinutes ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                <Clock size={12} aria-hidden="true" />
                {question.estimatedMinutes} min prep
              </span>
            ) : null}
            {question.attemptCount > 0 ? (
              <span>
                {question.attemptCount}{" "}
                {question.attemptCount === 1 ? "saved response" : "saved responses"}
                {question.latestUpdatedAt
                  ? ` · Updated ${formatDate(question.latestUpdatedAt)}`
                  : ""}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="pp-int-q-card__actions">
        <button
          type="button"
          className={`pp-int-bookmark-btn ${
            question.isBookmarked ? "pp-int-bookmark-btn--active" : ""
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

        <Link to={detailPath} className="pp-int-cta">
          <span>
            {question.practiceStatus === "reviewed"
              ? "Review Notes"
              : question.practiceStatus === "attempted"
                ? "Continue"
                : "Practice"}
          </span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export default InterviewQuestionCard;
