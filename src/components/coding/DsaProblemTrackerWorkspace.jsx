import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Calendar,
  ExternalLink,
  NotebookPen,
  Save,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import { DSA_TRACKER_STATUSES } from "../../data/dsa100Problems.js";
import { toAppError } from "../../shared/errors.js";
import { formatDate } from "../../shared/utils/format.js";
import { isValidHttpUrl } from "../../shared/utils/validators.js";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import { toast } from "../ui/toast.js";

const DIFFICULTY_VARIANTS = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

const TRACKER_STATUS_VARIANTS = {
  not_started: "neutral",
  in_progress: "info",
  solved: "success",
  review: "warning",
};

/**
 * Dedicated Practice Experience for a problem in the 100 DSA Problems – Placement Preparation collection.
 * Preserves original URL, platform attribution, manual status tracking, attempt date, notes, and bookmark.
 * Never fabricates problem descriptions or auto-marks Solved when opening external links.
 */
function DsaProblemTrackerWorkspace({
  workspace,
  onSaveProgress,
  onToggleBookmark,
  isSavingTracker = false,
  isTogglingBookmark = false,
}) {
  const {
    problem,
    trackerProgress,
    isBookmarked,
    previousProblem,
    nextProblem,
  } = workspace;

  const [attemptDateDraft, setAttemptDateDraft] = useState(
    trackerProgress?.attemptDate || ""
  );
  const [notesDraft, setNotesDraft] = useState(
    trackerProgress?.personalNotes || ""
  );
  const [saveNotice, setSaveNotice] = useState("");
  const [saveError, setSaveError] = useState("");

  const currentStatus = trackerProgress?.trackerStatus || "not_started";
  const safeExternalUrl = isValidHttpUrl(problem.externalUrl)
    ? problem.externalUrl.trim()
    : null;
  const solveCtaLabel =
    problem.externalPlatform === "GeeksforGeeks"
      ? "Solve on GeeksforGeeks"
      : problem.externalPlatform === "LeetCode"
        ? "Solve on LeetCode"
        : "Open External Problem";

  async function handleStatusSelect(nextStatus) {
    setSaveError("");
    setSaveNotice("");
    try {
      const saved = await onSaveProgress({
        questionId: problem.id,
        trackerStatus: nextStatus,
        attemptDate: attemptDateDraft || undefined,
        personalNotes: notesDraft,
      });
      if (saved?.attempt_date && !attemptDateDraft) {
        setAttemptDateDraft(saved.attempt_date);
      }
      const label =
        DSA_TRACKER_STATUSES.find((s) => s.value === nextStatus)?.label ||
        nextStatus;
      setSaveNotice(`Status updated to "${label}".`);
      toast.success(`Status updated to "${label}".`);
    } catch (err) {
      const appError = toAppError(err, "Unable to update problem status.");
      setSaveError(appError.message);
      toast.error(appError.message);
    }
  }

  async function handleSaveNotesAndDate(event) {
    event.preventDefault();
    setSaveError("");
    setSaveNotice("");
    try {
      await onSaveProgress({
        questionId: problem.id,
        trackerStatus: currentStatus,
        attemptDate: attemptDateDraft,
        personalNotes: notesDraft,
      });
      setSaveNotice("Personal notes and attempt date saved.");
      toast.success("Progress saved.");
    } catch (err) {
      const appError = toAppError(err, "Unable to save notes and attempt date.");
      setSaveError(appError.message);
      toast.error(appError.message);
    }
  }

  async function handleExternalOpen() {
    try {
      await onSaveProgress({
        questionId: problem.id,
        markOpened: true,
      });
    } catch {
      // Opening the external problem must still work smoothly even if background stamp fails
    }
  }

  async function handleBookmarkClick() {
    setSaveError("");
    try {
      const res = await onToggleBookmark({ questionId: problem.id });
      toast.success(
        res?.isBookmarked ? "Problem saved to bookmarks." : "Bookmark removed."
      );
    } catch (err) {
      const appError = toAppError(err, "Unable to update bookmark.");
      setSaveError(appError.message);
      toast.error(appError.message);
    }
  }

  return (
    <div className="pp-coding-page">
      <div className="pp-coding-nav-bar">
        <Link to={ROUTES.CODING_LIST} className="pp-coding-nav-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to 100 DSA Problems</span>
        </Link>

        <div className="pp-dsa-seq-nav">
          {previousProblem ? (
            <Link
              to={`/app/practice/coding/${previousProblem.slug}`}
              className="pp-coding-nav-link"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>#{previousProblem.serialNumber}</span>
            </Link>
          ) : null}
          {nextProblem ? (
            <Link
              to={`/app/practice/coding/${nextProblem.slug}`}
              className="pp-coding-nav-link"
            >
              <span>#{nextProblem.serialNumber}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      <div className="pp-coding-workspace-grid">
        {/* Main Problem Info & External Platform Card */}
        <div className="pp-coding-pane">
          <Card>
            <div className="pp-coding-pane">
              <div className="pp-dsa-problem-header__top">
                <div className="pp-coding-problem-row__badges">
                  {problem.serialNumber ? (
                    <Badge variant="primary">Problem #{problem.serialNumber}</Badge>
                  ) : null}
                  {problem.topicPattern ? (
                    <Badge variant="neutral">{problem.topicPattern}</Badge>
                  ) : null}
                  <Badge
                    variant={DIFFICULTY_VARIANTS[problem.difficulty] || "neutral"}
                  >
                    {problem.difficultyLabel}
                  </Badge>
                  {problem.externalPlatform ? (
                    <Badge variant="info">{problem.externalPlatform}</Badge>
                  ) : null}
                  <Badge
                    variant={
                      TRACKER_STATUS_VARIANTS[currentStatus] || "neutral"
                    }
                  >
                    {trackerProgress?.trackerStatusLabel || "Not Started"}
                  </Badge>
                </div>

                <Button
                  variant={isBookmarked ? "secondary" : "outline"}
                  size="sm"
                  onClick={handleBookmarkClick}
                  disabled={isTogglingBookmark}
                  aria-pressed={isBookmarked}
                >
                  <Bookmark
                    size={15}
                    fill={isBookmarked ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                  <span>{isBookmarked ? "Saved" : "Bookmark"}</span>
                </Button>
              </div>

              <h1 className="pp-coding-hero__title">{problem.title}</h1>

              <div className="pp-coding-section">
                <h2 className="pp-coding-section__heading">
                  Practice Instructions
                </h2>
                <p className="pp-coding-section__body">
                  This problem is part of the{" "}
                  <strong>100 DSA Problems – Placement Preparation</strong>{" "}
                  collection under the{" "}
                  <strong>{problem.topicPattern || "DSA"}</strong> pattern.
                  The complete problem statement, sample cases, constraints, and
                  code runner are hosted directly on{" "}
                  <strong>{problem.externalPlatform || "the external judge"}</strong>.
                </p>
                <ol className="pp-dsa-steps-list">
                  <li>
                    Open the official problem link below to read the exact statement
                    and edge cases.
                  </li>
                  <li>
                    Implement and test your solution on{" "}
                    {problem.externalPlatform || "the external platform"}.
                  </li>
                  <li>
                    Return here to update your status (In Progress, Solved, or
                    Review), attempt date, and personal takeaways.
                  </li>
                </ol>
              </div>

              <div className="pp-dsa-external-cta-box">
                {safeExternalUrl ? (
                  <>
                    <a
                      href={safeExternalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pp-dsa-solve-btn"
                      onClick={handleExternalOpen}
                    >
                      <span>{solveCtaLabel}</span>
                      <ExternalLink size={16} aria-hidden="true" />
                    </a>

                    <div className="pp-dsa-url-preview">
                      <span className="pp-dsa-url-preview__label">
                        Original Problem URL:
                      </span>
                      <a
                        href={safeExternalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pp-dsa-url-preview__link"
                        onClick={handleExternalOpen}
                      >
                        {safeExternalUrl}
                      </a>
                    </div>
                  </>
                ) : (
                  <p className="pp-coding-problem-row__meta">
                    External problem URL is unavailable or invalid.
                  </p>
                )}
              </div>

              <div className="pp-coding-notice pp-coding-notice--info">
                Opening the external link records your visit timestamp, but
                PlacementPilot marks a problem <strong>Solved</strong> only when
                you explicitly select Solved in your tracker.
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Persistent Status, Attempt Date, Personal Notes */}
        <div className="pp-coding-pane">
          <Card>
            <div className="pp-coding-pane">
              <h2 className="pp-coding-section__heading">Practice Status</h2>
              <p className="pp-coding-problem-row__meta">
                Choose your current mastery status for this problem.
              </p>

              <div
                className="pp-dsa-status-grid"
                role="group"
                aria-label="Update problem practice status"
              >
                {DSA_TRACKER_STATUSES.map((opt) => {
                  const isActive = currentStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isSavingTracker}
                      aria-pressed={isActive}
                      onClick={() => handleStatusSelect(opt.value)}
                      className={`pp-dsa-status-pill pp-dsa-status-pill--${opt.value} ${
                        isActive ? "pp-dsa-status-pill--active" : ""
                      }`.trim()}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="pp-dsa-timestamps">
                <div>
                  <span className="pp-dsa-timestamps__label">Attempt Date:</span>{" "}
                  <span>
                    {trackerProgress?.attemptDate
                      ? formatDate(trackerProgress.attemptDate)
                      : "Not recorded"}
                  </span>
                </div>
                {trackerProgress?.openedAt ? (
                  <div>
                    <span className="pp-dsa-timestamps__label">
                      External Link Opened:
                    </span>{" "}
                    <span>{formatDate(trackerProgress.openedAt)}</span>
                  </div>
                ) : null}
                {trackerProgress?.solvedAt ? (
                  <div>
                    <span className="pp-dsa-timestamps__label">
                      Marked Solved:
                    </span>{" "}
                    <span>{formatDate(trackerProgress.solvedAt)}</span>
                  </div>
                ) : null}
              </div>
            </div>
          </Card>

          <Card>
            <form className="pp-coding-pane" onSubmit={handleSaveNotesAndDate}>
              <h2 className="pp-coding-section__heading">
                <NotebookPen
                  size={15}
                  aria-hidden="true"
                  style={{ verticalAlign: "text-bottom", marginRight: "6px" }}
                />
                Attempt Date &amp; Personal Notes
              </h2>

              <div className="pp-field">
                <label htmlFor="dsa-attempt-date" className="pp-field__label">
                  <Calendar
                    size={14}
                    aria-hidden="true"
                    style={{ verticalAlign: "text-bottom", marginRight: "5px" }}
                  />
                  Attempt Date
                </label>
                <input
                  id="dsa-attempt-date"
                  type="date"
                  className="pp-field__control"
                  value={attemptDateDraft}
                  onChange={(e) => {
                    setAttemptDateDraft(e.target.value);
                    if (saveNotice) setSaveNotice("");
                    if (saveError) setSaveError("");
                  }}
                />
              </div>

              <div className="pp-field">
                <label htmlFor="dsa-personal-notes" className="pp-field__label">
                  Personal Notes
                </label>
                <textarea
                  id="dsa-personal-notes"
                  rows={6}
                  className="pp-field__control pp-dsa-notes-textarea"
                  placeholder="Write approach summary, time/space complexity, edge cases, or mistakes to revisit..."
                  value={notesDraft}
                  onChange={(e) => {
                    setNotesDraft(e.target.value);
                    if (saveNotice) setSaveNotice("");
                    if (saveError) setSaveError("");
                  }}
                />
              </div>

              {saveError ? (
                <div className="pp-coding-notice pp-coding-notice--warning" role="alert">
                  {saveError}
                </div>
              ) : null}

              {saveNotice ? (
                <div className="pp-coding-notice pp-coding-notice--success" role="status">
                  {saveNotice}
                </div>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                disabled={isSavingTracker}
              >
                <Save size={15} aria-hidden="true" />
                <span>{isSavingTracker ? "Saving..." : "Save Notes & Date"}</span>
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default DsaProblemTrackerWorkspace;
