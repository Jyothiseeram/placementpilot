import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Lightbulb,
  ListChecks,
  PlayCircle,
  Send,
  Target,
} from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import AnswerFeedback from "../../components/aptitude/AnswerFeedback.jsx";
import AnswerOptions from "../../components/aptitude/AnswerOptions.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorState from "../../components/ui/ErrorState.jsx";
import ProgressBar from "../../components/ui/ProgressBar.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { toast } from "../../components/ui/toast.js";
import { APTITUDE_RESOURCE_GROUPS } from "../../data/aptitudeResources.js";
import { useAptitudeTopicWorkspace } from "../../hooks/useAptitudePractice.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { toAppError } from "../../shared/errors.js";
import { formatDate } from "../../shared/utils/format.js";
import { isValidHttpUrl } from "../../shared/utils/validators.js";
import "./AptitudePractice.css";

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

const RESOURCE_GROUP_ICONS = {
  video: PlayCircle,
  conceptual: BookOpen,
  practice: Target,
  reference: FileText,
};

function TopicLoader() {
  return (
    <div
      className="pp-apt-page"
      role="status"
      aria-live="polite"
      aria-label="Loading aptitude topic"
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

function TopicPracticeQuestionItem({
  question,
  index,
  onSubmitAnswer,
  isSubmitting,
  onToggleBookmark,
  isBookmarkPending,
}) {
  const [selectedOption, setSelectedOption] = useState("");
  const [submitResult, setSubmitResult] = useState(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const timerRef = useRef(0);

  useEffect(() => {
    timerRef.current = Date.now();
  }, []);

  const choiceById = new Map(question.choices.map((c) => [c.id, c.text]));
  const showingPriorFeedback =
    !submitResult &&
    !isRetrying &&
    Boolean(question.latestAttempt && question.verifiedFeedback);

  const activeFeedback = submitResult
    ? submitResult
    : showingPriorFeedback
      ? {
          isCorrect: question.latestAttempt.isCorrect,
          selectedOption: question.latestAttempt.selectedOption,
          correctOptionId: question.verifiedFeedback.correctOptionId,
          explanation: question.verifiedFeedback.explanation,
          timeSpentSeconds: question.latestAttempt.timeSpentSeconds,
        }
      : null;

  const isLockedWithFeedback = Boolean(activeFeedback);
  const effectiveSelectedOption = submitResult
    ? submitResult.selectedOption
    : showingPriorFeedback
      ? question.latestAttempt.selectedOption
      : selectedOption;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!effectiveSelectedOption) {
      setSubmitError("Please choose one option before submitting.");
      return;
    }
    setSubmitError("");
    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - timerRef.current) / 1000)
    );
    try {
      const result = await onSubmitAnswer({
        questionId: question.id,
        selectedOption: effectiveSelectedOption,
        timeSpentSeconds: elapsedSeconds,
      });
      setSubmitResult(result);
      setIsRetrying(false);
      toast.success(
        result.isCorrect
          ? "Correct answer! Topic progress synchronized."
          : "Submission recorded. Review the explanation below."
      );
    } catch (err) {
      const appError = toAppError(err, "Unable to submit answer.");
      setSubmitError(appError.message);
      toast.error(appError.message);
    }
  }

  function handleTryAgain() {
    setSubmitResult(null);
    setSelectedOption("");
    setIsRetrying(true);
    setSubmitError("");
    timerRef.current = Date.now();
  }

  return (
    <Card>
      <div className="pp-topic-q-card">
        <div className="pp-topic-q-card__head">
          <div className="pp-apt-ws-badges">
            <Badge variant="neutral">Question {index + 1}</Badge>
            <Badge variant={DIFFICULTY_VARIANTS[question.difficulty] || "neutral"}>
              {question.difficultyLabel}
            </Badge>
            {question.isCompleted ? (
              <Badge variant="success">Solved</Badge>
            ) : question.hasAttempted ? (
              <Badge variant="info">Attempted</Badge>
            ) : null}
          </div>

          <div className="pp-apt-ws-header-actions">
            <button
              type="button"
              className={`pp-apt-bookmark-btn ${
                question.isBookmarked ? "pp-apt-bookmark-btn--active" : ""
              }`}
              onClick={() => onToggleBookmark({ questionId: question.id })}
              disabled={isBookmarkPending}
              aria-pressed={question.isBookmarked}
            >
              <Bookmark size={13} aria-hidden="true" />
              <span>{question.isBookmarked ? "Saved" : "Bookmark"}</span>
            </button>

            <Link
              to={`/app/practice/aptitude/${question.slug}`}
              className="pp-apt-nav-link"
            >
              <span>Full Workspace</span>
              <ExternalLink size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <h3 className="pp-topic-q-card__title">{question.title}</h3>
        <p className="pp-apt-ws-prompt">{question.prompt}</p>

        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: "14px" }}
          noValidate
        >
          <AnswerOptions
            name={`aptitude-mcq-${question.id}`}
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
                size="sm"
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
  );
}

function AptitudeTopicWorkspaceInner({ topicSlug }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fromCompanyId = searchParams.get("fromCompany");

  const {
    workspace,
    isLoading,
    error,
    refetch,
    submitAnswer,
    isSubmitting,
    saveChecklistProgress,
    isSavingChecklist,
    toggleTopicBookmark,
    isTogglingTopicBookmark,
    toggleQuestionBookmark,
    pendingBookmarkQuestionId,
  } = useAptitudeTopicWorkspace(topicSlug);

  usePageTitle(
    workspace?.topic ? `${workspace.topic.title} — Aptitude` : "Aptitude Topic",
    workspace?.topic?.description ||
      "Study aptitude concepts, explore external learning resources, and solve practice questions."
  );

  if (isLoading) {
    return <TopicLoader />;
  }

  if (error) {
    return (
      <div className="pp-apt-page">
        <Card>
          <ErrorState
            title="Unable to load aptitude topic"
            message={
              error.message || "We could not retrieve this aptitude topic."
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
      <div className="pp-apt-page">
        <Card>
          <EmptyState
            icon={<Brain size={26} />}
            title="Aptitude topic not found"
            description="This topic does not exist in the published aptitude preparation roadmap."
            action={
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => navigate(ROUTES.STUDENT_APTITUDE)}
              >
                Back to Aptitude Roadmap
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const { topic, previousTopic, nextTopic, questions, progressStats } = workspace;
  const companySuffix = fromCompanyId
    ? `?fromCompany=${encodeURIComponent(fromCompanyId)}`
    : "";
  const statusMeta =
    TOPIC_STATUS_META[topic.status] || TOPIC_STATUS_META.not_started;

  async function handleChecklistToggle(itemId) {
    const currentSet = new Set(topic.completedChecklist || []);
    if (currentSet.has(itemId)) {
      currentSet.delete(itemId);
    } else {
      currentSet.add(itemId);
    }
    try {
      await saveChecklistProgress({
        roadmapId: topic.roadmapId,
        roadmapItemId: topic.id,
        learningCompleted: topic.learningCompleted,
        completedChecklist: [...currentSet],
        note: topic.notes,
        attemptedCount: progressStats.attemptedQuestions,
        solvedCount: progressStats.solvedQuestions,
        questionCount: progressStats.totalQuestions,
      });
    } catch (err) {
      toast.error(toAppError(err, "Unable to update concept checklist.").message);
    }
  }

  async function handleToggleLearningSection() {
    const nextLearningDone = !topic.learningCompleted;
    const allChecklistIds = nextLearningDone
      ? (topic.checklistItems || []).map((c) => c.id)
      : topic.completedChecklist || [];

    try {
      await saveChecklistProgress({
        roadmapId: topic.roadmapId,
        roadmapItemId: topic.id,
        learningCompleted: nextLearningDone,
        completedChecklist: allChecklistIds,
        note: topic.notes,
        attemptedCount: progressStats.attemptedQuestions,
        solvedCount: progressStats.solvedQuestions,
        questionCount: progressStats.totalQuestions,
      });
      toast.success(
        nextLearningDone
          ? "Concept learning section marked complete."
          : "Concept learning section reopened."
      );
    } catch (err) {
      toast.error(toAppError(err, "Unable to update learning section.").message);
    }
  }

  async function handleSetExplicitTopicStatus(nextStatus) {
    try {
      await saveChecklistProgress({
        roadmapId: topic.roadmapId,
        roadmapItemId: topic.id,
        learningCompleted:
          nextStatus === "completed" ? true : topic.learningCompleted,
        completedChecklist: topic.completedChecklist || [],
        note: topic.notes,
        explicitStatus: nextStatus,
        attemptedCount: progressStats.attemptedQuestions,
        solvedCount: progressStats.solvedQuestions,
        questionCount: progressStats.totalQuestions,
      });
      toast.success(
        nextStatus === "completed"
          ? `${topic.title} marked as Completed.`
          : `${topic.title} updated to In Progress.`
      );
    } catch (err) {
      toast.error(toAppError(err, "Unable to save topic status.").message);
    }
  }

  async function handleToggleTopicBookmark() {
    try {
      const res = await toggleTopicBookmark({ roadmapItemId: topic.id });
      toast.success(
        res.bookmarked ? "Topic saved to bookmarks." : "Topic bookmark removed."
      );
    } catch (err) {
      toast.error(toAppError(err, "Unable to update topic bookmark.").message);
    }
  }

  const safeResources = (topic.resources || []).filter((res) =>
    isValidHttpUrl(res.url)
  );
  const groupedResources = APTITUDE_RESOURCE_GROUPS.map((group) => ({
    ...group,
    items: safeResources.filter((r) => r.category === group.id),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="pp-apt-page">
      {/* Header Navigation + Topic Title */}
      <header className="pp-apt-ws-nav">
        <div className="pp-apt-ws-nav-left">
          {fromCompanyId ? (
            <Link
              to={`/app/companies/${encodeURIComponent(fromCompanyId)}?tab=roadmap`}
              className="pp-apt-nav-link"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Back to Company Preparation</span>
            </Link>
          ) : null}
          <Link to={ROUTES.STUDENT_APTITUDE} className="pp-apt-nav-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Aptitude Roadmap</span>
          </Link>
        </div>

        <button
          type="button"
          className={`pp-apt-bookmark-btn ${
            topic.isBookmarked ? "pp-apt-bookmark-btn--active" : ""
          }`}
          onClick={handleToggleTopicBookmark}
          disabled={isTogglingTopicBookmark}
          aria-pressed={topic.isBookmarked}
        >
          <Bookmark size={14} aria-hidden="true" />
          <span>{topic.isBookmarked ? "Saved Topic" : "Save Topic"}</span>
        </button>
      </header>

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
            <strong>Company Roadmap Context:</strong> Progress and accuracy on this
            aptitude topic automatically synchronize with your company preparation roadmaps.
          </span>
          <Link
            to={`/app/companies/${encodeURIComponent(fromCompanyId)}?tab=roadmap`}
            className="pp-apt-nav-link"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Return to Roadmap</span>
          </Link>
        </div>
      ) : null}

      <Card>
        <div className="pp-topic-header">
          <div className="pp-apt-ws-badges">
            <Badge variant="info">
              Topic {topic.stepNumber} of {topic.totalSteps}
            </Badge>
            <Badge variant="neutral">{topic.category}</Badge>
            <Badge variant={DIFFICULTY_VARIANTS[topic.difficulty] || "neutral"}>
              {topic.difficultyLabel}
            </Badge>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            <span className="pp-topic-meta-pill">
              <Clock size={13} aria-hidden="true" />
              ~{topic.estimatedMinutes} min
            </span>
          </div>

          <h1 className="pp-topic-header__title">{topic.title}</h1>
          <p className="pp-topic-header__desc">{topic.description}</p>
        </div>
      </Card>

      {/* Two-Column Topic Workspace */}
      <div className="pp-topic-ws-layout">
        {/* Main Content Column */}
        <div className="pp-topic-ws-main">
          {/* A. Topic Overview & Learning Objectives */}
          <Card>
            <div className="pp-topic-section">
              <h2 className="pp-topic-section__heading">
                <BookOpen size={17} aria-hidden="true" />
                <span>Topic Overview & Learning Objectives</span>
              </h2>

              {topic.learningObjectives?.length > 0 ? (
                <div className="pp-topic-objectives">
                  <h3 className="pp-topic-subhead">What You Will Master</h3>
                  <ul className="pp-topic-obj-list">
                    {topic.learningObjectives.map((obj) => (
                      <li key={obj}>{obj}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {topic.learningContent ? (
                <div className="pp-topic-notes">
                  <h3 className="pp-topic-subhead">Core Study Summary</h3>
                  <pre className="pp-topic-notes__pre">
                    {topic.learningContent}
                  </pre>
                </div>
              ) : null}
            </div>
          </Card>

          {/* B. Concept Checklist & Learning Completion */}
          <Card>
            <div className="pp-topic-section">
              <div className="pp-topic-section__header-row">
                <h2 className="pp-topic-section__heading">
                  <ListChecks size={17} aria-hidden="true" />
                  <span>Concept Study Checklist</span>
                </h2>
                <Badge
                  variant={topic.learningCompleted ? "success" : "neutral"}
                >
                  {topic.learningCompleted
                    ? "Learning Completed"
                    : `${progressStats.checklistDoneCount}/${progressStats.checklistTotal} concepts checked`}
                </Badge>
              </div>

              {topic.checklistItems?.length > 0 ? (
                <ul className="pp-topic-checklist">
                  {topic.checklistItems.map((item) => {
                    const checked = (topic.completedChecklist || []).includes(
                      item.id
                    );
                    return (
                      <li key={item.id}>
                        <label
                          className={`pp-topic-check-item ${
                            checked ? "pp-topic-check-item--done" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={isSavingChecklist}
                            onChange={() => handleChecklistToggle(item.id)}
                          />
                          <span>{item.label}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : null}

              <div className="pp-topic-learning-ack">
                <div>
                  <strong>Completed studying external concept lessons?</strong>
                  <p className="pp-topic-ack-hint">
                    Visiting external links never auto-completes this topic. Mark
                    your study section done once you understand the concepts,
                    then solve the practice questions below.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={topic.learningCompleted ? "secondary" : "primary"}
                  loading={isSavingChecklist}
                  onClick={handleToggleLearningSection}
                  aria-pressed={topic.learningCompleted}
                >
                  <Check size={14} aria-hidden="true" />
                  <span>
                    {topic.learningCompleted
                      ? "Learning Section Completed"
                      : "Mark Learning Section Completed"}
                  </span>
                </Button>
              </div>
            </div>
          </Card>

          {/* C. Curated External Learning Resources */}
          <Card>
            <div className="pp-topic-section" id="learning-resources">
              <div className="pp-topic-section__header-row">
                <h2 className="pp-topic-section__heading">
                  <ExternalLink size={17} aria-hidden="true" />
                  <span>Curated External Learning Resources</span>
                </h2>
                <span className="pp-topic-resource-count">
                  {safeResources.length} topic-specific references
                </span>
              </div>
              <p className="pp-topic-resource-disclaimer">
                Curated third-party video tutorials, concept articles, and extra
                drill banks open in a new tab. PlacementPilot organizes the
                preparation flow and does not host external third-party content.
              </p>

              <div className="pp-topic-resource-groups">
                {groupedResources.map((group) => {
                  const GroupIcon =
                    RESOURCE_GROUP_ICONS[group.id] || ExternalLink;
                  return (
                    <div key={group.id} className="pp-resource-group">
                      <div className="pp-resource-group__head">
                        <h3 className="pp-resource-group__title">
                          <GroupIcon size={15} aria-hidden="true" />
                          <span>{group.label}</span>
                        </h3>
                        <span className="pp-resource-group__sub">
                          {group.description}
                        </span>
                      </div>

                      <div className="pp-resource-cards">
                        {group.items.map((res) => (
                          <article key={res.id} className="pp-resource-card">
                            <div className="pp-resource-card__body">
                              <div className="pp-resource-card__meta">
                                <Badge variant="info">{res.platform}</Badge>
                                <Badge variant="neutral">{group.badge}</Badge>
                                {res.level ? (
                                  <Badge variant="neutral">{res.level}</Badge>
                                ) : null}
                              </div>
                              <h4 className="pp-resource-card__title">
                                {res.title}
                              </h4>
                              <p className="pp-resource-card__desc">
                                {res.description}
                              </p>
                            </div>
                            <a
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="pp-resource-card__btn"
                            >
                              <span>Open Resource</span>
                              <ExternalLink size={14} aria-hidden="true" />
                            </a>
                          </article>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* D. Important Formulas & Exam Shortcuts */}
          {topic.formulasAndShortcuts?.length > 0 ? (
            <Card>
              <div className="pp-topic-section">
                <h2 className="pp-topic-section__heading">
                  <Lightbulb size={17} aria-hidden="true" />
                  <span>Important Formulas & Shortcuts</span>
                </h2>
                <div className="pp-formula-grid">
                  {topic.formulasAndShortcuts.map((item) => (
                    <div key={item.label} className="pp-formula-card">
                      <strong className="pp-formula-card__label">
                        {item.label}
                      </strong>
                      <code className="pp-formula-card__expr">
                        {item.expression}
                      </code>
                      <p className="pp-formula-card__tip">{item.tip}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ) : null}

          {/* E. Practice Questions CTA + Inline Question Practice */}
          <section
            id="topic-practice-questions"
            className="pp-topic-questions-section"
            aria-label="Topic practice questions"
          >
            <div className="pp-topic-practice-banner">
              <div>
                <h2 className="pp-apt-section-heading">
                  Practice Questions ({questions.length})
                </h2>
                <p className="pp-apt-page-subtitle">
                  Apply the concepts above on PlacementPilot’s verified MCQ
                  practice set to update your topic accuracy and completion.
                </p>
              </div>
              <Badge
                variant={
                  progressStats.solvedQuestions >= questions.length &&
                  questions.length > 0
                    ? "success"
                    : "info"
                }
              >
                {progressStats.solvedQuestions} / {questions.length} solved
              </Badge>
            </div>

            {questions.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<Brain size={26} />}
                  title="No topic-specific MCQs published yet"
                  description="Complete the concept checklist and external resources above, or check back as new questions are published."
                />
              </Card>
            ) : (
              questions.map((question, idx) => (
                <TopicPracticeQuestionItem
                  key={question.id}
                  question={question}
                  index={idx}
                  onSubmitAnswer={submitAnswer}
                  isSubmitting={isSubmitting}
                  onToggleBookmark={toggleQuestionBookmark}
                  isBookmarkPending={pendingBookmarkQuestionId === question.id}
                />
              ))
            )}
          </section>

          {/* Previous / Next Topic Footer */}
          <footer
            className="pp-apt-ws-nav"
            aria-label="Previous and next topic navigation"
          >
            {previousTopic ? (
              <Link
                to={`/app/practice/aptitude/topics/${previousTopic.slug}${companySuffix}`}
                className="pp-apt-nav-link"
              >
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Previous: {previousTopic.title}</span>
              </Link>
            ) : (
              <Link to={ROUTES.STUDENT_APTITUDE} className="pp-apt-nav-link">
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Aptitude Roadmap</span>
              </Link>
            )}

            {nextTopic ? (
              <Link
                to={`/app/practice/aptitude/topics/${nextTopic.slug}${companySuffix}`}
                className="pp-apt-cta"
              >
                <span>Next Topic: {nextTopic.title}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            ) : null}
          </footer>
        </div>

        {/* Right Preparation Sidebar */}
        <aside
          className="pp-topic-ws-sidebar"
          aria-label="Topic preparation progress"
        >
          <Card>
            <div className="pp-topic-sidebar-card">
              <div className="pp-topic-sidebar-card__head">
                <h2 className="pp-topic-sidebar-title">Topic Progress</h2>
                <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              </div>

              <div className="pp-topic-sidebar-pct-row">
                <strong>{progressStats.completionPercentage}%</strong>
                <span>overall topic readiness</span>
              </div>
              <ProgressBar
                value={progressStats.completionPercentage}
                ariaLabel={`Topic progress ${progressStats.completionPercentage}%`}
              />

              <dl className="pp-topic-sidebar-stats">
                <div>
                  <dt>Learning checklist</dt>
                  <dd>
                    {progressStats.checklistDoneCount} /{" "}
                    {progressStats.checklistTotal}
                  </dd>
                </div>
                <div>
                  <dt>Learning section</dt>
                  <dd>
                    {progressStats.learningCompleted ? "Completed" : "Pending"}
                  </dd>
                </div>
                <div>
                  <dt>External resources</dt>
                  <dd>{progressStats.totalResources} curated links</dd>
                </div>
                <div>
                  <dt>Questions attempted</dt>
                  <dd>
                    {progressStats.attemptedQuestions} /{" "}
                    {progressStats.totalQuestions}
                  </dd>
                </div>
                <div>
                  <dt>Questions solved</dt>
                  <dd>
                    {progressStats.solvedQuestions} /{" "}
                    {progressStats.totalQuestions}
                  </dd>
                </div>
                {topic.threshold ? (
                  <div>
                    <dt>Completion rule</dt>
                    <dd>
                      {topic.threshold.requiredSolved > 0
                        ? `Solve ≥ ${topic.threshold.requiredSolved} at ≥ ${topic.threshold.minAccuracyPercentage ?? 60}% accuracy`
                        : "Complete learning checklist"}
                    </dd>
                  </div>
                ) : null}
              </dl>

              {topic.completedAt ? (
                <p className="pp-topic-sidebar-completed-at">
                  Completed on {formatDate(topic.completedAt)}
                </p>
              ) : null}

              <div className="pp-topic-sidebar-actions">
                <a
                  href="#topic-practice-questions"
                  className="pp-apt-cta pp-apt-cta--full"
                >
                  <span>Practice Questions</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </a>

                {topic.status !== "completed" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={isSavingChecklist}
                    onClick={() => handleSetExplicitTopicStatus("completed")}
                  >
                    <CheckCircle2 size={15} aria-hidden="true" />
                    <span>Mark Topic Completed</span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    loading={isSavingChecklist}
                    onClick={() => handleSetExplicitTopicStatus("in_progress")}
                  >
                    <span>Reopen Topic</span>
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {nextTopic ? (
            <Card>
              <div className="pp-topic-next-rec">
                <span className="pp-topic-next-rec__eyebrow">
                  Next Recommended Topic
                </span>
                <strong className="pp-topic-next-rec__title">
                  {nextTopic.title}
                </strong>
                {nextTopic.category ? (
                  <span className="pp-topic-next-rec__cat">
                    {nextTopic.category}
                  </span>
                ) : null}
                <Link
                  to={`/app/practice/aptitude/topics/${nextTopic.slug}`}
                  className="pp-apt-nav-link"
                >
                  <span>Go to Next Topic</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

export default function AptitudeTopicWorkspace() {
  const { topicSlug } = useParams();
  return <AptitudeTopicWorkspaceInner key={topicSlug} topicSlug={topicSlug} />;
}
