import { useMemo, useState } from "react";
import { ArrowRight, Code2, Layers, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import Dsa100CollectionView from "../../components/coding/Dsa100CollectionView.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorState from "../../components/ui/ErrorState.jsx";
import Input from "../../components/ui/Input.jsx";
import Select from "../../components/ui/Select.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { toast } from "../../components/ui/toast.js";
import { useCodingDashboard } from "../../hooks/useCodingPractice.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { DIFFICULTY_LABELS, DIFFICULTY_LEVELS } from "../../shared/constants/difficulty.js";
import { toAppError } from "../../shared/errors.js";
import { formatDate } from "../../shared/utils/format.js";
import "./CodingPractice.css";

const DIFFICULTY_VARIANTS = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

const STATUS_VARIANTS = {
  solved: { label: "Solved", variant: "success" },
  attempted: { label: "Attempted", variant: "info" },
  unsolved: { label: "Unsolved", variant: "neutral" },
};

function CodingDiscoveryLoader() {
  return (
    <div
      className="pp-coding-page"
      role="status"
      aria-live="polite"
      aria-label="Loading coding practice"
    >
      <Card>
        <div style={{ display: "grid", gap: "10px" }}>
          <Skeleton width="min(180px, 60%)" height="0.9rem" />
          <Skeleton width="min(320px, 90%)" height="1.6rem" />
          <Skeleton width="min(460px, 100%)" height="1rem" />
        </div>
      </Card>
      <div className="pp-coding-stats-grid">
        {[1, 2, 3, 4].map((slot) => (
          <Card key={slot}>
            <Skeleton width="60%" height="1.6rem" />
            <Skeleton width="80%" height="0.9rem" />
          </Card>
        ))}
      </div>
    </div>
  );
}

/**
 * Authenticated Coding Practice Discovery Dashboard (/app/practice/coding).
 * Features the dedicated 100 DSA Problems – Placement Preparation collection
 * alongside the built-in interactive coding workspace.
 */
function CodingPractice() {
  usePageTitle(
    "Coding Practice",
    "Practice the 100 DSA Problems placement collection and built-in workspace problems."
  );

  const {
    data,
    isLoading,
    error,
    refetch,
    saveTrackerProgress,
    isSavingTracker,
    toggleBookmark,
  } = useCodingDashboard();

  const [activeCollectionTab, setActiveCollectionTab] = useState("dsa100");
  const [searchInput, setSearchInput] = useState("");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const [selectedTopic, setSelectedTopic] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const debouncedSearch = useDebounce(searchInput, 150);

  const dsaCollection = data?.dsaCollection ?? null;
  const hasDsaCollection = Boolean(dsaCollection?.problems?.length);
  const effectiveTab = hasDsaCollection ? activeCollectionTab : "workspace";

  const workspaceProblems = useMemo(() => {
    if (Array.isArray(data?.workspaceProblems)) {
      return data.workspaceProblems;
    }
    return data?.problems ?? [];
  }, [data?.workspaceProblems, data?.problems]);

  const workspaceAvailableTopics = useMemo(() => {
    if (!hasDsaCollection) {
      return data?.availableTopics ?? [];
    }
    const topicSet = new Set();
    for (const p of workspaceProblems) {
      for (const tag of p.topicTags || []) {
        topicSet.add(tag);
      }
    }
    return [...topicSet].sort((a, b) => a.localeCompare(b));
  }, [hasDsaCollection, data?.availableTopics, workspaceProblems]);

  const stats = data?.stats ?? {
    publishedCount: 0,
    solvedCount: 0,
    attemptedCount: 0,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    totalSubmissions: 0,
  };

  const filteredWorkspaceProblems = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    return workspaceProblems.filter((problem) => {
      if (selectedDifficulty !== "all" && problem.difficulty !== selectedDifficulty) {
        return false;
      }
      if (selectedTopic !== "all" && !problem.topicTags.includes(selectedTopic)) {
        return false;
      }
      if (selectedStatus === "solved" && !problem.solved) {
        return false;
      }
      if (selectedStatus === "unsolved" && problem.solved) {
        return false;
      }
      if (query) {
        const matchesTitle = problem.title.toLowerCase().includes(query);
        const matchesTopic = problem.topicTags.some((t) =>
          t.toLowerCase().includes(query)
        );
        if (!matchesTitle && !matchesTopic) {
          return false;
        }
      }
      return true;
    });
  }, [
    workspaceProblems,
    debouncedSearch,
    selectedDifficulty,
    selectedTopic,
    selectedStatus,
  ]);

  const nextRecommendedDsa = useMemo(() => {
    const list = dsaCollection?.problems ?? [];
    return (
      list.find((p) => p.trackerStatus === "in_progress") ||
      list.find((p) => p.trackerStatus === "review") ||
      list.find((p) => p.trackerStatus === "not_started") ||
      null
    );
  }, [dsaCollection?.problems]);

  if (isLoading) {
    return <CodingDiscoveryLoader />;
  }

  if (error) {
    return (
      <div className="pp-coding-page">
        <Card>
          <ErrorState
            title="Unable to load coding problems"
            message={
              error.message ||
              "We could not retrieve published coding problems right now."
            }
            onRetry={() => refetch()}
            retryLabel="Retry Loading Problems"
          />
        </Card>
      </div>
    );
  }

  async function handleDsaStatusChange(item, nextStatus) {
    try {
      await saveTrackerProgress({
        questionId: item.id,
        trackerStatus: nextStatus,
        attemptDate: item.attemptDate || undefined,
        personalNotes: item.personalNotes || "",
      });
      toast.success(`Updated #${item.serialNumber} ${item.title}.`);
    } catch (err) {
      const appError = toAppError(err, "Unable to update problem status.");
      toast.error(appError.message);
    }
  }

  async function handleDsaBookmarkToggle(item) {
    try {
      const res = await toggleBookmark({ questionId: item.id });
      toast.success(
        res?.isBookmarked
          ? `Bookmarked #${item.serialNumber} ${item.title}.`
          : `Removed bookmark for #${item.serialNumber}.`
      );
    } catch (err) {
      const appError = toAppError(err, "Unable to toggle bookmark.");
      toast.error(appError.message);
    }
  }

  async function handleDsaMarkOpened(item) {
    try {
      await saveTrackerProgress({
        questionId: item.id,
        markOpened: true,
      });
    } catch {
      // Do not interrupt external navigation
    }
  }

  const topicOptions = [
    { value: "all", label: "All Topics" },
    ...workspaceAvailableTopics.map((topic) => ({ value: topic, label: topic })),
  ];

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    selectedDifficulty !== "all" ||
    selectedTopic !== "all" ||
    selectedStatus !== "all";

  function resetFilters() {
    setSearchInput("");
    setSelectedDifficulty("all");
    setSelectedTopic("all");
    setSelectedStatus("all");
  }

  return (
    <div className="pp-coding-page">
      <Card className="pp-coding-hero" elevated>
        <div className="pp-coding-hero__main">
          <div className="pp-coding-hero__copy">
            <div className="pp-coding-hero__eyebrow">
              <Code2 size={14} aria-hidden="true" />
              <span>Coding Practice · Placement Preparation</span>
            </div>
            <h1 className="pp-coding-hero__title">Coding Practice</h1>
            <p className="pp-coding-hero__subtitle">
              Track your progress across the curated 100 DSA Problems placement
              collection and practice built-in workspace challenges.
            </p>
          </div>
          {nextRecommendedDsa ? (
            <Link
              to={`/app/practice/coding/${nextRecommendedDsa.slug}`}
              className="pp-coding-cta"
            >
              <span>
                Resume #{nextRecommendedDsa.serialNumber} {nextRecommendedDsa.title}
              </span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : (
            <Badge variant="neutral">Live Execution: Not Configured</Badge>
          )}
        </div>

        {hasDsaCollection ? (
          <div
            className="pp-dsa-collection-tabs"
            role="tablist"
            aria-label="Coding practice collections"
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === "dsa100"}
              className={`pp-dsa-collection-tab ${
                effectiveTab === "dsa100" ? "pp-dsa-collection-tab--active" : ""
              }`.trim()}
              onClick={() => setActiveCollectionTab("dsa100")}
            >
              <Layers size={15} aria-hidden="true" />
              <span>100 DSA Problems – Placement Preparation</span>
              <Badge variant={effectiveTab === "dsa100" ? "primary" : "neutral"}>
                {dsaCollection.stats.solved}/{dsaCollection.stats.total}
              </Badge>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === "workspace"}
              className={`pp-dsa-collection-tab ${
                effectiveTab === "workspace" ? "pp-dsa-collection-tab--active" : ""
              }`.trim()}
              onClick={() => setActiveCollectionTab("workspace")}
            >
              <Code2 size={15} aria-hidden="true" />
              <span>Built-in Code Editor</span>
              <Badge variant={effectiveTab === "workspace" ? "primary" : "neutral"}>
                {workspaceProblems.length}
              </Badge>
            </button>
          </div>
        ) : null}
      </Card>

      {effectiveTab === "dsa100" && hasDsaCollection ? (
        <Dsa100CollectionView
          collection={dsaCollection}
          onStatusChange={handleDsaStatusChange}
          onToggleBookmark={handleDsaBookmarkToggle}
          onMarkOpened={handleDsaMarkOpened}
          isSavingTracker={isSavingTracker}
        />
      ) : (
        <>
          <div className="pp-coding-stats-grid">
            <div className="pp-coding-stat-card">
              <span className="pp-coding-stat-card__value">{stats.publishedCount}</span>
              <span className="pp-coding-stat-card__label">Published Problems</span>
            </div>
            <div className="pp-coding-stat-card">
              <span className="pp-coding-stat-card__value">{stats.solvedCount}</span>
              <span className="pp-coding-stat-card__label">Problems Solved</span>
            </div>
            <div className="pp-coding-stat-card pp-coding-stat-card--easy">
              <span className="pp-coding-stat-card__value">{stats.easySolved}</span>
              <span className="pp-coding-stat-card__label">Easy Solved</span>
            </div>
            <div className="pp-coding-stat-card pp-coding-stat-card--medium">
              <span className="pp-coding-stat-card__value">{stats.mediumSolved}</span>
              <span className="pp-coding-stat-card__label">Medium Solved</span>
            </div>
            <div className="pp-coding-stat-card pp-coding-stat-card--hard">
              <span className="pp-coding-stat-card__value">{stats.hardSolved}</span>
              <span className="pp-coding-stat-card__label">Hard Solved</span>
            </div>
            <div className="pp-coding-stat-card">
              <span className="pp-coding-stat-card__value">
                {stats.totalSubmissions}
              </span>
              <span className="pp-coding-stat-card__label">Total Attempts</span>
            </div>
          </div>

          {workspaceProblems.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Code2 size={26} />}
                title="No published coding problems available yet"
                description="Published coding questions have not been added to the database yet. Check back once coding problems are published."
                action={
                  <Link to={ROUTES.DASHBOARD} className="pp-coding-cta">
                    Back to Dashboard
                  </Link>
                }
              />
            </Card>
          ) : (
            <>
              <Card className="pp-coding-controls">
                <div className="pp-coding-controls__top">
                  <div className="pp-coding-search">
                    <Input
                      id="coding-problem-search"
                      label="Search problems"
                      type="search"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Search by problem title or topic tag..."
                    />
                  </div>

                  {workspaceAvailableTopics.length > 0 ? (
                    <div className="pp-coding-topic-select">
                      <Select
                        id="coding-topic-filter"
                        label="Topic / Tag"
                        options={topicOptions}
                        value={selectedTopic}
                        onChange={(e) => setSelectedTopic(e.target.value)}
                      />
                    </div>
                  ) : null}

                  {hasActiveFilters ? (
                    <Button variant="outline" size="sm" onClick={resetFilters}>
                      Reset Filters
                    </Button>
                  ) : null}
                </div>

                <div
                  className="pp-coding-pill-row"
                  role="group"
                  aria-label="Filter by difficulty and status"
                >
                  <button
                    type="button"
                    className={`pp-coding-pill ${
                      selectedDifficulty === "all" ? "pp-coding-pill--active" : ""
                    }`.trim()}
                    aria-pressed={selectedDifficulty === "all"}
                    onClick={() => setSelectedDifficulty("all")}
                  >
                    All Levels
                  </button>
                  {DIFFICULTY_LEVELS.map((level) => (
                    <button
                      key={level}
                      type="button"
                      className={`pp-coding-pill ${
                        selectedDifficulty === level ? "pp-coding-pill--active" : ""
                      }`.trim()}
                      aria-pressed={selectedDifficulty === level}
                      onClick={() => setSelectedDifficulty(level)}
                    >
                      {DIFFICULTY_LABELS[level]}
                    </button>
                  ))}

                  <button
                    type="button"
                    className={`pp-coding-pill ${
                      selectedStatus === "solved" ? "pp-coding-pill--active" : ""
                    }`.trim()}
                    aria-pressed={selectedStatus === "solved"}
                    onClick={() =>
                      setSelectedStatus((prev) =>
                        prev === "solved" ? "all" : "solved"
                      )
                    }
                  >
                    Solved
                  </button>
                  <button
                    type="button"
                    className={`pp-coding-pill ${
                      selectedStatus === "unsolved" ? "pp-coding-pill--active" : ""
                    }`.trim()}
                    aria-pressed={selectedStatus === "unsolved"}
                    onClick={() =>
                      setSelectedStatus((prev) =>
                        prev === "unsolved" ? "all" : "unsolved"
                      )
                    }
                  >
                    Unsolved
                  </button>
                </div>
              </Card>

              {filteredWorkspaceProblems.length === 0 ? (
                <Card>
                  <EmptyState
                    icon={<Search size={24} />}
                    title="No coding problems match your filters"
                    description="Adjust your search query, difficulty, or topic filter to see available problems."
                    action={
                      <Button variant="outline" onClick={resetFilters}>
                        Reset Filters
                      </Button>
                    }
                  />
                </Card>
              ) : (
                <div className="pp-coding-problem-list">
                  {filteredWorkspaceProblems.map((problem) => {
                    const statusMeta =
                      STATUS_VARIANTS[problem.status] || STATUS_VARIANTS.unsolved;
                    return (
                      <article key={problem.id} className="pp-coding-problem-row">
                        <div className="pp-coding-problem-row__main">
                          <Link
                            to={`/app/practice/coding/${problem.slug}`}
                            className="pp-coding-problem-row__title"
                          >
                            {problem.title}
                          </Link>

                          <div className="pp-coding-problem-row__badges">
                            <Badge
                              variant={
                                DIFFICULTY_VARIANTS[problem.difficulty] || "neutral"
                              }
                            >
                              {problem.difficultyLabel}
                            </Badge>
                            <Badge variant={statusMeta.variant}>
                              {statusMeta.label}
                            </Badge>
                            {problem.topicTags.map((tag) => (
                              <Badge key={tag} variant="neutral">
                                {tag}
                              </Badge>
                            ))}
                          </div>

                          {problem.attemptCount > 0 ? (
                            <div className="pp-coding-problem-row__meta">
                              {problem.attemptCount}{" "}
                              {problem.attemptCount === 1 ? "attempt" : "attempts"}
                              {problem.latestAttemptAt
                                ? ` · Last activity ${formatDate(problem.latestAttemptAt)}`
                                : ""}
                            </div>
                          ) : null}
                        </div>

                        <div className="pp-coding-problem-row__actions">
                          <Link
                            to={`/app/practice/coding/${problem.slug}`}
                            className="pp-coding-cta"
                          >
                            <span>
                              {problem.attemptCount > 0 ? "Open Workspace" : "Solve"}
                            </span>
                            <ArrowRight size={15} aria-hidden="true" />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

export default CodingPractice;
