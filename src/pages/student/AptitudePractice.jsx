import { useMemo, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Layers,
  RotateCcw,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";
import AptitudeFilters from "../../components/aptitude/AptitudeFilters.jsx";
import AptitudeQuestionCard from "../../components/aptitude/AptitudeQuestionCard.jsx";
import AptitudeStats from "../../components/aptitude/AptitudeStats.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorState from "../../components/ui/ErrorState.jsx";
import Input from "../../components/ui/Input.jsx";
import ProgressBar from "../../components/ui/ProgressBar.jsx";
import Select from "../../components/ui/Select.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { toast } from "../../components/ui/toast.js";
import { useAptitudeDashboard } from "../../hooks/useAptitudePractice.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { toAppError } from "../../shared/errors.js";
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

function AptitudeLoader() {
  return (
    <div
      className="pp-apt-page"
      role="status"
      aria-live="polite"
      aria-label="Loading aptitude practice"
    >
      <Card>
        <div style={{ display: "grid", gap: "10px" }}>
          <Skeleton width="min(180px, 60%)" height="0.9rem" />
          <Skeleton width="min(300px, 90%)" height="1.6rem" />
          <Skeleton width="min(460px, 100%)" height="1rem" />
        </div>
      </Card>
      <div className="pp-apt-stats-grid pp-apt-stats-grid--primary">
        {[1, 2, 3, 4].map((slot) => (
          <Card key={slot}>
            <Skeleton width="55%" height="1.5rem" />
            <Skeleton width="80%" height="0.9rem" />
          </Card>
        ))}
      </div>
    </div>
  );
}

/**
 * Legacy fallback discovery view preserved cleanly when only flat question-bank data is provided.
 */
function LegacyQuestionBankSection({
  questions,
  availableCategories,
  searchInput,
  setSearchInput,
  selectedCategory,
  setSelectedCategory,
  selectedDifficulty,
  setSelectedDifficulty,
  selectedStatus,
  setSelectedStatus,
  bookmarkedOnly,
  setBookmarkedOnly,
  hasActiveFilters,
  onResetFilters,
  onToggleBookmark,
  pendingBookmarkQuestionId,
}) {
  return (
    <>
      <AptitudeFilters
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        onClearSearch={() => setSearchInput("")}
        selectedCategory={selectedCategory}
        availableCategories={availableCategories}
        onCategoryChange={setSelectedCategory}
        selectedDifficulty={selectedDifficulty}
        onDifficultyChange={setSelectedDifficulty}
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
        bookmarkedOnly={bookmarkedOnly}
        onToggleBookmarkedOnly={() => setBookmarkedOnly((prev) => !prev)}
        onResetFilters={onResetFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {questions.length === 0 ? (
        <Card>
          <EmptyState
            icon={
              hasActiveFilters ? (
                <Search size={26} />
              ) : (
                <Brain size={26} />
              )
            }
            title={
              hasActiveFilters
                ? "No questions match your filters"
                : "No published aptitude questions available yet"
            }
            description={
              hasActiveFilters
                ? "Try clearing or relaxing your category, difficulty, status, or search filters."
                : "Published aptitude MCQs will appear here once added."
            }
            action={
              hasActiveFilters ? (
                <Button variant="secondary" size="sm" onClick={onResetFilters}>
                  Reset Filters
                </Button>
              ) : null
            }
          />
        </Card>
      ) : (
        <section
          className="pp-apt-list"
          aria-label={`Aptitude questions (${questions.length})`}
        >
          {questions.map((question) => (
            <AptitudeQuestionCard
              key={question.id}
              question={question}
              onToggleBookmark={onToggleBookmark}
              isBookmarkPending={pendingBookmarkQuestionId === question.id}
            />
          ))}
        </section>
      )}
    </>
  );
}

export default function AptitudePractice() {
  usePageTitle(
    "Aptitude Preparation — PlacementPilot",
    "Follow your structured aptitude roadmap, study curated external resources, and practice topic-linked placement questions."
  );

  const {
    data,
    isLoading,
    error,
    refetch,
    toggleBookmark,
    pendingBookmarkQuestionId,
    toggleTopicBookmark,
    pendingBookmarkTopicId,
  } = useAptitudeDashboard();

  // Topic roadmap filters
  const [topicSearchInput, setTopicSearchInput] = useState("");
  const [selectedModule, setSelectedModule] = useState("all");
  const [selectedTopicDifficulty, setSelectedTopicDifficulty] = useState("all");
  const [selectedTopicStatus, setSelectedTopicStatus] = useState("all");
  const [topicBookmarkedOnly, setTopicBookmarkedOnly] = useState(false);
  const [collapsedModules, setCollapsedModules] = useState({});
  const [showAllQuestionsDrawer, setShowAllQuestionsDrawer] = useState(false);

  // Legacy question bank filters
  const [searchInput, setSearchInput] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const debouncedTopicSearch = useDebounce(topicSearchInput, 180);
  const debouncedQuestionSearch = useDebounce(searchInput, 200);

  const stats = useMemo(
    () =>
      data?.stats ?? {
        availableQuestions: 0,
        questionsAttempted: 0,
        questionsSolved: 0,
        totalAttempts: 0,
        correctAnswers: 0,
        accuracyPercentage: 0,
        easyCompleted: 0,
        mediumCompleted: 0,
        hardCompleted: 0,
      },
    [data?.stats]
  );

  const availableCategories = useMemo(
    () => data?.availableCategories ?? [],
    [data?.availableCategories]
  );
  const questionItems = useMemo(
    () => data?.questions ?? [],
    [data?.questions]
  );
  const roadmapSummary = data?.roadmapSummary ?? data?.roadmap ?? null;

  const filteredQuestions = useMemo(() => {
    const queryText = debouncedQuestionSearch.trim().toLowerCase();
    return questionItems.filter((question) => {
      if (selectedCategory !== "all" && question.category !== selectedCategory) {
        return false;
      }
      if (
        selectedDifficulty !== "all" &&
        question.difficulty !== selectedDifficulty
      ) {
        return false;
      }
      if (selectedStatus !== "all" && question.attemptStatus !== selectedStatus) {
        return false;
      }
      if (bookmarkedOnly && !question.isBookmarked) {
        return false;
      }
      if (queryText) {
        const haystack = [
          question.title,
          question.prompt,
          question.category,
          question.topic,
          question.companyTag,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(queryText)) {
          return false;
        }
      }
      return true;
    });
  }, [
    questionItems,
    selectedCategory,
    selectedDifficulty,
    selectedStatus,
    bookmarkedOnly,
    debouncedQuestionSearch,
  ]);

  const hasActiveTopicFilters =
    Boolean(topicSearchInput.trim()) ||
    selectedModule !== "all" ||
    selectedTopicDifficulty !== "all" ||
    selectedTopicStatus !== "all" ||
    topicBookmarkedOnly;

  const filteredRoadmapCategories = useMemo(() => {
    if (!roadmapSummary?.categories) return [];
    const queryText = debouncedTopicSearch.trim().toLowerCase();

    return roadmapSummary.categories
      .filter(
        (cat) => selectedModule === "all" || cat.title === selectedModule
      )
      .map((cat) => {
        const filteredTopics = cat.topics.filter((topic) => {
          if (
            selectedTopicStatus !== "all" &&
            topic.status !== selectedTopicStatus
          ) {
            return false;
          }
          if (
            selectedTopicDifficulty !== "all" &&
            topic.difficulty !== selectedTopicDifficulty
          ) {
            return false;
          }
          if (topicBookmarkedOnly && !topic.isBookmarked) {
            return false;
          }
          if (queryText) {
            const haystack = `${topic.title} ${topic.description} ${topic.category}`
              .toLowerCase();
            if (!haystack.includes(queryText)) {
              return false;
            }
          }
          return true;
        });

        return {
          ...cat,
          topics: filteredTopics,
        };
      })
      .filter((cat) => cat.topics.length > 0);
  }, [
    roadmapSummary,
    selectedModule,
    selectedTopicStatus,
    selectedTopicDifficulty,
    topicBookmarkedOnly,
    debouncedTopicSearch,
  ]);

  if (isLoading) {
    return <AptitudeLoader />;
  }

  if (error) {
    return (
      <div className="pp-apt-page">
        <Card>
          <ErrorState
            title="Unable to load aptitude questions"
            message={
              error.message ||
              "We could not retrieve published aptitude preparation data right now."
            }
            onRetry={() => refetch()}
            retryLabel="Retry Loading Questions"
          />
        </Card>
      </div>
    );
  }

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    selectedCategory !== "all" ||
    selectedDifficulty !== "all" ||
    selectedStatus !== "all" ||
    bookmarkedOnly;

  function resetFilters() {
    setSearchInput("");
    setSelectedCategory("all");
    setSelectedDifficulty("all");
    setSelectedStatus("all");
    setBookmarkedOnly(false);
  }

  function resetTopicFilters() {
    setTopicSearchInput("");
    setSelectedModule("all");
    setSelectedTopicDifficulty("all");
    setSelectedTopicStatus("all");
    setTopicBookmarkedOnly(false);
  }

  function toggleModuleExpanded(moduleTitle) {
    setCollapsedModules((prev) => ({
      ...prev,
      [moduleTitle]: !prev[moduleTitle],
    }));
  }

  async function handleToggleBookmark(questionId) {
    try {
      const res = await toggleBookmark({ questionId });
      toast.success(
        res.bookmarked ? "Question saved to bookmarks." : "Removed bookmark."
      );
    } catch (err) {
      const appError = toAppError(err, "Unable to update bookmark.");
      toast.error(appError.message);
    }
  }

  async function handleToggleTopicBookmark(topicId) {
    try {
      const res = await toggleTopicBookmark({ roadmapItemId: topicId });
      toast.success(
        res.bookmarked
          ? "Topic added to saved list."
          : "Removed topic from saved list."
      );
    } catch (err) {
      toast.error(toAppError(err, "Unable to update topic bookmark.").message);
    }
  }

  const continueUrl = roadmapSummary?.nextTopicSlug
    ? `/app/practice/aptitude/topics/${roadmapSummary.nextTopicSlug}`
    : data?.nextQuestionSlug
      ? `/app/practice/aptitude/${data.nextQuestionSlug}`
      : null;

  return (
    <div className="pp-apt-page">
      {/* Page Header */}
      <header className="pp-apt-page-header">
        <div>
          <p className="pp-apt-breadcrumb" aria-label="Breadcrumb">
            Workspace <span>/</span> Aptitude Practice
          </p>
          <h1 className="pp-apt-page-title">Aptitude Preparation</h1>
          <p className="pp-apt-page-subtitle">
            Follow your structured roadmap and prepare systematically.
          </p>
        </div>
        {continueUrl ? (
          <Link to={continueUrl} className="pp-apt-primary-btn">
            <span>Continue Preparation</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        ) : null}
      </header>

      {/* Hero Banner */}
      {roadmapSummary ? (
        <section className="pp-apt-hero" aria-label="Aptitude roadmap overview">
          <div className="pp-apt-hero__body">
            <span className="pp-apt-hero__badge">
              Structured Aptitude Preparation
            </span>
            <h2 className="pp-apt-hero__title">
              {roadmapSummary.totalTopics}-Topic Placement Readiness Track
            </h2>
            <p className="pp-apt-hero__subtitle">
              Study curated video lessons and concept notes per topic, check off
              core concepts, then verify speed with timed MCQs.
            </p>

            <div className="pp-apt-hero__progress-panel">
              <div className="pp-apt-hero__metrics">
                <div className="pp-apt-hero__metric">
                  <span className="pp-apt-hero__metric-label">Total topics</span>
                  <strong className="pp-apt-hero__metric-val">
                    {roadmapSummary.totalTopics}
                  </strong>
                </div>
                <div className="pp-apt-hero__metric">
                  <span className="pp-apt-hero__metric-label">Completed</span>
                  <strong className="pp-apt-hero__metric-val">
                    {roadmapSummary.completedTopics}
                  </strong>
                </div>
                <div className="pp-apt-hero__metric">
                  <span className="pp-apt-hero__metric-label">In progress</span>
                  <strong className="pp-apt-hero__metric-val">
                    {roadmapSummary.inProgressTopics}
                  </strong>
                </div>
                <div className="pp-apt-hero__metric">
                  <span className="pp-apt-hero__metric-label">Completion</span>
                  <strong className="pp-apt-hero__metric-val">
                    {roadmapSummary.completionPercentage}%
                  </strong>
                </div>
              </div>
              <ProgressBar
                value={roadmapSummary.completionPercentage}
                ariaLabel={`Overall aptitude completion ${roadmapSummary.completionPercentage}%`}
              />
            </div>
          </div>

          {continueUrl && roadmapSummary.nextTopicTitle ? (
            <div className="pp-apt-hero__next-card">
              <span className="pp-apt-hero__next-eyebrow">
                Next Recommended Topic
              </span>
              <strong className="pp-apt-hero__next-title">
                {roadmapSummary.nextTopicTitle}
              </strong>
              <span className="pp-apt-hero__next-meta">
                Study external resources and solve topic practice MCQs
              </span>
              <Link to={continueUrl} className="pp-apt-hero__cta">
                <span>Continue Learning</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </section>
      ) : (
        <section className="pp-apt-hero" aria-label="Aptitude question bank">
          <div className="pp-apt-hero__body">
            <span className="pp-apt-hero__badge">
              Structured Aptitude Preparation
            </span>
            <h2 className="pp-apt-hero__title">Aptitude Question Practice</h2>
            <p className="pp-apt-hero__subtitle">
              Solve timed quantitative, logical reasoning, and verbal MCQs with
              instant server-verified feedback.
            </p>
          </div>
        </section>
      )}

      {/* Primary + Difficulty Statistics */}
      <AptitudeStats stats={stats} />

      {roadmapSummary ? (
        <>
          {/* Combined Search & Filtering Toolbar */}
          <Card>
            <div className="pp-apt-roadmap-toolbar" role="search" aria-label="Filter aptitude topics">
              <div className="pp-apt-roadmap-toolbar__search">
                <Input
                  label="Search topics"
                  value={topicSearchInput}
                  onChange={(e) => setTopicSearchInput(e.target.value)}
                  placeholder="Search by topic name or syllabus..."
                  aria-label="Search aptitude topics"
                />
              </div>

              <div className="pp-apt-roadmap-toolbar__controls">
                <Select
                  label="Module"
                  value={selectedModule}
                  onChange={(e) => setSelectedModule(e.target.value)}
                  options={[
                    { value: "all", label: "All Modules" },
                    ...roadmapSummary.categories.map((c) => ({
                      value: c.title,
                      label: `${c.title} (${c.totalTopics})`,
                    })),
                  ]}
                />

                <Select
                  label="Completion Status"
                  value={selectedTopicStatus}
                  onChange={(e) => setSelectedTopicStatus(e.target.value)}
                  options={[
                    { value: "all", label: "All Statuses" },
                    { value: "not_started", label: "Not Started" },
                    { value: "in_progress", label: "In Progress" },
                    { value: "completed", label: "Completed" },
                  ]}
                />

                <Select
                  label="Difficulty"
                  value={selectedTopicDifficulty}
                  onChange={(e) => setSelectedTopicDifficulty(e.target.value)}
                  options={[
                    { value: "all", label: "All Difficulties" },
                    { value: "easy", label: "Easy" },
                    { value: "medium", label: "Medium" },
                    { value: "hard", label: "Hard" },
                  ]}
                />

                <div className="pp-apt-toolbar-toggles">
                  <button
                    type="button"
                    className={`pp-apt-chip-btn ${
                      topicBookmarkedOnly ? "pp-apt-chip-btn--active" : ""
                    }`}
                    aria-pressed={topicBookmarkedOnly}
                    onClick={() => setTopicBookmarkedOnly((prev) => !prev)}
                  >
                    <Bookmark size={14} aria-hidden="true" />
                    <span>Saved Topics</span>
                  </button>

                  {hasActiveTopicFilters ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={resetTopicFilters}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>Clear Filters</span>
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          </Card>

          {/* Module 1 / 2 / 3 Structured Topics */}
          {filteredRoadmapCategories.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Search size={26} />}
                title="No aptitude topics match your filters"
                description="Try clearing your search query or adjusting the module, completion status, difficulty, or saved filters."
                action={
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={resetTopicFilters}
                  >
                    Clear Filters
                  </Button>
                }
              />
            </Card>
          ) : (
            <div className="pp-roadmap-sections">
              {filteredRoadmapCategories.map((module) => {
                const isExpanded = hasActiveTopicFilters
                  ? true
                  : !collapsedModules[module.title];

                return (
                  <section
                    key={module.title}
                    className="pp-roadmap-module"
                    aria-label={module.moduleTitle || module.title}
                  >
                    <button
                      type="button"
                      className="pp-roadmap-module__header"
                      aria-expanded={isExpanded}
                      onClick={() => toggleModuleExpanded(module.title)}
                    >
                      <div className="pp-roadmap-module__heading-block">
                        <div className="pp-roadmap-module__title-row">
                          <span className="pp-roadmap-module__tag">
                            Module {module.moduleNumber}
                          </span>
                          <h2 className="pp-roadmap-module__title">
                            {module.title}
                          </h2>
                          <Badge
                            variant={
                              module.completedTopics === module.totalTopics
                                ? "success"
                                : "info"
                            }
                          >
                            {module.completedTopics}/{module.totalTopics} topics
                          </Badge>
                        </div>
                        {module.description ? (
                          <p className="pp-roadmap-module__desc">
                            {module.description}
                          </p>
                        ) : null}
                      </div>

                      <div className="pp-roadmap-module__progress">
                        <div className="pp-roadmap-module__pct-row">
                          <span className="pp-roadmap-module__pct">
                            {module.completionPercentage}% completed
                          </span>
                          <span
                            className="pp-roadmap-module__chevron"
                            aria-hidden="true"
                          >
                            {isExpanded ? (
                              <ChevronDown size={18} />
                            ) : (
                              <ChevronRight size={18} />
                            )}
                          </span>
                        </div>
                        <ProgressBar
                          value={module.completionPercentage}
                          size="sm"
                          ariaLabel={`${module.title} module progress ${module.completionPercentage}%`}
                        />
                      </div>
                    </button>

                    {isExpanded ? (
                      <div className="pp-roadmap-topic-list">
                        {module.topics.map((topic) => {
                          const statusMeta =
                            TOPIC_STATUS_META[topic.status] ||
                            TOPIC_STATUS_META.not_started;

                          return (
                            <article
                              key={topic.id}
                              className={`pp-topic-row ${
                                topic.status === "completed"
                                  ? "pp-topic-row--done"
                                  : ""
                              }`}
                            >
                              <div className="pp-topic-row__main">
                                <span
                                  className={`pp-topic-step ${
                                    topic.status === "completed"
                                      ? "pp-topic-step--done"
                                      : topic.status === "in_progress"
                                        ? "pp-topic-step--active"
                                        : ""
                                  }`}
                                  aria-label={`Topic ${topic.stepNumber}`}
                                >
                                  {topic.status === "completed" ? (
                                    <CheckCircle2 size={16} aria-hidden="true" />
                                  ) : (
                                    String(topic.stepNumber).padStart(2, "0")
                                  )}
                                </span>

                                <div className="pp-topic-row__content">
                                  <div className="pp-topic-row__title-bar">
                                    <Link
                                      to={`/app/practice/aptitude/topics/${topic.slug}`}
                                      className="pp-topic-row__title"
                                    >
                                      {topic.title}
                                    </Link>
                                    <Badge
                                      variant={
                                        DIFFICULTY_VARIANTS[topic.difficulty] ||
                                        "neutral"
                                      }
                                    >
                                      {topic.difficultyLabel}
                                    </Badge>
                                    <Badge variant={statusMeta.variant}>
                                      {statusMeta.label}
                                    </Badge>
                                  </div>

                                  <p className="pp-topic-row__desc">
                                    {topic.description}
                                  </p>

                                  <div className="pp-topic-row__meta-strip">
                                    <span className="pp-topic-meta-pill">
                                      <Clock size={13} aria-hidden="true" />
                                      ~{topic.estimatedMinutes} min
                                    </span>
                                    <span className="pp-topic-meta-pill">
                                      <BookOpen size={13} aria-hidden="true" />
                                      {topic.resourceCount} learning resources
                                    </span>
                                    <span className="pp-topic-meta-pill">
                                      <Layers size={13} aria-hidden="true" />
                                      {topic.attemptedCount}/{topic.questionCount} attempted
                                      {" · "}
                                      {topic.solvedCount} solved
                                    </span>
                                  </div>

                                  <div className="pp-topic-row__progress-line">
                                    <ProgressBar
                                      value={topic.progressPercentage ?? 0}
                                      size="sm"
                                      ariaLabel={`${topic.title} progress`}
                                    />
                                    <span className="pp-topic-row__progress-pct">
                                      {topic.progressPercentage ?? 0}%
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="pp-topic-row__actions">
                                <button
                                  type="button"
                                  className={`pp-apt-bookmark-btn ${
                                    topic.isBookmarked
                                      ? "pp-apt-bookmark-btn--active"
                                      : ""
                                  }`}
                                  onClick={() => handleToggleTopicBookmark(topic.id)}
                                  disabled={pendingBookmarkTopicId === topic.id}
                                  aria-pressed={topic.isBookmarked}
                                  aria-label={
                                    topic.isBookmarked
                                      ? `Remove bookmark for ${topic.title}`
                                      : `Save topic ${topic.title}`
                                  }
                                >
                                  <Bookmark size={14} aria-hidden="true" />
                                  <span>{topic.isBookmarked ? "Saved" : "Save"}</span>
                                </button>

                                <Link
                                  to={`/app/practice/aptitude/topics/${topic.slug}`}
                                  className="pp-apt-cta"
                                >
                                  <span>Open Topic</span>
                                  <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    ) : null}
                  </section>
                );
              })}
            </div>
          )}

          {/* Optional Direct Question Bank Drawer */}
          {questionItems.length > 0 ? (
            <section className="pp-apt-all-questions" aria-label="Direct Question Bank">
              <div className="pp-apt-all-questions__toggle-bar">
                <div>
                  <h2 className="pp-apt-section-heading">
                    Published Question Bank ({questionItems.length})
                  </h2>
                  <p className="pp-apt-page-subtitle">
                    Prefer jumping straight into mixed MCQs across topics? Expand
                    the question bank below.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowAllQuestionsDrawer((prev) => !prev)}
                  aria-expanded={showAllQuestionsDrawer}
                >
                  {showAllQuestionsDrawer
                    ? "Hide Question Bank"
                    : "Browse All Questions"}
                </Button>
              </div>

              {showAllQuestionsDrawer ? (
                <div className="pp-apt-all-questions__body">
                  <LegacyQuestionBankSection
                    questions={filteredQuestions}
                    availableCategories={availableCategories}
                    searchInput={searchInput}
                    setSearchInput={setSearchInput}
                    selectedCategory={selectedCategory}
                    setSelectedCategory={setSelectedCategory}
                    selectedDifficulty={selectedDifficulty}
                    setSelectedDifficulty={setSelectedDifficulty}
                    selectedStatus={selectedStatus}
                    setSelectedStatus={setSelectedStatus}
                    bookmarkedOnly={bookmarkedOnly}
                    setBookmarkedOnly={setBookmarkedOnly}
                    hasActiveFilters={hasActiveFilters}
                    onResetFilters={resetFilters}
                    onToggleBookmark={handleToggleBookmark}
                    pendingBookmarkQuestionId={pendingBookmarkQuestionId}
                  />
                </div>
              ) : null}
            </section>
          ) : null}
        </>
      ) : (
        <LegacyQuestionBankSection
          questions={filteredQuestions}
          availableCategories={availableCategories}
          searchInput={searchInput}
          setSearchInput={setSearchInput}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          selectedDifficulty={selectedDifficulty}
          setSelectedDifficulty={setSelectedDifficulty}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
          bookmarkedOnly={bookmarkedOnly}
          setBookmarkedOnly={setBookmarkedOnly}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={resetFilters}
          onToggleBookmark={handleToggleBookmark}
          pendingBookmarkQuestionId={pendingBookmarkQuestionId}
        />
      )}
    </div>
  );
}
