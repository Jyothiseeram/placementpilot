import { DIFFICULTY_LABELS, DIFFICULTY_LEVELS } from "../../shared/constants/difficulty.js";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import Input from "../ui/Input.jsx";
import Select from "../ui/Select.jsx";
import "./InterviewComponents.css";

/**
 * Search and multi-criteria filter bar for Technical and HR interview discovery.
 */
function InterviewFilters({
  searchInput,
  onSearchChange,
  onClearSearch,
  selectedTopic,
  onTopicChange,
  availableTopics = [],
  topicLabel = "Topic",
  selectedDifficulty,
  onDifficultyChange,
  selectedStatus,
  onStatusChange,
  bookmarkedOnly,
  onToggleBookmarkedOnly,
  hasActiveFilters,
  onResetFilters,
}) {
  const topicOptions = [
    { value: "all", label: `All ${topicLabel}s` },
    ...availableTopics.map((topic) => ({ value: topic, label: topic })),
  ];

  return (
    <Card className="pp-int-filters">
      <div className="pp-int-filters__top">
        <div className="pp-int-search-wrap">
          <Input
            id="interview-search"
            label="Search interview questions"
            type="search"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by question title, topic, or concept..."
          />
        </div>

        <div className="pp-int-topic-select-wrap">
          <Select
            id="interview-topic-filter"
            label={topicLabel}
            options={topicOptions}
            value={selectedTopic}
            onChange={(e) => onTopicChange(e.target.value)}
          />
        </div>

        {searchInput ? (
          <Button variant="outline" size="sm" onClick={onClearSearch}>
            Clear Search
          </Button>
        ) : null}

        {hasActiveFilters ? (
          <Button variant="outline" size="sm" onClick={onResetFilters}>
            Reset Filters
          </Button>
        ) : null}
      </div>

      <div
        className="pp-int-pill-row"
        role="group"
        aria-label="Filter by difficulty"
      >
        <button
          type="button"
          className={`pp-int-pill ${
            selectedDifficulty === "all" ? "pp-int-pill--active" : ""
          }`.trim()}
          aria-pressed={selectedDifficulty === "all"}
          onClick={() => onDifficultyChange("all")}
        >
          All Levels
        </button>
        {DIFFICULTY_LEVELS.map((level) => (
          <button
            key={level}
            type="button"
            className={`pp-int-pill ${
              selectedDifficulty === level ? "pp-int-pill--active" : ""
            }`.trim()}
            aria-pressed={selectedDifficulty === level}
            onClick={() => onDifficultyChange(level)}
          >
            {DIFFICULTY_LABELS[level]}
          </button>
        ))}
      </div>

      <div
        className="pp-int-pill-row"
        role="group"
        aria-label="Filter by practice status and bookmarks"
      >
        {[
          { id: "all", label: "All Questions" },
          { id: "not_started", label: "Not Started" },
          { id: "attempted", label: "Attempted" },
          { id: "reviewed", label: "Reviewed" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`pp-int-pill ${
              selectedStatus === tab.id ? "pp-int-pill--active" : ""
            }`.trim()}
            aria-pressed={selectedStatus === tab.id}
            onClick={() => onStatusChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}

        <button
          type="button"
          className={`pp-int-pill ${
            bookmarkedOnly ? "pp-int-pill--active" : ""
          }`.trim()}
          aria-pressed={bookmarkedOnly}
          onClick={onToggleBookmarkedOnly}
        >
          Bookmarked
        </button>
      </div>
    </Card>
  );
}

export default InterviewFilters;
