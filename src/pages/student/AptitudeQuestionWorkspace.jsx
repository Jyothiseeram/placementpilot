import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bookmark, Brain, Send } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import AnswerFeedback from "../../components/aptitude/AnswerFeedback.jsx";
import AnswerOptions from "../../components/aptitude/AnswerOptions.jsx";
import AptitudeAttemptHistory from "../../components/aptitude/AptitudeAttemptHistory.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorState from "../../components/ui/ErrorState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { toast } from "../../components/ui/toast.js";
import { useAptitudeQuestionWorkspace } from "../../hooks/useAptitudePractice.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { toAppError } from "../../shared/errors.js";
import "./AptitudePractice.css";

const DIFFICULTY_VARIANTS = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

function WorkspaceLoader() {
  return (
    <div
      className="pp-apt-page"
      role="status"
      aria-live="polite"
      aria-label="Loading aptitude question"
    >
      <Card>
        <div style={{ display: "grid", gap: "12px" }}>
          <Skeleton width="45%" height="1.2rem" />
          <Skeleton width="80%" height="1.6rem" />
          <Skeleton width="100%" height="3.5rem" />
          <Skeleton width="100%" height="3rem" />
          <Skeleton width="100%" height="3rem" />
        </div>
      </Card>
    </div>
  );
}

function AptitudeQuestionWorkspaceInner({ slug }) {
  const {
    workspace,
    isLoading,
    error,
    refetch,
    submitAnswer,
    isSubmitting,
    toggleBookmark,
    isTogglingBookmark,
  } = useAptitudeQuestionWorkspace(slug);

  const [selectedOption, setSelectedOption] = useState("");
  const [submitResult, setSubmitResult] = useState(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const timerRef = useRef(0);

  useEffect(() => {
    timerRef.current = Date.now();
  }, []);

  usePageTitle(
    workspace?.question ? workspace.question.title : "Aptitude Question",
    "Practice placement aptitude MCQs with verified evaluation and explanations."
  );

  if (isLoading) {
    return <WorkspaceLoader />;
  }

  if (error) {
    return (
      <div className="pp-apt-page">
        <Card>
          <ErrorState
            title="Unable to load question"
            message={
              error.message ||
              "We could not retrieve this aptitude question right now."
            }
            onRetry={() => refetch()}
            retryLabel="Retry Loading Question"
          />
        </Card>
      </div>
    );
  }

  if (!workspace?.question) {
    return (
      <div className="pp-apt-page">
        <Card>
          <EmptyState
            icon={<Brain size={26} />}
            title="Aptitude question not found"
            description="This aptitude question either does not exist or has not been published yet."
            action={
              <Link to={ROUTES.APTITUDE_HOME} className="pp-apt-cta">
                Browse Aptitude Questions
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const {
    question,
    isBookmarked,
    submissionHistory,
    latestAttempt,
    verifiedFeedback,
    previousSlug,
    nextSlug,
  } = workspace;

  const choiceById = new Map(question.choices.map((c) => [c.id, c.text]));

  // Active feedback shown only after verified evaluation (submitResult or prior authorized attempt)
  const showingPriorFeedback =
    !submitResult && !isRetrying && Boolean(latestAttempt && verifiedFeedback);

  const activeFeedback = submitResult
    ? submitResult
    : showingPriorFeedback
      ? {
          isCorrect: latestAttempt.isCorrect,
          selectedOption: latestAttempt.selectedOption,
          correctOptionId: verifiedFeedback.correctOptionId,
          explanation: verifiedFeedback.explanation,
          timeSpentSeconds: latestAttempt.timeSpentSeconds,
        }
      : null;

  const effectiveSelectedOption = showingPriorFeedback
    ? latestAttempt.selectedOption
    : selectedOption;

  const isLockedWithFeedback = Boolean(activeFeedback);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError("");

    if (!effectiveSelectedOption) {
      setSubmitError("Please select an option before submitting your answer.");
      return;
    }

    const elapsedSeconds = timerRef.current
      ? Math.max(1, Math.round((Date.now() - timerRef.current) / 1000))
      : 1;

    try {
      const result = await submitAnswer({
        questionId: question.id,
        selectedOption: effectiveSelectedOption,
        timeSpentSeconds: elapsedSeconds,
      });
      setSubmitResult(result);
      setIsRetrying(false);
      toast.success(
        result.isCorrect ? "Correct answer!" : "Attempt submitted."
      );
    } catch (err) {
      const appError = toAppError(err, "Unable to evaluate your answer.");
      setSubmitError(appError.message);
      toast.error(appError.message);
    }
  }

  function handleTryAgain() {
    timerRef.current = Date.now();
    setSelectedOption("");
    setSubmitResult(null);
    setSubmitError("");
    setIsRetrying(true);
  }

  async function handleToggleBookmark() {
    try {
      const res = await toggleBookmark({ questionId: question.id });
      toast.success(
        res.bookmarked ? "Question saved to bookmarks." : "Removed bookmark."
      );
    } catch (err) {
      const appError = toAppError(err, "Unable to update bookmark.");
      toast.error(appError.message);
    }
  }

  return (
    <div className="pp-apt-page">
      <div className="pp-apt-nav-bar">
        <Link to={ROUTES.APTITUDE_HOME} className="pp-apt-nav-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Aptitude Dashboard</span>
        </Link>

        <div className="pp-apt-nav-pair">
          {previousSlug ? (
            <Link
              to={`/app/practice/aptitude/${previousSlug}`}
              className="pp-apt-nav-link"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Previous Question</span>
            </Link>
          ) : null}
          {nextSlug ? (
            <Link
              to={`/app/practice/aptitude/${nextSlug}`}
              className="pp-apt-nav-link"
            >
              <span>Next Question</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      <Card>
        <div className="pp-apt-ws-card">
          <div className="pp-apt-nav-bar">
            <div className="pp-apt-q-card__badges">
              <Badge variant="primary">{question.category}</Badge>
              <Badge
                variant={DIFFICULTY_VARIANTS[question.difficulty] || "neutral"}
              >
                {question.difficultyLabel}
              </Badge>
              {latestAttempt ? (
                <Badge variant={latestAttempt.isCorrect ? "success" : "warning"}>
                  {latestAttempt.isCorrect
                    ? "Solved"
                    : "Attempted (Incorrect)"}
                </Badge>
              ) : (
                <Badge variant="neutral">Unattempted</Badge>
              )}
            </div>

            <button
              type="button"
              className={`pp-apt-bookmark-btn ${
                isBookmarked ? "pp-apt-bookmark-btn--active" : ""
              }`.trim()}
              aria-pressed={isBookmarked}
              disabled={isTogglingBookmark}
              onClick={handleToggleBookmark}
            >
              <Bookmark size={14} aria-hidden="true" />
              <span>{isBookmarked ? "Bookmarked" : "Bookmark Question"}</span>
            </button>
          </div>

          <h1 className="pp-apt-hero__title">{question.title}</h1>
          <p className="pp-apt-ws-prompt">{question.prompt}</p>

          <form
            onSubmit={handleSubmit}
            style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            noValidate
          >
            <AnswerOptions
              choices={question.choices}
              selectedOption={effectiveSelectedOption}
              onSelect={(id) => {
                setSelectedOption(id);
                if (submitError) setSubmitError("");
              }}
              disabled={isSubmitting || isLockedWithFeedback}
              correctOptionId={activeFeedback?.correctOptionId || null}
              submittedOptionId={activeFeedback?.selectedOption || null}
            />

            {submitError ? (
              <div className="pp-apt-error-banner" role="alert">
                {submitError}
              </div>
            ) : null}

            {!isLockedWithFeedback ? (
              <div className="pp-apt-ws-actions">
                <Button
                  type="submit"
                  loading={isSubmitting}
                  disabled={isSubmitting || !effectiveSelectedOption}
                >
                  <Send size={14} aria-hidden="true" />
                  <span>Submit Answer</span>
                </Button>
              </div>
            ) : null}
          </form>

          {activeFeedback ? (
            <AnswerFeedback
              isCorrect={activeFeedback.isCorrect}
              selectedOptionLabel={`${activeFeedback.selectedOption.toUpperCase()} — ${
                choiceById.get(activeFeedback.selectedOption) ||
                activeFeedback.selectedOption
              }`}
              correctOptionLabel={`${activeFeedback.correctOptionId.toUpperCase()} — ${
                choiceById.get(activeFeedback.correctOptionId) ||
                activeFeedback.correctOptionId
              }`}
              explanation={activeFeedback.explanation}
              timeSpentSeconds={activeFeedback.timeSpentSeconds}
              onTryAgain={handleTryAgain}
            />
          ) : null}
        </div>
      </Card>

      <AptitudeAttemptHistory attempts={submissionHistory} />
    </div>
  );
}

/**
 * Wrapper keying inner workspace state cleanly by question slug.
 */
function AptitudeQuestionWorkspace() {
  const { slug } = useParams();
  return <AptitudeQuestionWorkspaceInner key={slug || ""} slug={slug} />;
}

export default AptitudeQuestionWorkspace;
