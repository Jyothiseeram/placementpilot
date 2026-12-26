import { useMemo, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  LayoutGrid,
  List,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";
import { DSA_TRACKER_STATUSES } from "../../data/dsa100Problems.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { formatDate } from "../../shared/utils/format.js";
import { isValidHttpUrl } from "../../shared/utils/validators.js";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import Input from "../ui/Input.jsx";
import ProgressBar from "../ui/ProgressBar.jsx";
import Select from "../ui/Select.jsx";

const DIFFICULTY_BADGE_VARIANTS = {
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
 * 100 DSA Problems – Placement Preparation collection dashboard, analytics, filters,
 * list/card views, and persistent status/bookmark controls.
 */
function Dsa100CollectionView({
  collection,
  onStatusChange,
  onToggleBookmark,
  onMarkOpened,
  isSavingTracker = false,
}) {
  const [searchInput, setSearchInput] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [sortOrder, setSortOrder] = useState("serial_asc");
  const [savedOnly, setSavedOnly] = useState(false);
  const [viewMode, setViewMode] = useState("list");
  const [showTopicBreakdown, setShowTopicBreakdown] = useState(true);

  const debouncedSearch = useDebounce(searchInput, 150);

  const problems = useMemo(
    () => collection?.problems ?? [],
    [collection?.problems]
  );
  const stats = collection?.stats ?? {
    total: 0,
    solved: 0,
    inProgress: 0,
    review: 0,
    notStarted: 0,
    attempted: 0,
    bookmarked: 0,
    completionPercentage: 0,
  };
  const difficultyAnalytics = collection?.difficultyAnalytics ?? {};
  const topicAnalytics = collection?.topicAnalytics ?? [];
  const availableTopics = collection?.availableTopics ?? [];

  const filteredProblems = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    const list = problems.filter((item) => {
      if (selectedTopic !== "all" && item.topicPattern !== selectedTopic) {
        return false;
      }
      if (selectedDifficulty !== "all" && item.difficulty !== selectedDifficulty) {
        return false;
      }
      if (selectedStatus !== "all" && item.trackerStatus !== selectedStatus) {
        return false;
      }
      if (savedOnly && !item.isBookmarked) {
        return false;
      }
      if (query) {
        const matchesTitle = item.title.toLowerCase().includes(query);
        const matchesTopic = (item.topicPattern || "").toLowerCase().includes(query);
        const matchesSerial = `#${item.serialNumber}` === query || String(item.serialNumber) === query;
        if (!matchesTitle && !matchesTopic && !matchesSerial) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      const serialA = a.serialNumber ?? 0;
      const serialB = b.serialNumber ?? 0;
      return sortOrder === "serial_desc" ? serialB - serialA : serialA - serialB;
    });
    return sorted;
  }, [
    problems,
    debouncedSearch,
    selectedTopic,
    selectedDifficulty,
    selectedStatus,
    savedOnly,
    sortOrder,
  ]);

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    selectedTopic !== "all" ||
    selectedDifficulty !== "all" ||
    selectedStatus !== "all" ||
    savedOnly ||
    sortOrder !== "serial_asc";

  function resetFilters() {
    setSearchInput("");
    setSelectedTopic("all");
    setSelectedDifficulty("all");
    setSelectedStatus("all");
    setSavedOnly(false);
    setSortOrder("serial_asc");
  }

  const topicOptions = [
    { value: "all", label: `All Topics (${availableTopics.length})` },
    ...availableTopics.map((topic) => ({ value: topic, label: topic })),
  ];

  const statusFilterOptions = [
    { value: "all", label: "All Statuses" },
    ...DSA_TRACKER_STATUSES.map((s) => ({ value: s.value, label: s.label })),
  ];

  const difficultyOptions = [
    { value: "all", label: "All Difficulties" },
    { value: "easy", label: "Easy" },
    { value: "medium", label: "Medium" },
  ];

  const sortOptions = [
    { value: "serial_asc", label: "Serial No. (1 → 100)" },
    { value: "serial_desc", label: "Serial No. (100 → 1)" },
  ];

  return (
    <div className="pp-dsa-section">
      {/* Collection Summary & Progress Overview */}
      <Card className="pp-dsa-banner" elevated>
        <div className="pp-dsa-banner__header">
          <div>
            <div className="pp-dsa-banner__eyebrow">
              <Badge variant="primary">Curated Sheet · {stats.total} Problems</Badge>
              <Badge variant="neutral">LeetCode &amp; GeeksforGeeks</Badge>
            </div>
            <h2 className="pp-dsa-banner__title">{collection?.meta?.title}</h2>
            <p className="pp-dsa-banner__desc">{collection?.meta?.description}</p>
          </div>
          <div className="pp-dsa-banner__progress-box">
            <div className="pp-dsa-banner__progress-nums">
              <span className="pp-dsa-banner__percent">
                {stats.completionPercentage}%
              </span>
              <span className="pp-dsa-banner__ratio">
                {stats.solved} / {stats.total} Solved
              </span>
            </div>
            <ProgressBar
              value={stats.completionPercentage}
              label="Overall Collection Completion"
              showPercent={false}
            />
          </div>
        </div>

        <div className="pp-dsa-kpi-grid">
          <div className="pp-coding-stat-card">
            <span className="pp-coding-stat-card__value">{stats.total}</span>
            <span className="pp-coding-stat-card__label">Total Problems</span>
          </div>
          <div className="pp-coding-stat-card pp-coding-stat-card--easy">
            <span className="pp-coding-stat-card__value">{stats.solved}</span>
            <span className="pp-coding-stat-card__label">Solved</span>
          </div>
          <div className="pp-coding-stat-card pp-dsa-stat--progress">
            <span className="pp-coding-stat-card__value">{stats.inProgress}</span>
            <span className="pp-coding-stat-card__label">In Progress</span>
          </div>
          <div className="pp-coding-stat-card pp-coding-stat-card--medium">
            <span className="pp-coding-stat-card__value">{stats.review}</span>
            <span className="pp-coding-stat-card__label">Under Review</span>
          </div>
          <div className="pp-coding-stat-card">
            <span className="pp-coding-stat-card__value">{stats.notStarted}</span>
            <span className="pp-coding-stat-card__label">Not Started</span>
          </div>
          <div className="pp-coding-stat-card">
            <span className="pp-coding-stat-card__value">{stats.attempted}</span>
            <span className="pp-coding-stat-card__label">Total Attempted</span>
          </div>
        </div>

        {/* Difficulty-wise Analytics */}
        <div className="pp-dsa-difficulty-grid">
          {["easy", "medium"].map((diffKey) => {
            const diff = difficultyAnalytics[diffKey];
            if (!diff) return null;
            return (
              <div key={diffKey} className="pp-dsa-analytics-box">
                <div className="pp-dsa-analytics-box__top">
                  <Badge variant={DIFFICULTY_BADGE_VARIANTS[diffKey] || "neutral"}>
                    {diff.label}
                  </Badge>
                  <span className="pp-dsa-analytics-box__count">
                    {diff.solved} / {diff.total} solved ({diff.completionPercentage}%)
                  </span>
                </div>
                <ProgressBar
                  value={diff.completionPercentage}
                  label={`${diff.label} completion`}
                  showPercent={false}
                />
              </div>
            );
          })}
        </div>
      </Card>

      {/* Topic / Pattern Analytics */}
      <Card className="pp-dsa-topics-card">
        <div className="pp-dsa-topics-card__header">
          <div>
            <h3 className="pp-coding-section__heading">
              Topic / Pattern Breakdown ({topicAnalytics.length} Patterns)
            </h3>
            <p className="pp-dsa-topics-card__sub">
              Click any pattern below to filter the problem list while preserving original sheet labels.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowTopicBreakdown((prev) => !prev)}
            aria-expanded={showTopicBreakdown}
          >
            {showTopicBreakdown ? (
              <>
                <span>Hide Breakdown</span>
                <ChevronUp size={15} aria-hidden="true" />
              </>
            ) : (
              <>
                <span>Show Breakdown</span>
                <ChevronDown size={15} aria-hidden="true" />
              </>
            )}
          </Button>
        </div>

        {showTopicBreakdown ? (
          <div className="pp-dsa-topic-grid">
            {topicAnalytics.map((topic) => {
              const isSelected = selectedTopic === topic.topicPattern;
              return (
                <button
                  key={topic.topicPattern}
                  type="button"
                  onClick={() =>
                    setSelectedTopic((prev) =>
                      prev === topic.topicPattern ? "all" : topic.topicPattern
                    )
                  }
                  aria-pressed={isSelected}
                  className={`pp-dsa-topic-chip ${
                    isSelected ? "pp-dsa-topic-chip--active" : ""
                  }`.trim()}
                >
                  <div className="pp-dsa-topic-chip__top">
                    <span className="pp-dsa-topic-chip__name">
                      {topic.topicPattern}
                    </span>
                    <span className="pp-dsa-topic-chip__counts">
                      {topic.solved}/{topic.total}
                    </span>
                  </div>
                  <div className="pp-dsa-topic-chip__bar">
                    <div
                      className="pp-dsa-topic-chip__fill"
                      style={{ width: `${topic.completionPercentage}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        ) : null}
      </Card>

      {/* Filter Toolbar & View Switcher */}
      <Card className="pp-coding-controls">
        <div className="pp-dsa-filters-grid">
          <Input
            id="dsa-problem-search"
            label="Search problems"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by problem name, #serial, or pattern..."
          />

          <Select
            id="dsa-topic-filter"
            label="Topic / Pattern"
            options={topicOptions}
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
          />

          <Select
            id="dsa-difficulty-filter"
            label="Difficulty"
            options={difficultyOptions}
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
          />

          <Select
            id="dsa-status-filter"
            label="Status"
            options={statusFilterOptions}
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          />

          <Select
            id="dsa-sort-order"
            label="Sort Order"
            options={sortOptions}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          />
        </div>

        <div className="pp-dsa-toolbar-footer">
          <div className="pp-dsa-toolbar-left">
            <button
              type="button"
              className={`pp-coding-pill ${
                savedOnly ? "pp-coding-pill--active" : ""
              }`.trim()}
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((prev) => !prev)}
            >
              <Bookmark
                size={13}
                aria-hidden="true"
                style={{ verticalAlign: "text-bottom", marginRight: "5px" }}
              />
              Saved Only ({stats.bookmarked})
            </button>

            {hasActiveFilters ? (
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Reset Filters
              </Button>
            ) : null}

            <span className="pp-dsa-result-count">
              Showing {filteredProblems.length} of {problems.length} problems
            </span>
          </div>

          <div
            className="pp-dsa-view-switcher"
            role="group"
            aria-label="Problem listing layout"
          >
            <button
              type="button"
              className={`pp-dsa-view-btn ${
                viewMode === "list" ? "pp-dsa-view-btn--active" : ""
              }`.trim()}
              aria-pressed={viewMode === "list"}
              onClick={() => setViewMode("list")}
            >
              <List size={15} aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              className={`pp-dsa-view-btn ${
                viewMode === "card" ? "pp-dsa-view-btn--active" : ""
              }`.trim()}
              aria-pressed={viewMode === "card"}
              onClick={() => setViewMode("card")}
            >
              <LayoutGrid size={15} aria-hidden="true" />
              <span>Cards</span>
            </button>
          </div>
        </div>
      </Card>

      {/* Problem Listing */}
      {filteredProblems.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Search size={24} />}
            title="No DSA problems match your filters"
            description="Try clearing or adjusting your search query, topic pattern, difficulty, status, or Saved Only filter."
            action={
              <Button variant="outline" onClick={resetFilters}>
                Reset Filters
              </Button>
            }
          />
        </Card>
      ) : viewMode === "list" ? (
        <Card className="pp-dsa-table-card">
          <div
            className="pp-dsa-table-wrap"
            tabIndex={0}
            role="region"
            aria-label="100 DSA Problems table"
          >
            <table className="pp-dsa-table">
              <thead>
                <tr>
                  <th scope="col">S.No.</th>
                  <th scope="col">Problem Name</th>
                  <th scope="col">Topic / Pattern</th>
                  <th scope="col">Difficulty</th>
                  <th scope="col">Practice Status</th>
                  <th scope="col">Attempt Date</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProblems.map((item) => (
                  <tr key={item.id}>
                    <td className="pp-dsa-table__serial" data-label="S.No.">
                      #{item.serialNumber}
                    </td>
                    <td className="pp-dsa-table__title" data-label="Problem Name">
                      <Link
                        to={`/app/practice/coding/${item.slug}`}
                        className="pp-coding-problem-row__title"
                      >
                        {item.title}
                      </Link>
                      {item.personalNotes ? (
                        <span className="pp-dsa-note-dot">Has notes</span>
                      ) : null}
                    </td>
                    <td data-label="Topic / Pattern">
                      <Badge variant="neutral">{item.topicPattern}</Badge>
                    </td>
                    <td data-label="Difficulty">
                      <Badge
                        variant={DIFFICULTY_BADGE_VARIANTS[item.difficulty] || "neutral"}
                      >
                        {item.difficultyLabel}
                      </Badge>
                    </td>
                    <td data-label="Practice Status">
                      <select
                        aria-label={`Practice status for ${item.title}`}
                        className={`pp-dsa-status-select pp-dsa-status-select--${item.trackerStatus}`}
                        value={item.trackerStatus}
                        disabled={isSavingTracker}
                        onChange={(e) =>
                          onStatusChange?.(item, e.target.value)
                        }
                      >
                        {DSA_TRACKER_STATUSES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="pp-dsa-table__date" data-label="Attempt Date">
                      {item.attemptDate ? formatDate(item.attemptDate) : "—"}
                    </td>
                    <td data-label="Actions">
                      <div className="pp-dsa-row-actions">
                        <button
                          type="button"
                          className={`pp-dsa-icon-btn ${
                            item.isBookmarked ? "pp-dsa-icon-btn--saved" : ""
                          }`.trim()}
                          aria-label={
                            item.isBookmarked
                              ? `Remove bookmark for ${item.title}`
                              : `Bookmark ${item.title}`
                          }
                          aria-pressed={item.isBookmarked}
                          onClick={() => onToggleBookmark?.(item)}
                        >
                          <Bookmark
                            size={15}
                            fill={item.isBookmarked ? "currentColor" : "none"}
                            aria-hidden="true"
                          />
                        </button>

                        {isValidHttpUrl(item.externalUrl) ? (
                          <a
                            href={item.externalUrl.trim()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="pp-dsa-icon-btn"
                            aria-label={`Open ${item.title} on ${item.externalPlatform}`}
                            title={`Open on ${item.externalPlatform}`}
                            onClick={() => onMarkOpened?.(item)}
                          >
                            <ExternalLink size={15} aria-hidden="true" />
                          </a>
                        ) : null}

                        <Link
                          to={`/app/practice/coding/${item.slug}`}
                          className="pp-dsa-open-link"
                        >
                          <span>Practice</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="pp-dsa-cards-grid">
          {filteredProblems.map((item) => (
            <article key={item.id} className="pp-dsa-card">
              <div className="pp-dsa-card__top">
                <span className="pp-dsa-card__serial">#{item.serialNumber}</span>
                <div className="pp-dsa-card__top-actions">
                  <Badge
                    variant={DIFFICULTY_BADGE_VARIANTS[item.difficulty] || "neutral"}
                  >
                    {item.difficultyLabel}
                  </Badge>
                  <button
                    type="button"
                    className={`pp-dsa-icon-btn ${
                      item.isBookmarked ? "pp-dsa-icon-btn--saved" : ""
                    }`.trim()}
                    aria-label={
                      item.isBookmarked
                        ? `Remove bookmark for ${item.title}`
                        : `Bookmark ${item.title}`
                    }
                    aria-pressed={item.isBookmarked}
                    onClick={() => onToggleBookmark?.(item)}
                  >
                    <Bookmark
                      size={15}
                      fill={item.isBookmarked ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              <Link
                to={`/app/practice/coding/${item.slug}`}
                className="pp-dsa-card__title"
              >
                {item.title}
              </Link>

              <div className="pp-dsa-card__meta">
                <Badge variant="neutral">{item.topicPattern}</Badge>
                <Badge variant={TRACKER_STATUS_VARIANTS[item.trackerStatus] || "neutral"}>
                  {item.trackerStatusLabel}
                </Badge>
              </div>

              <div className="pp-dsa-card__controls">
                <select
                  aria-label={`Practice status for ${item.title}`}
                  className={`pp-dsa-status-select pp-dsa-status-select--${item.trackerStatus}`}
                  value={item.trackerStatus}
                  disabled={isSavingTracker}
                  onChange={(e) => onStatusChange?.(item, e.target.value)}
                >
                  {DSA_TRACKER_STATUSES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <span className="pp-dsa-card__date">
                  {item.attemptDate ? `Attempted ${formatDate(item.attemptDate)}` : "Not attempted"}
                </span>
              </div>

              <div className="pp-dsa-card__footer">
                {isValidHttpUrl(item.externalUrl) ? (
                  <a
                    href={item.externalUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pp-dsa-ext-link"
                    onClick={() => onMarkOpened?.(item)}
                  >
                    <span>{item.externalPlatform}</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                ) : null}
                <Link
                  to={`/app/practice/coding/${item.slug}`}
                  className="pp-dsa-open-link"
                >
                  <span>Open</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default Dsa100CollectionView;
