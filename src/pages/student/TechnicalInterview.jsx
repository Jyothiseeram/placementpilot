import { useMemo, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  Layers,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Target,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import InterviewCategoryCard from "../../components/interview/InterviewCategoryCard.jsx";
import InterviewFilters from "../../components/interview/InterviewFilters.jsx";
import InterviewQuestionCard from "../../components/interview/InterviewQuestionCard.jsx";
import InterviewStats from "../../components/interview/InterviewStats.jsx";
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
import { useDebounce } from "../../hooks/useDebounce.js";
import { useTechnicalInterview } from "../../hooks/useInterviewPrep.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { toAppError } from "../../shared/errors.js";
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

function TechnicalInterviewLoader() {
  return (
    <div
      className="pp-int-page"
      role="status"
      aria-live="polite"
      aria-label="Loading technical interview preparation"
    >
      <Card>
        <div style={{ display: "grid", gap: "10px" }}>
          <Skeleton width="min(200px, 60%)" height="0.9rem" />
          <Skeleton width="min(320px, 90%)" height="1.6rem" />
          <Skeleton width="min(480px, 100%)" height="1rem" />
        </div>
      </Card>
      <div className="pp-int-stats-grid">
        {[1, 2, 3, 4].map((slot) => (
          <Card key={slot}>
            <Skeleton width="50%" height="1.5rem" />
            <Skeleton width="80%" height="0.9rem" />
          </Card>
        ))}
      </div>
    </div>
  );
}

/**
 * Authenticated Technical Preparation Roadmap & Topic Discovery (/app/interview/technical).
 */
function TechnicalInterview() {
  usePageTitle(
    "Technical Preparation",
    "Follow the structured Technical Preparation roadmap across Programming Fundamentals, OOP, DSA, DBMS, OS, and Computer Networks."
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
  } = useTechnicalInterview();

  const [searchInput, setSearchInput] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [collapsedModules, setCollapsedModules] = useState({});

  const debouncedSearch = useDebounce(searchInput, 150);

  const questions = useMemo(() => data?.questions ?? [], [data?.questions]);
  const categoryGroups = data?.categoryGroups ?? [];
  const availableTopics = data?.availableTopics ?? [];
  const stats = data?.stats;
  const nextQuestionSlug = data?.nextQuestionSlug || null;
  const roadmapSummary = data?.roadmapSummary || null;
  const hasRoadmap = Boolean(roadmapSummary?.categories?.length);

  const filteredCategories = useMemo(() => {
    if (!hasRoadmap) return [];
    const query = debouncedSearch.trim().toLowerCase();

    return roadmapSummary.categories
      .filter((cat) => selectedTopic === "all" || cat.title === selectedTopic)
      .map((cat) => {
        const topics = cat.topics.filter((topic) => {
          if (
            selectedDifficulty !== "all" &&
            topic.difficulty !== selectedDifficulty
          ) {
            return false;
          }
          if (selectedStatus !== "all" && topic.status !== selectedStatus) {
            return false;
          }
          if (bookmarkedOnly && !topic.isBookmarked) {
            return false;
          }
          if (query) {
            const haystack = [
              topic.topicCode,
              topic.title,
              topic.description,
              topic.category,
              ...(topic.learningObjectives || []),
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase();
            if (!haystack.includes(query)) {
              return false;
            }
          }
          return true;
        });
        return { ...cat, filteredTopics: topics };
      })
      .filter((cat) => cat.filteredTopics.length > 0);
  }, [
    hasRoadmap,
    roadmapSummary,
    debouncedSearch,
    selectedTopic,
    selectedDifficulty,
    selectedStatus,
    bookmarkedOnly,
  ]);

  const filteredQuestions = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    return questions.filter((q) => {
      if (selectedTopic !== "all" && q.topic !== selectedTopic) {
        return false;
      }
      if (selectedDifficulty !== "all" && q.difficulty !== selectedDifficulty) {
        return false;
      }
      if (selectedStatus !== "all" && q.practiceStatus !== selectedStatus) {
        return false;
      }
      if (bookmarkedOnly && !q.isBookmarked) {
        return false;
      }
      if (query) {
        const matchesTitle = q.title.toLowerCase().includes(query);
        const matchesPrompt = (q.prompt || "").toLowerCase().includes(query);
        const matchesTopic = q.topic.toLowerCase().includes(query);
        const matchesConcept = q.concepts.some((c) =>
          c.toLowerCase().includes(query)
        );
        if (
          !matchesTitle &&
          !matchesPrompt &&
          !matchesTopic &&
          !matchesConcept
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    questions,
    debouncedSearch,
    selectedTopic,
    selectedDifficulty,
    selectedStatus,
    bookmarkedOnly,
  ]);

  if (isLoading) {
    return <TechnicalInterviewLoader />;
  }

  if (error) {
    return (
      <div className="pp-int-page">
        <Card>
          <ErrorState
            title="Unable to load technical interview questions"
            message={
              error.message ||
              "We could not retrieve published technical preparation data right now."
            }
            onRetry={() => refetch()}
            retryLabel="Retry Loading Questions"
          />
        </Card>
      </div>
    );
  }

  const activeFilterCount = [
    selectedTopic !== "all",
    selectedDifficulty !== "all",
    selectedStatus !== "all",
    bookmarkedOnly,
  ].filter(Boolean).length;

  const hasActiveFilters =
    Boolean(searchInput.trim()) || activeFilterCount > 0;

  function resetFilters() {
    setSearchInput("");
    setSelectedTopic("all");
    setSelectedDifficulty("all");
    setSelectedStatus("all");
    setBookmarkedOnly(false);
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
        res.bookmarked ? "Topic saved to bookmarks." : "Removed topic bookmark."
      );
    } catch (err) {
      toast.error(toAppError(err, "Unable to update topic bookmark.").message);
    }
  }

  const continueUrl = roadmapSummary?.nextTopicSlug
    ? `/app/interview/technical/topics/${roadmapSummary.nextTopicSlug}`
    : nextQuestionSlug
      ? `/app/interview/technical/${nextQuestionSlug}`
      : null;

  return (
    <div className="pp-int-page">
      {/* Hero Section */}
      <section className="pp-int-hero" aria-label="Technical preparation roadmap">
        <div className="pp-int-hero__body">
          <span className="pp-int-hero__badge">
            <Cpu size={14} aria-hidden="true" />
            <span>Structured CS &amp; Interview Roadmap</span>
          </span>

          <h1 className="pp-int-hero__title">Technical Preparation</h1>
          <p className="pp-int-hero__subtitle">
            Build mastery across Programming Fundamentals, Object-Oriented
            Programming, Data Structures &amp; Algorithms, DBMS, Operating
            Systems, and Computer Networks.
          </p>

          {hasRoadmap ? (
            <div className="pp-int-hero__progress">
              <div className="pp-int-hero__progress-meta">
                <span>
                  Overall preparation progress:{" "}
                  <strong>
                    {roadmapSummary.completedTopics} /{" "}
                    {roadmapSummary.totalTopics} topics completed
                  </strong>
                </span>
              </div>
              <ProgressBar
                value={roadmapSummary.completionPercentage}
                max={100}
                ariaLabel={`Technical preparation progress ${roadmapSummary.completionPercentage}%`}
              />
            </div>
          ) : stats ? (
            <div className="pp-int-hero__progress">
              <div className="pp-int-hero__progress-meta">
                <span>Overall question review progress</span>
              </div>
              <ProgressBar
                value={stats.completionPercentage ?? 0}
                max={100}
                ariaLabel="Overall technical review progress"
              />
            </div>
          ) : null}
        </div>

        {continueUrl ? (
          <div className="pp-int-hero__action-card">
            <span className="pp-int-hero__next-label">
              Next Incomplete Topic
            </span>
            <strong className="pp-int-hero__next-topic">
              {roadmapSummary?.nextTopicTitle || "Next Recommended Question"}
            </strong>
            <Link to={continueUrl} className="pp-int-cta pp-int-cta--hero">
              <span>Continue Learning</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        ) : null}
      </section>

      {/* 4 KPI Cards */}
      <InterviewStats
        stats={stats}
        hasRoadmap={hasRoadmap}
        label="Technical preparation statistics"
      />

      {hasRoadmap ? (
        <>
          {/* Search & Filters */}
          <Card className="pp-int-filters-card">
            <div
              className="pp-int-roadmap-toolbar"
              role="search"
              aria-label="Filter technical preparation topics"
            >
              <div className="pp-int-toolbar-top">
                <div className="pp-int-toolbar-search">
                  <Input
                    id="tech-topic-search"
                    label="Search technical topics"
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search by topic name, description, or keyword..."
                  />
                </div>

                <button
                  type="button"
                  className="pp-int-mobile-filter-toggle"
                  aria-label="Toggle filters"
                  aria-expanded={mobileFiltersOpen}
                  aria-controls="tech-filter-controls"
                  onClick={() => setMobileFiltersOpen((prev) => !prev)}
                >
                  <SlidersHorizontal size={15} aria-hidden="true" />
                  <span>
                    Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                  </span>
                </button>
              </div>

              <div
                id="tech-filter-controls"
                className={`pp-int-filter-controls ${
                  mobileFiltersOpen ? "pp-int-filter-controls--open" : ""
                }`.trim()}
              >
                <Select
                  id="tech-topic-category"
                  label="Category"
                  value={selectedTopic}
                  onChange={(e) => setSelectedTopic(e.target.value)}
                  options={[
                    { value: "all", label: "All Categories" },
                    ...roadmapSummary.categories.map((c) => ({
                      value: c.title,
                      label: `${c.moduleNumber}. ${c.title} (${c.completedTopics}/${c.totalTopics})`,
                    })),
                  ]}
                />

                <Select
                  id="tech-topic-status"
                  label="Topic status"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  options={[
                    { value: "all", label: "All Statuses" },
                    { value: "not_started", label: "Not Started" },
                    { value: "in_progress", label: "In Progress" },
                    { value: "completed", label: "Completed" },
                  ]}
                />

                <Select
                  id="tech-topic-difficulty"
                  label="Difficulty"
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                  options={[
                    { value: "all", label: "All Levels" },
                    { value: "easy", label: "Easy" },
                    { value: "medium", label: "Medium" },
                    { value: "hard", label: "Hard" },
                  ]}
                />

                <div className="pp-int-filter-actions">
                  <button
                    type="button"
                    className={`pp-int-chip-btn ${
                      bookmarkedOnly ? "pp-int-chip-btn--active" : ""
                    }`.trim()}
                    aria-pressed={bookmarkedOnly}
                    onClick={() => setBookmarkedOnly((prev) => !prev)}
                  >
                    <Bookmark size={14} aria-hidden="true" />
                    <span>Saved Topics Only</span>
                  </button>

                  {hasActiveFilters ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={resetFilters}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>Clear Filters</span>
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          </Card>

          {/* Module Sections with Fixed Module.Topic Numbering */}
          {filteredCategories.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Search size={24} />}
                title="No technical topics match your filters"
                description="Try adjusting your search keyword, category, completion status, difficulty, or saved-topics filter."
                action={
                  <Button variant="secondary" size="sm" onClick={resetFilters}>
                    Clear Filters
                  </Button>
                }
              />
            </Card>
          ) : (
            <div className="pp-tech-modules">
              {filteredCategories.map((category) => {
                const isExpanded = hasActiveFilters
                  ? true
                  : !collapsedModules[category.title];

                return (
                  <section
                    key={category.title}
                    className="pp-tech-module"
                    aria-label={`Module ${category.moduleNumber}: ${category.title}`}
                  >
                    <button
                      type="button"
                      className="pp-tech-module__header"
                      aria-expanded={isExpanded}
                      onClick={() => toggleModuleExpanded(category.title)}
                    >
                      <div className="pp-tech-module__heading-block">
                        <div className="pp-tech-module__title-row">
                          <span className="pp-tech-module__tag">
                            Module {category.moduleNumber}
                          </span>
                          <h2 className="pp-tech-module__title">
                            {category.title}
                          </h2>
                          <Badge
                            variant={
                              category.completedTopics === category.totalTopics
                                ? "success"
                                : "info"
                            }
                          >
                            {category.completedTopics}/{category.totalTopics}{" "}
                            topics
                          </Badge>
                        </div>
                        {category.description ? (
                          <p className="pp-tech-module__desc">
                            {category.description}
                          </p>
                        ) : null}
                      </div>

                      <div className="pp-tech-module__progress">
                        <div className="pp-tech-module__pct-row">
                          <span className="pp-tech-module__pct">
                            {category.completionPercentage}% completed
                          </span>
                          <span
                            className="pp-tech-module__chevron"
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
                          value={category.completionPercentage}
                          max={100}
                          size="sm"
                          ariaLabel={`${category.title} completion ${category.completionPercentage}%`}
                        />
                      </div>
                    </button>

                    {isExpanded ? (
                      <ol className="pp-tech-topic-list">
                        {category.filteredTopics.map((topic) => {
                          const statusMeta =
                            TOPIC_STATUS_META[topic.status] ||
                            TOPIC_STATUS_META.not_started;
                          const isCompleted = topic.status === "completed";
                          const primaryObjective =
                            topic.learningObjectives?.[0] || null;
                          const displayCode =
                            topic.topicCode ||
                            `${category.moduleNumber}.${topic.topicNumber || topic.stepNumber}`;

                          return (
                            <li
                              key={topic.id}
                              className={`pp-tech-topic-card ${
                                isCompleted ? "pp-tech-topic-card--completed" : ""
                              }`.trim()}
                            >
                              <div className="pp-tech-topic-card__main">
                                <span
                                  className={`pp-tech-topic-index ${
                                    isCompleted
                                      ? "pp-tech-topic-index--done"
                                      : topic.status === "in_progress"
                                        ? "pp-tech-topic-index--active"
                                        : ""
                                  }`.trim()}
                                  aria-label={`Topic ${displayCode}`}
                                >
                                  {isCompleted ? (
                                    <CheckCircle2
                                      size={16}
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    displayCode
                                  )}
                                </span>

                                <div className="pp-tech-topic-card__body">
                                  <div className="pp-tech-topic-card__title-row">
                                    <Link
                                      to={`/app/interview/technical/topics/${topic.slug}`}
                                      className="pp-tech-topic-card__title"
                                    >
                                      {displayCode} {topic.title}
                                    </Link>
                                    <Badge variant={statusMeta.variant}>
                                      {statusMeta.label}
                                    </Badge>
                                    <Badge
                                      variant={
                                        DIFFICULTY_VARIANTS[topic.difficulty] ||
                                        "neutral"
                                      }
                                    >
                                      {topic.difficultyLabel}
                                    </Badge>
                                  </div>

                                  <p className="pp-tech-topic-card__desc">
                                    {topic.description}
                                  </p>

                                  {primaryObjective ? (
                                    <p className="pp-tech-topic-card__obj">
                                      <Target size={13} aria-hidden="true" />
                                      <span>Objective: {primaryObjective}</span>
                                    </p>
                                  ) : null}

                                  <div className="pp-tech-topic-card__meta">
                                    <span className="pp-tech-meta-item">
                                      <Clock size={13} aria-hidden="true" />
                                      {topic.estimatedMinutes} min
                                    </span>
                                    <span className="pp-tech-meta-item">
                                      <Layers size={13} aria-hidden="true" />
                                      {topic.reviewedCount}/{topic.questionCount}{" "}
                                      questions reviewed
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="pp-tech-topic-card__actions">
                                <button
                                  type="button"
                                  className={`pp-int-bookmark-btn ${
                                    topic.isBookmarked
                                      ? "pp-int-bookmark-btn--active"
                                      : ""
                                  }`.trim()}
                                  aria-pressed={topic.isBookmarked}
                                  aria-label={
                                    topic.isBookmarked
                                      ? `Remove bookmark for ${topic.title}`
                                      : `Bookmark topic ${topic.title}`
                                  }
                                  disabled={pendingBookmarkTopicId === topic.id}
                                  onClick={() =>
                                    handleToggleTopicBookmark(topic.id)
                                  }
                                >
                                  <Bookmark size={14} aria-hidden="true" />
                                  <span>
                                    {topic.isBookmarked ? "Saved" : "Save"}
                                  </span>
                                </button>

                                <Link
                                  to={`/app/interview/technical/topics/${topic.slug}`}
                                  className="pp-int-cta"
                                >
                                  <span>Open Topic</span>
                                  <ArrowRight size={14} aria-hidden="true" />
                                </Link>
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    ) : null}
                  </section>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <>
          <section aria-label="Technical interview categories">
            <div className="pp-int-cat-grid">
              {categoryGroups.map((group) => (
                <InterviewCategoryCard
                  key={group.id}
                  group={group}
                  selectedTopic={selectedTopic}
                  onSelectTopic={setSelectedTopic}
                />
              ))}
            </div>
          </section>

          {questions.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Cpu size={26} />}
                title="No published technical interview questions available yet"
                description="Published technical interview questions have not been added yet. Check back soon or return to your dashboard."
                action={
                  <Link to={ROUTES.DASHBOARD} className="pp-int-cta">
                    Back to Dashboard
                  </Link>
                }
              />
            </Card>
          ) : (
            <>
              <InterviewFilters
                searchInput={searchInput}
                onSearchChange={setSearchInput}
                onClearSearch={() => setSearchInput("")}
                selectedTopic={selectedTopic}
                onTopicChange={setSelectedTopic}
                availableTopics={availableTopics}
                topicLabel="Topic"
                selectedDifficulty={selectedDifficulty}
                onDifficultyChange={setSelectedDifficulty}
                selectedStatus={selectedStatus}
                onStatusChange={setSelectedStatus}
                bookmarkedOnly={bookmarkedOnly}
                onToggleBookmarkedOnly={() =>
                  setBookmarkedOnly((prev) => !prev)
                }
                hasActiveFilters={hasActiveFilters}
                onResetFilters={resetFilters}
              />

              {filteredQuestions.length === 0 ? (
                <Card>
                  <EmptyState
                    icon={<Search size={24} />}
                    title={
                      searchInput.trim()
                        ? "No matching search results"
                        : "No questions match your filters"
                    }
                    description="Adjust your search text, topic, difficulty, or status filters to browse available questions."
                    action={
                      <Button variant="outline" onClick={resetFilters}>
                        Reset Filters
                      </Button>
                    }
                  />
                </Card>
              ) : (
                <div className="pp-int-q-list">
                  {filteredQuestions.map((question) => (
                    <InterviewQuestionCard
                      key={question.id}
                      question={question}
                      basePath="/app/interview/technical"
                      onToggleBookmark={handleToggleBookmark}
                      isBookmarkPending={
                        pendingBookmarkQuestionId === question.id
                      }
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

export default TechnicalInterview;
