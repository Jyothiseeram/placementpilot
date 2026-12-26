import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Compass,
  Cpu,
  ExternalLink,
  ListChecks,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import InterviewAnswerEditor from "../../components/interview/InterviewAnswerEditor.jsx";
import ReferenceAnswerPanel from "../../components/interview/ReferenceAnswerPanel.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorState from "../../components/ui/ErrorState.jsx";
import ProgressBar from "../../components/ui/ProgressBar.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { toast } from "../../components/ui/toast.js";
import { TECHNICAL_RESOURCE_SECTIONS } from "../../data/technicalResources.js";
import {
  useInterviewQuestionReference,
  useTechnicalTopicWorkspace,
} from "../../hooks/useInterviewPrep.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { toAppError } from "../../shared/errors.js";
import { formatDate } from "../../shared/utils/format.js";
import { isValidHttpUrl } from "../../shared/utils/validators.js";
import "./InterviewPages.css";

const DIFFICULTY_VARIANTS = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

const TOPIC_STATUS_META = {
  completed: { label: "Completed", variant: "success" },
  in_progress: { label: "In Progress", variant: "info" },
  not_started: { label: "Not Started", variant: "neutral" },
};

const QUESTION_STATUS_META = {
  reviewed: { label: "Reviewed", variant: "success" },
  attempted: { label: "Attempted", variant: "info" },
  not_started: { label: "Not Started", variant: "neutral" },
};

function TopicLoader() {
  return (
    <div
      className="pp-int-page"
      role="status"
      aria-live="polite"
      aria-label="Loading technical topic"
    >
      <Card>
        <div style={{ display: "grid", gap: "12px" }}>
          <Skeleton width="40%" height="1rem" />
          <Skeleton width="75%" height="1.7rem" />
          <Skeleton width="100%" height="3.5rem" />
        </div>
      </Card>
      <Card>
        <Skeleton width="100%" height="8rem" />
      </Card>
    </div>
  );
}

function ResourceCard({
  resource,
  onToggleComplete,
  onToggleBookmark,
  onOpenResource,
  isPending,
}) {
  const safeHref = isValidHttpUrl(resource.externalUrl)
    ? resource.externalUrl
    : null;

  if (!safeHref) return null;

  return (
    <article
      className={`pp-tech-res-card ${
        resource.isCompleted ? "pp-tech-res-card--completed" : ""
      }`.trim()}
    >
      <div className="pp-tech-res-card__main">
        <div className="pp-tech-res-card__badges">
          <Badge variant="info">{resource.provider}</Badge>
          <Badge variant="neutral">{resource.resourceType}</Badge>
          <Badge variant="neutral">{resource.category}</Badge>
          {resource.isRecommended ? (
            <Badge variant="primary">Recommended</Badge>
          ) : null}
          {resource.estimatedDuration ? (
            <span className="pp-tech-meta-item">
              <Clock size={12} aria-hidden="true" />
              {resource.estimatedDuration}
            </span>
          ) : null}
          {resource.openedAt && !resource.isCompleted ? (
            <Badge variant="neutral">Opened</Badge>
          ) : null}
          {resource.isCompleted ? <Badge variant="success">Completed</Badge> : null}
        </div>

        <h4 className="pp-tech-res-card__title">{resource.title}</h4>
        {resource.description ? (
          <p className="pp-tech-res-card__desc">{resource.description}</p>
        ) : null}
      </div>

      <div className="pp-tech-res-card__actions">
        <button
          type="button"
          className={`pp-int-bookmark-btn ${
            resource.isCompleted ? "pp-tech-res-done-btn--active" : ""
          }`.trim()}
          aria-pressed={resource.isCompleted}
          disabled={isPending}
          onClick={() => onToggleComplete(resource)}
        >
          <Check size={14} aria-hidden="true" />
          <span>{resource.isCompleted ? "Completed" : "Mark Complete"}</span>
        </button>

        <button
          type="button"
          className={`pp-int-bookmark-btn ${
            resource.isBookmarked ? "pp-int-bookmark-btn--active" : ""
          }`.trim()}
          aria-pressed={resource.isBookmarked}
          aria-label={
            resource.isBookmarked
              ? `Remove resource bookmark ${resource.title}`
              : `Bookmark resource ${resource.title}`
          }
          disabled={isPending}
          onClick={() => onToggleBookmark(resource)}
        >
          <Bookmark size={14} aria-hidden="true" />
          <span>{resource.isBookmarked ? "Saved" : "Save"}</span>
        </button>

        <a
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="pp-tech-res-open-btn"
          onClick={() => onOpenResource(resource)}
        >
          <span>Open Resource</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

function TechnicalTopicQuestionCard({
  question,
  onSaveResponse,
  isSavingResponse,
  onToggleBookmark,
  isBookmarkPending,
}) {
  const [expanded, setExpanded] = useState(false);
  const [answerDraft, setAnswerDraft] = useState(null);
  const [validationError, setValidationError] = useState("");
  const [isReferenceRevealed, setIsReferenceRevealed] = useState(false);

  const {
    reference,
    isLoading: isReferenceLoading,
    error: referenceError,
    refetch: refetchReference,
  } = useInterviewQuestionReference(question.id, {
    enabled: Boolean(question.id && isReferenceRevealed),
  });

  const currentAnswer =
    answerDraft !== null ? answerDraft : question.latestAttempt?.answer || "";
  const statusMeta =
    QUESTION_STATUS_META[question.practiceStatus] ||
    QUESTION_STATUS_META.not_started;

  async function handlePersist({ status, saveAsNewRevision = false }) {
    setValidationError("");
    if (status === "attempted" && !currentAnswer.trim()) {
      setValidationError(
        "Please write your response notes before saving a draft."
      );
      return;
    }

    try {
      await onSaveResponse({
        attemptId: question.latestAttempt?.id || null,
        questionId: question.id,
        mode: "text",
        answer: currentAnswer,
        status,
        saveAsNewRevision,
      });
      setAnswerDraft(null);
      toast.success(
        status === "reviewed"
          ? "Question marked as reviewed!"
          : "Draft notes saved."
      );
    } catch (err) {
      toast.error(toAppError(err, "Unable to save interview response.").message);
    }
  }

  return (
    <Card>
      <div className="pp-topic-q-item">
        <div className="pp-int-q-card__head">
          <div className="pp-int-q-card__badges">
            <Badge variant={DIFFICULTY_VARIANTS[question.difficulty] || "neutral"}>
              {question.difficultyLabel}
            </Badge>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            {question.estimatedMinutes ? (
              <Badge variant="neutral">~{question.estimatedMinutes} min</Badge>
            ) : null}
          </div>

          <div className="pp-int-nav-pair">
            <button
              type="button"
              className={`pp-int-bookmark-btn ${
                question.isBookmarked ? "pp-int-bookmark-btn--active" : ""
              }`.trim()}
              aria-pressed={question.isBookmarked}
              disabled={isBookmarkPending}
              onClick={() => onToggleBookmark(question.id)}
            >
              <Bookmark size={13} aria-hidden="true" />
              <span>{question.isBookmarked ? "Saved" : "Bookmark"}</span>
            </button>

            <Link
              to={`/app/interview/technical/${question.slug}`}
              className="pp-int-nav-link"
            >
              <span>Full Workspace</span>
              <ExternalLink size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <h3 className="pp-topic-q-item__title">{question.title}</h3>
        <p className="pp-int-ws-prompt">{question.prompt}</p>

        <div className="pp-topic-q-item__toggle-row">
          <Button
            type="button"
            size="sm"
            variant={expanded ? "ghost" : "outline"}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? "Hide Answer Editor" : "Practice & Compare Answer"}
          </Button>
        </div>

        {expanded ? (
          <div className="pp-topic-q-item__workspace">
            <InterviewAnswerEditor
              answerText={currentAnswer}
              onChangeAnswer={(val) => {
                setAnswerDraft(val);
                if (validationError) setValidationError("");
              }}
              onSaveDraft={() =>
                handlePersist({ status: "attempted", saveAsNewRevision: false })
              }
              onSaveNewRevision={() =>
                handlePersist({
                  status:
                    question.practiceStatus === "reviewed"
                      ? "reviewed"
                      : "attempted",
                  saveAsNewRevision: true,
                })
              }
              onMarkReviewed={() =>
                handlePersist({ status: "reviewed", saveAsNewRevision: false })
              }
              hasExistingAttempt={Boolean(question.latestAttempt?.id)}
              isReviewed={question.practiceStatus === "reviewed"}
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
          </div>
        ) : null}
      </div>
    </Card>
  );
}

function TechnicalTopicWorkspaceInner({ topicSlug }) {
  const [searchParams] = useSearchParams();
  const fromCompanyId = searchParams.get("fromCompany");

  const {
    workspace,
    isLoading,
    error,
    refetch,
    updateTopicProgress,
    isUpdatingProgress,
    toggleTopicBookmark,
    isTogglingTopicBookmark,
    saveResponse,
    isSavingResponse,
    toggleQuestionBookmark,
    pendingBookmarkQuestionId,
    trackResourceInteraction,
    pendingResourceId,
  } = useTechnicalTopicWorkspace(topicSlug);

  const [expandedSections, setExpandedSections] = useState({
    "Start Learning": true,
    "Deep Dive": true,
    "Watch and Learn": false,
    Practice: false,
    "Interview Preparation": false,
  });

  usePageTitle(
    workspace?.topic
      ? `${workspace.topic.title} — Technical Preparation`
      : "Technical Topic",
    workspace?.topic?.description ||
      "Study CS concepts, curated external resources, and practice technical interview questions."
  );

  if (isLoading) {
    return <TopicLoader />;
  }

  if (error) {
    return (
      <div className="pp-int-page">
        <Card>
          <ErrorState
            title="Unable to load technical topic"
            message={
              error.message || "We could not retrieve this technical topic."
            }
            onRetry={() => refetch()}
            retryLabel="Retry Loading Topic"
          />
        </Card>
      </div>
    );
  }

  if (!workspace?.topic) {
    return (
      <div className="pp-int-page">
        <Card>
          <EmptyState
            icon={<Cpu size={26} />}
            title="Technical topic not found"
            description="This topic does not exist in the published technical preparation roadmap."
            action={
              <Link to={ROUTES.INTERVIEW_TECHNICAL} className="pp-int-cta">
                Back to Technical Preparation
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const {
    topic,
    previousTopic,
    nextTopic,
    resources = [],
    recommendedResource,
    lastAccessedResource,
    questions,
    relatedCodingProblems,
    progressStats,
  } = workspace;

  const statusMeta =
    TOPIC_STATUS_META[topic.status] || TOPIC_STATUS_META.not_started;
  const isCompleted = topic.status === "completed";
  const safeResourceUrl = isValidHttpUrl(topic.resourceUrl)
    ? topic.resourceUrl
    : null;
  const companySuffix = fromCompanyId
    ? `?fromCompany=${encodeURIComponent(fromCompanyId)}`
    : "";

  const groupedSections = TECHNICAL_RESOURCE_SECTIONS.map((section) => ({
    ...section,
    items: resources.filter((r) => r.category === section.id),
  })).filter((s) => s.items.length > 0);

  function toggleSection(sectionId) {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  }

  async function handleStatusChange(nextStatus) {
    try {
      await updateTopicProgress({
        roadmapId: topic.roadmapId,
        roadmapItemId: topic.id,
        status: nextStatus,
      });
      toast.success(
        nextStatus === "completed"
          ? `${topic.title} marked as completed.`
          : nextStatus === "in_progress"
            ? `${topic.title} marked as in progress.`
            : `${topic.title} reset to not started.`
      );
    } catch (err) {
      toast.error(toAppError(err, "Unable to update topic progress.").message);
    }
  }

  async function handleToggleTopicBookmark() {
    try {
      const res = await toggleTopicBookmark({ roadmapItemId: topic.id });
      toast.success(
        res.bookmarked ? "Topic saved to bookmarks." : "Removed topic bookmark."
      );
    } catch (err) {
      toast.error(toAppError(err, "Unable to update bookmark.").message);
    }
  }

  async function handleToggleQuestionBookmark(questionId) {
    try {
      const res = await toggleQuestionBookmark({ questionId });
      toast.success(
        res.bookmarked ? "Question saved to bookmarks." : "Removed bookmark."
      );
    } catch (err) {
      toast.error(toAppError(err, "Unable to update bookmark.").message);
    }
  }

  async function handleToggleResourceComplete(res) {
    try {
      const next = !res.isCompleted;
      await trackResourceInteraction({
        topicId: topic.id,
        resourceId: res.id,
        isCompleted: next,
      });
      toast.success(
        next
          ? `"${res.title}" marked complete.`
          : `"${res.title}" marked incomplete.`
      );
    } catch (err) {
      toast.error(
        toAppError(err, "Unable to update resource completion.").message
      );
    }
  }

  async function handleToggleResourceBookmark(res) {
    try {
      const next = !res.isBookmarked;
      await trackResourceInteraction({
        topicId: topic.id,
        resourceId: res.id,
        isBookmarked: next,
      });
      toast.success(
        next
          ? `"${res.title}" saved to resource bookmarks.`
          : `Removed bookmark for "${res.title}".`
      );
    } catch (err) {
      toast.error(
        toAppError(err, "Unable to update resource bookmark.").message
      );
    }
  }

  function handleOpenExternalResource(res) {
    // Only record opened_at and last_accessed_at; never auto-complete topic or resource.
    trackResourceInteraction({
      topicId: topic.id,
      resourceId: res.id,
      markOpened: true,
    }).catch(() => {});
  }

  const spotlightResource = lastAccessedResource || recommendedResource;
  const isResuming = Boolean(lastAccessedResource);

  return (
    <div className="pp-int-page">
      <div className="pp-int-nav-bar">
        <div className="pp-int-nav-pair">
          <Link to={ROUTES.INTERVIEW_TECHNICAL} className="pp-int-nav-link">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Technical Preparation</span>
          </Link>
          {fromCompanyId ? (
            <Link
              to={`/app/companies/${encodeURIComponent(fromCompanyId)}?tab=roadmap`}
              className="pp-int-nav-link"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Back to Company Application</span>
            </Link>
          ) : null}
        </div>

        <div className="pp-int-nav-pair">
          {previousTopic ? (
            <Link
              to={`/app/interview/technical/topics/${previousTopic.slug}${companySuffix}`}
              className="pp-int-nav-link"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Previous: {previousTopic.title}</span>
            </Link>
          ) : null}
          {nextTopic ? (
            <Link
              to={`/app/interview/technical/topics/${nextTopic.slug}${companySuffix}`}
              className="pp-int-nav-link"
            >
              <span>Next: {nextTopic.title}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      {fromCompanyId ? (
        <div
          className="pp-topic-company-context-banner"
          role="region"
          aria-label="Company application preparation context"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
            padding: "10px 14px",
            borderRadius: "10px",
            border: "1px solid var(--color-secondary-light)",
            background: "var(--color-background)",
            fontSize: "0.85rem",
          }}
        >
          <span>
            <strong>Company Roadmap Context:</strong> Completing this technical topic
            automatically updates all linked company preparation roadmaps.
          </span>
          <Link
            to={`/app/companies/${encodeURIComponent(fromCompanyId)}?tab=roadmap`}
            className="pp-int-nav-link"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Return to Roadmap</span>
          </Link>
        </div>
      ) : null}

      {/* Topic Header & Progress Summary */}
      <Card className="pp-topic-overview-card" elevated>
        <div className="pp-int-hero__main">
          <div className="pp-int-hero__copy">
            <div className="pp-int-q-card__badges">
              <Badge variant="primary">
                Module {topic.moduleNumber} · {topic.category}
              </Badge>
              {topic.topicCode ? (
                <Badge variant="info">Topic {topic.topicCode}</Badge>
              ) : null}
              <Badge
                variant={DIFFICULTY_VARIANTS[topic.difficulty] || "neutral"}
              >
                {topic.difficultyLabel}
              </Badge>
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              {topic.estimatedMinutes ? (
                <Badge variant="neutral">
                  <Clock size={12} aria-hidden="true" />
                  <span>{topic.estimatedMinutes} min</span>
                </Badge>
              ) : null}
            </div>

            <h1 className="pp-int-hero__title">{topic.title}</h1>
            <p className="pp-int-hero__subtitle">{topic.description}</p>
          </div>

          <div className="pp-topic-header-actions">
            <button
              type="button"
              className={`pp-int-bookmark-btn ${
                topic.isBookmarked ? "pp-int-bookmark-btn--active" : ""
              }`.trim()}
              aria-pressed={topic.isBookmarked}
              disabled={isTogglingTopicBookmark}
              onClick={handleToggleTopicBookmark}
            >
              <Bookmark size={14} aria-hidden="true" />
              <span>{topic.isBookmarked ? "Topic Saved" : "Save Topic"}</span>
            </button>

            {!isCompleted ? (
              <Button
                size="sm"
                variant="outline"
                loading={isUpdatingProgress}
                disabled={isUpdatingProgress}
                onClick={() =>
                  handleStatusChange(
                    topic.status === "in_progress"
                      ? "not_started"
                      : "in_progress"
                  )
                }
              >
                <PlayCircle size={14} aria-hidden="true" />
                <span>
                  {topic.status === "in_progress"
                    ? "Mark Not Started"
                    : "Mark In Progress"}
                </span>
              </Button>
            ) : null}

            <Button
              size="sm"
              variant={isCompleted ? "outline" : "primary"}
              loading={isUpdatingProgress}
              disabled={isUpdatingProgress}
              onClick={() =>
                handleStatusChange(isCompleted ? "not_started" : "completed")
              }
            >
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>
                {isCompleted ? "Mark Incomplete" : "Mark Topic Completed"}
              </span>
            </Button>
          </div>
        </div>

        {/* Separated Progress Breakdown */}
        <div className="pp-topic-triple-progress">
          <div className="pp-topic-progress-pill">
            <span className="pp-topic-progress-pill__label">Topic Status</span>
            <strong className="pp-topic-progress-pill__val">
              {statusMeta.label}
            </strong>
          </div>
          <div className="pp-topic-progress-pill">
            <span className="pp-topic-progress-pill__label">
              Resources Completed
            </span>
            <strong className="pp-topic-progress-pill__val">
              {progressStats.completedResources ?? 0} /{" "}
              {progressStats.totalResources ?? 0}
              {(progressStats.openedResources ?? 0) > 0
                ? ` (${progressStats.openedResources} opened)`
                : ""}
            </strong>
          </div>
          <div className="pp-topic-progress-pill">
            <span className="pp-topic-progress-pill__label">
              Questions Reviewed
            </span>
            <strong className="pp-topic-progress-pill__val">
              {progressStats.reviewedQuestions} / {progressStats.totalQuestions}
            </strong>
          </div>
        </div>

        <div className="pp-topic-progress-row">
          <ProgressBar
            value={
              (progressStats.totalResources ?? 0) > 0
                ? progressStats.resourceCompletionPercentage
                : isCompleted
                  ? 100
                  : 0
            }
            max={100}
            label={`Learning resources completed (${progressStats.completedResources ?? 0}/${progressStats.totalResources ?? 0})`}
          />
          {topic.completedAt ? (
            <span className="pp-topic-completed-at">
              Topic completed {formatDate(topic.completedAt)}
            </span>
          ) : null}
        </div>
      </Card>

      {/* Recommended / Resume Where You Left Off Spotlight */}
      {spotlightResource && isValidHttpUrl(spotlightResource.externalUrl) ? (
        <section
          className="pp-topic-spotlight"
          aria-label={
            isResuming ? "Resume learning where you left off" : "Recommended resource"
          }
        >
          <div className="pp-topic-spotlight__content">
            <span className="pp-topic-spotlight__badge">
              <Sparkles size={13} aria-hidden="true" />
              <span>
                {isResuming
                  ? "Resume Where You Left Off"
                  : "Recommended Starting Resource"}
              </span>
            </span>
            <h2 className="pp-topic-spotlight__title">
              {spotlightResource.title}
            </h2>
            <p className="pp-topic-spotlight__meta">
              {spotlightResource.provider} · {spotlightResource.resourceType}
              {spotlightResource.estimatedDuration
                ? ` · ${spotlightResource.estimatedDuration}`
                : ""}
            </p>
          </div>
          <a
            href={spotlightResource.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pp-int-cta"
            onClick={() => handleOpenExternalResource(spotlightResource)}
          >
            <span>{isResuming ? "Resume Resource" : "Start Recommended"}</span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        </section>
      ) : null}

      {/* Overview Metadata Grid: Why Important + Prerequisites + Objectives + Study Notes */}
      <div className="pp-topic-material-grid">
        <Card>
          <div className="pp-topic-section-head">
            <Compass size={18} aria-hidden="true" />
            <h2>Topic Overview &amp; Interview Relevance</h2>
          </div>

          {topic.whyImportant ? (
            <div className="pp-topic-overview-block">
              <h3 className="pp-topic-subhead">
                Why This Matters in Interviews
              </h3>
              <p className="pp-topic-overview-text">{topic.whyImportant}</p>
            </div>
          ) : null}

          {topic.prerequisites?.length > 0 ? (
            <div className="pp-topic-overview-block">
              <h3 className="pp-topic-subhead">Prerequisites</h3>
              <div className="pp-int-concepts">
                {topic.prerequisites.map((pre) => (
                  <Badge key={pre} variant="neutral">
                    {pre}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          {topic.learningObjectives.length > 0 ? (
            <div className="pp-topic-overview-block">
              <div className="pp-topic-section-head">
                <ListChecks size={16} aria-hidden="true" />
                <h3 className="pp-topic-subhead" style={{ margin: 0 }}>
                  Learning Objectives
                </h3>
              </div>
              <ul className="pp-topic-objectives">
                {topic.learningObjectives.map((obj, idx) => (
                  <li key={idx}>{obj}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>

        {topic.learningContent || safeResourceUrl ? (
          <Card>
            <div className="pp-topic-section-head">
              <BookOpen size={18} aria-hidden="true" />
              <h2>Core Concept Notes</h2>
            </div>
            {topic.learningContent ? (
              <pre className="pp-topic-study-content">
                {topic.learningContent}
              </pre>
            ) : null}
            {safeResourceUrl ? (
              <a
                href={safeResourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pp-int-nav-link"
                style={{ marginTop: "10px" }}
              >
                <span>Open Additional Topic Note</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            ) : null}
          </Card>
        ) : null}
      </div>

      {/* Collapsible External Learning Resource Sections */}
      <section
        className="pp-topic-resources-wrap"
        aria-label="External learning resources"
      >
        <div className="pp-topic-resources-header">
          <div>
            <h2 className="pp-topic-resources-heading">
              External Learning Materials ({resources.length})
            </h2>
            <p className="pp-topic-resources-sub">
              Study third-party documentation, tutorials, videos, and drills in
              order. Opening external links logs last-visited time only — mark
              resources complete explicitly as you finish them.
            </p>
          </div>
          <Badge variant="info">
            {progressStats.completedResources ?? 0}/{resources.length} completed
          </Badge>
        </div>

        {groupedSections.length === 0 ? (
          <Card>
            <EmptyState
              icon={<BookOpen size={24} />}
              title="No external learning resources configured yet"
              description="Review the core study summary above and attempt the topic practice questions below."
            />
          </Card>
        ) : (
          <div className="pp-res-sections">
            {groupedSections.map((section) => {
              const isOpen = Boolean(expandedSections[section.id]);
              const doneInSec = section.items.filter((i) => i.isCompleted).length;

              return (
                <section
                  key={section.id}
                  className="pp-res-section"
                  aria-label={section.title}
                >
                  <button
                    type="button"
                    className="pp-res-section__header"
                    aria-expanded={isOpen}
                    onClick={() => toggleSection(section.id)}
                  >
                    <div className="pp-res-section__title-wrap">
                      <span className="pp-res-section__chevron" aria-hidden="true">
                        {isOpen ? (
                          <ChevronDown size={17} />
                        ) : (
                          <ChevronRight size={17} />
                        )}
                      </span>
                      <div>
                        <h3 className="pp-res-section__title">
                          {section.title}
                        </h3>
                        <p className="pp-res-section__sub">{section.subtitle}</p>
                      </div>
                    </div>

                    <Badge variant={doneInSec === section.items.length ? "success" : "neutral"}>
                      {doneInSec}/{section.items.length} done
                    </Badge>
                  </button>

                  {isOpen ? (
                    <div className="pp-res-section__list">
                      {section.items.map((resource) => (
                        <ResourceCard
                          key={resource.id}
                          resource={resource}
                          isPending={pendingResourceId === resource.id}
                          onToggleComplete={handleToggleResourceComplete}
                          onToggleBookmark={handleToggleResourceBookmark}
                          onOpenResource={handleOpenExternalResource}
                        />
                      ))}
                    </div>
                  ) : null}
                </section>
              );
            })}
          </div>
        )}
      </section>

      {relatedCodingProblems.length > 0 ? (
        <Card>
          <div className="pp-topic-section-head">
            <Code2 size={18} aria-hidden="true" />
            <h2>Related Coding Practice Problems</h2>
          </div>
          <div className="pp-int-related-grid">
            {relatedCodingProblems.map((prob) => (
              <Link
                key={prob.id}
                to={`/app/practice/coding/${prob.slug}`}
                className="pp-int-related-card"
              >
                <span className="pp-int-related-card__title">{prob.title}</span>
                <div className="pp-int-q-card__badges">
                  <Badge
                    variant={DIFFICULTY_VARIANTS[prob.difficulty] || "neutral"}
                  >
                    {prob.difficultyLabel}
                  </Badge>
                  <Badge variant={prob.isSolved ? "success" : "neutral"}>
                    {prob.isSolved ? "Solved" : "Practice"}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        </Card>
      ) : null}

      <section
        aria-label="Technical practice questions"
        className="pp-topic-q-section"
      >
        <div className="pp-topic-section-head">
          <Cpu size={18} aria-hidden="true" />
          <h2>Practice Questions ({questions.length})</h2>
        </div>

        {questions.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Cpu size={24} />}
              title="No practice questions attached to this topic yet"
              description="Study the external learning materials above, practice related coding problems if listed, and mark the topic complete when ready."
            />
          </Card>
        ) : (
          <div className="pp-int-q-list">
            {questions.map((question) => (
              <TechnicalTopicQuestionCard
                key={question.id}
                question={question}
                onSaveResponse={saveResponse}
                isSavingResponse={isSavingResponse}
                onToggleBookmark={handleToggleQuestionBookmark}
                isBookmarkPending={pendingBookmarkQuestionId === question.id}
              />
            ))}
          </div>
        )}
      </section>

      <div className="pp-int-nav-bar pp-topic-bottom-nav">
        {previousTopic ? (
          <Link
            to={`/app/interview/technical/topics/${previousTopic.slug}${companySuffix}`}
            className="pp-int-cta"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Previous: {previousTopic.title}</span>
          </Link>
        ) : (
          <span />
        )}

        {nextTopic ? (
          <Link
            to={`/app/interview/technical/topics/${nextTopic.slug}${companySuffix}`}
            className="pp-int-cta"
          >
            <span>Next Topic: {nextTopic.title}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        ) : (
          <Link to={ROUTES.INTERVIEW_TECHNICAL} className="pp-int-cta">
            <span>Return to Technical Preparation</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}

/**
 * Dedicated Technical Preparation Topic Learning Page (/app/interview/technical/topics/:topicSlug).
 */
function TechnicalTopicWorkspace() {
  const { topicSlug } = useParams();
  return (
    <TechnicalTopicWorkspaceInner key={topicSlug || ""} topicSlug={topicSlug} />
  );
}

export default TechnicalTopicWorkspace;
