import { DIFFICULTY_LABELS, DIFFICULTY_LEVELS } from "../../shared/constants/difficulty.js";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import Input from "../ui/Input.jsx";
import Select from "../ui/Select.jsx";
import "./AptitudeComponents.css";

/**
 * Search and multi-criteria filter controls for aptitude question discovery.
 */
function AptitudeFilters({
  searchInput,
  onSearchChange,
  onClearSearch,
  selectedCategory,
  onCategoryChange,
  availableCategories = [],
  selectedDifficulty,
  onDifficultyChange,
  selectedStatus,
  onStatusChange,
  bookmarkedOnly,
  onToggleBookmarkedOnly,
  hasActiveFilters,
  onResetFilters,
}) {
  const categoryOptions = [
    { value: "all", label: "All Categories" },
    ...availableCategories.map((cat) => ({ value: cat, label: cat })),
  ];

  return (
    <Card className="pp-apt-filters">
      <div className="pp-apt-filters__top">
        <div className="pp-apt-search-wrap">
          <Input
            id="aptitude-search"
            label="Search questions"
            type="search"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by question title or keyword..."
          />
        </div>

        <div className="pp-apt-cat-wrap">
          <Select
            id="aptitude-category-filter"
            label="Category"
            options={categoryOptions}
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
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
        className="pp-apt-pill-row"
        role="group"
        aria-label="Filter by difficulty"
      >
        <button
          type="button"
          className={`pp-apt-pill ${
            selectedDifficulty === "all" ? "pp-apt-pill--active" : ""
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
            className={`pp-apt-pill ${
              selectedDifficulty === level ? "pp-apt-pill--active" : ""
            }`.trim()}
            aria-pressed={selectedDifficulty === level}
            onClick={() => onDifficultyChange(level)}
          >
            {DIFFICULTY_LABELS[level]}
          </button>
        ))}
      </div>

      <div
        className="pp-apt-pill-row"
        role="group"
        aria-label="Filter by attempt status and bookmarks"
      >
        {[
          { id: "all", label: "All Questions" },
          { id: "unattempted", label: "Unattempted" },
          { id: "attempted", label: "Attempted" },
          { id: "correct", label: "Correct" },
          { id: "incorrect", label: "Incorrect" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`pp-apt-pill ${
              selectedStatus === tab.id ? "pp-apt-pill--active" : ""
            }`.trim()}
            aria-pressed={selectedStatus === tab.id}
            onClick={() => onStatusChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}

        <button
          type="button"
          className={`pp-apt-pill ${
            bookmarkedOnly ? "pp-apt-pill--active" : ""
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

export default AptitudeFilters;
