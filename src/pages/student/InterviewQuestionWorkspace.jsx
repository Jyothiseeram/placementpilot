import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bookmark, Clock, Code2, Cpu } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import InterviewAnswerEditor from "../../components/interview/InterviewAnswerEditor.jsx";
import InterviewAttemptHistory from "../../components/interview/InterviewAttemptHistory.jsx";
import ReferenceAnswerPanel from "../../components/interview/ReferenceAnswerPanel.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorState from "../../components/ui/ErrorState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { toast } from "../../components/ui/toast.js";
import {
  useInterviewQuestionReference,
  useInterviewQuestionWorkspace,
} from "../../hooks/useInterviewPrep.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { TECHNICAL_DOMAINS } from "../../shared/constants/interviewTopics.js";
import { toAppError } from "../../shared/errors.js";
import "./InterviewPages.css";

const DIFFICULTY_VARIANTS = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

const STATUS_BADGE = {
  reviewed: { label: "Reviewed", variant: "success" },
  attempted: { label: "Attempted", variant: "info" },
  not_started: { label: "Not Started", variant: "neutral" },
};

function WorkspaceLoader() {
  return (
    <div
      className="pp-int-page"
      role="status"
      aria-live="polite"
      aria-label="Loading interview question"
    >
      <Card>
        <div style={{ display: "grid", gap: "12px" }}>
          <Skeleton width="40%" height="1.2rem" />
          <Skeleton width="80%" height="1.6rem" />
          <Skeleton width="100%" height="4rem" />
          <Skeleton width="100%" height="8rem" />
        </div>
      </Card>
    </div>
  );
}

function InterviewQuestionWorkspaceInner({ slug }) {
  const {
    workspace,
    isLoading,
    error,
    refetch,
    saveResponse,
    isSavingResponse,
    toggleBookmark,
    isTogglingBookmark,
  } = useInterviewQuestionWorkspace(slug, {
    domains: TECHNICAL_DOMAINS,
    domainGroup: "technical",
  });

  const questionId = workspace?.question?.id ?? null;

  const [answerDraft, setAnswerDraft] = useState(null);
  const [validationError, setValidationError] = useState("");
  const [isReferenceRevealed, setIsReferenceRevealed] = useState(false);
  const timerRef = useRef(0);

  useEffect(() => {
    timerRef.current = Date.now();
  }, []);

  const {
    reference,
    isLoading: isReferenceLoading,
    error: referenceError,
    refetch: refetchReference,
  } = useInterviewQuestionReference(questionId, {
    enabled: Boolean(questionId && isReferenceRevealed),
  });

  usePageTitle(
    workspace?.question
      ? workspace.question.title
      : "Technical Interview Question",
    "Draft personal technical interview responses and compare with reference material."
  );

  if (isLoading) {
    return <WorkspaceLoader />;
  }

  if (error) {
    return (
      <div className="pp-int-page">
        <Card>
          <ErrorState
            title="Unable to load interview question"
            message={
              error.message ||
              "We could not retrieve this interview question right now."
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
      <div className="pp-int-page">
        <Card>
          <EmptyState
            icon={<Cpu size={26} />}
            title="Interview question not found"
            description="This technical interview question either does not exist or has not been published yet."
            action={
              <Link to={ROUTES.INTERVIEW_TECHNICAL} className="pp-int-cta">
                Browse Technical Questions
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const {
    question,
    practiceStatus,
    isBookmarked,
    latestAttempt,
    responseHistory,
    relatedQuestions,
    previousSlug,
    nextSlug,
  } = workspace;

  const currentAnswer =
    answerDraft !== null ? answerDraft : latestAttempt?.answer || "";
  const statusMeta =
    STATUS_BADGE[practiceStatus] || STATUS_BADGE.not_started;

  function computeElapsedSeconds() {
    return timerRef.current
      ? Math.max(1, Math.round((Date.now() - timerRef.current) / 1000))
      : 1;
  }

  async function handlePersistResponse({ status, saveAsNewRevision = false }) {
    setValidationError("");
    const trimmed = currentAnswer.trim();

    if (status === "attempted" && !trimmed) {
      setValidationError(
        "Please write your response notes before saving a draft."
      );
      return;
    }

    try {
      await saveResponse({
        attemptId: latestAttempt?.id || null,
        questionId: question.id,
        mode: "text",
        answer: currentAnswer,
        status,
        timeSpentSeconds: computeElapsedSeconds(),
        saveAsNewRevision,
      });
      setAnswerDraft(null);
      timerRef.current = Date.now();
      toast.success(
        status === "reviewed"
          ? "Question marked as reviewed."
          : saveAsNewRevision
            ? "New response revision saved."
            : "Draft response saved."
      );
    } catch (err) {
      const appError = toAppError(err, "Unable to save your response.");
      setValidationError(appError.message);
      toast.error(appError.message);
    }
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
    <div className="pp-int-page">
      <div className="pp-int-nav-bar">
        <Link to={ROUTES.INTERVIEW_TECHNICAL} className="pp-int-nav-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Technical Interview</span>
        </Link>

        <div className="pp-int-nav-pair">
          {previousSlug ? (
            <Link
              to={`/app/interview/technical/${previousSlug}`}
              className="pp-int-nav-link"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Previous Question</span>
            </Link>
          ) : null}
          {nextSlug ? (
            <Link
              to={`/app/interview/technical/${nextSlug}`}
              className="pp-int-nav-link"
            >
              <span>Next Question</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      <Card>
        <div className="pp-int-ws-card">
          <div className="pp-int-nav-bar">
            <div className="pp-int-q-card__badges">
              <Badge variant="primary">{question.topic}</Badge>
              <Badge
                variant={DIFFICULTY_VARIANTS[question.difficulty] || "neutral"}
              >
                {question.difficultyLabel}
              </Badge>
              <Badge variant="neutral">{question.questionType}</Badge>
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              {question.estimatedMinutes ? (
                <Badge variant="neutral">
                  <Clock
                    size={12}
                    aria-hidden="true"
                    style={{ marginRight: "4px" }}
                  />
                  {question.estimatedMinutes} min
                </Badge>
              ) : null}
            </div>

            <button
              type="button"
              className={`pp-int-bookmark-btn ${
                isBookmarked ? "pp-int-bookmark-btn--active" : ""
              }`.trim()}
              aria-pressed={isBookmarked}
              disabled={isTogglingBookmark}
              onClick={handleToggleBookmark}
            >
              <Bookmark size={14} aria-hidden="true" />
              <span>{isBookmarked ? "Bookmarked" : "Bookmark Question"}</span>
            </button>
          </div>

          <h1 className="pp-int-hero__title">{question.title}</h1>
          <p className="pp-int-ws-prompt">{question.prompt}</p>

          {question.concepts.length > 0 ? (
            <div className="pp-int-concepts" aria-label="Relevant concepts">
              <span
                style={{
                  fontSize: "var(--text-xs)",
                  fontWeight: 700,
                  color: "var(--color-muted)",
                }}
              >
                Relevant concepts:
              </span>
              {question.concepts.map((concept) => (
                <Badge key={concept} variant="neutral">
                  {concept}
                </Badge>
              ))}
            </div>
          ) : null}

          {question.codeExample?.code ? (
            <div>
              <h2
                style={{
                  fontSize: "var(--text-xs)",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  color: "var(--color-muted)",
                  marginBottom: "6px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Code2 size={14} aria-hidden="true" />
                <span>Code Context ({question.codeExample.language})</span>
              </h2>
              <pre className="pp-int-code-block">
                <code>{question.codeExample.code}</code>
              </pre>
            </div>
          ) : null}
        </div>
      </Card>

      <InterviewAnswerEditor
        answerText={currentAnswer}
        onChangeAnswer={(val) => {
          setAnswerDraft(val);
          if (validationError) setValidationError("");
        }}
        onSaveDraft={() =>
          handlePersistResponse({ status: "attempted", saveAsNewRevision: false })
        }
        onSaveNewRevision={() =>
          handlePersistResponse({ status: "attempted", saveAsNewRevision: true })
        }
        onMarkReviewed={() =>
          handlePersistResponse({ status: "reviewed", saveAsNewRevision: false })
        }
        hasExistingAttempt={Boolean(latestAttempt)}
        isReviewed={practiceStatus === "reviewed"}
        isSaving={isSavingResponse}
        validationError={validationError}
      />

      <ReferenceAnswerPanel
        isRevealed={isReferenceRevealed}
        onToggleReveal={() => setIsReferenceRevealed((prev) => !prev)}
        reference={reference}
        isLoading={isReferenceLoading}
        error={referenceError}
        onRetry={() => refetchReference()}
      />

      {relatedQuestions.length > 0 ? (
        <Card>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <h2 style={{ fontSize: "var(--text-base)", fontWeight: 700 }}>
              Related Questions
            </h2>
            <div className="pp-int-related-grid">
              {relatedQuestions.map((rel) => (
                <Link
                  key={rel.id}
                  to={`/app/interview/technical/${rel.slug}`}
                  className="pp-int-related-card"
                >
                  <span className="pp-int-related-card__title">{rel.title}</span>
                  <div className="pp-int-q-card__badges">
                    <Badge variant="primary">{rel.topic}</Badge>
                    <Badge
                      variant={DIFFICULTY_VARIANTS[rel.difficulty] || "neutral"}
                    >
                      {rel.difficultyLabel}
                    </Badge>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </Card>
      ) : null}

      <InterviewAttemptHistory history={responseHistory} />
    </div>
  );
}

/**
 * Wrapper keying inner workspace state cleanly by question slug.
 */
function InterviewQuestionWorkspace() {
  const { slug } = useParams();
  return <InterviewQuestionWorkspaceInner key={slug || ""} slug={slug} />;
}

export default InterviewQuestionWorkspace;
