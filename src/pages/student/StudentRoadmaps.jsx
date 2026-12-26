import { useMemo, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Clock,
  Layers,
  Map as MapIcon,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorState from "../../components/ui/ErrorState.jsx";
import Input from "../../components/ui/Input.jsx";
import ProgressBar from "../../components/ui/ProgressBar.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useStudentRoadmaps } from "../../hooks/useRoadmaps.js";
import { DIFFICULTY_LEVELS, DIFFICULTY_LABELS } from "../../shared/constants/difficulty.js";
import { DOMAINS } from "../../shared/constants/domains.js";
import "./StudentRoadmaps.css";

const DIFFICULTY_VARIANTS = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

function RoadmapsLoader() {
  return (
    <div
      className="pp-roadmaps-page"
      role="status"
      aria-live="polite"
      aria-label="Loading learning roadmaps"
    >
      <Card>
        <div style={{ display: "grid", gap: "10px" }}>
          <Skeleton width="min(180px, 60%)" height="0.9rem" />
          <Skeleton width="min(320px, 90%)" height="1.6rem" />
          <Skeleton width="min(460px, 100%)" height="1rem" />
        </div>
      </Card>
      <div className="pp-roadmaps-grid">
        {[1, 2, 3, 4].map((slot) => (
          <Card key={slot}>
            <div style={{ display: "grid", gap: "12px" }}>
              <Skeleton width="45%" height="1rem" />
              <Skeleton width="80%" height="1.3rem" />
              <Skeleton width="100%" height="2.4rem" />
              <Skeleton width="100%" height="1.2rem" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

/**
 * Authenticated Roadmap Discovery page (/app/roadmaps) backed by published DB roadmaps
 * and student progress/bookmarks.
 */
function StudentRoadmaps() {
  usePageTitle(
    "My Roadmaps",
    "Browse published PlacementPilot learning roadmaps, filter by domain or difficulty, and resume milestones."
  );

  const { roadmaps, isLoading, error, refetch } = useStudentRoadmaps();

  const [searchInput, setSearchInput] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const [selectedScope, setSelectedScope] = useState("all");

  const debouncedSearch = useDebounce(searchInput, 150);

  const filteredRoadmaps = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    return roadmaps.filter((rm) => {
      if (selectedDomain !== "all" && rm.domain !== selectedDomain) {
        return false;
      }
      if (selectedDifficulty !== "all" && rm.difficulty !== selectedDifficulty) {
        return false;
      }
      if (selectedScope === "in_progress" && !rm.hasStarted) {
        return false;
      }
      if (selectedScope === "bookmarked" && rm.savedItemsCount === 0) {
        return false;
      }
      if (query) {
        const matchesTitle = rm.title.toLowerCase().includes(query);
        const matchesDesc = rm.description.toLowerCase().includes(query);
        const matchesRole = (rm.targetRole || "").toLowerCase().includes(query);
        if (!matchesTitle && !matchesDesc && !matchesRole) {
          return false;
        }
      }
      return true;
    });
  }, [
    roadmaps,
    debouncedSearch,
    selectedDomain,
    selectedDifficulty,
    selectedScope,
  ]);

  if (isLoading) {
    return <RoadmapsLoader />;
  }

  if (error) {
    return (
      <div className="pp-roadmaps-page">
        <Card>
          <ErrorState
            title="Unable to load learning roadmaps"
            message={
              error.message ||
              "We could not retrieve published roadmaps right now."
            }
            onRetry={() => refetch()}
            retryLabel="Retry Loading Roadmaps"
          />
        </Card>
      </div>
    );
  }

  const totalCompletedItems = roadmaps.reduce(
    (sum, rm) => sum + rm.completedCount,
    0
  );
  const totalSavedItems = roadmaps.reduce(
    (sum, rm) => sum + rm.savedItemsCount,
    0
  );

  function resetFilters() {
    setSearchInput("");
    setSelectedDomain("all");
    setSelectedDifficulty("all");
    setSelectedScope("all");
  }

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    selectedDomain !== "all" ||
    selectedDifficulty !== "all" ||
    selectedScope !== "all";

  return (
    <div className="pp-roadmaps-page">
      <Card className="pp-roadmaps-hero" elevated>
        <div className="pp-roadmaps-hero__main">
          <div className="pp-roadmaps-hero__copy">
            <div className="pp-roadmaps-hero__eyebrow">
              <MapIcon size={14} aria-hidden="true" />
              <span>Structured Placement Tracks</span>
            </div>
            <h1 className="pp-roadmaps-hero__title">Learning Roadmaps</h1>
            <p className="pp-roadmaps-hero__subtitle">
              Follow published milestone tracks curated for software and campus
              hiring rounds, monitor completion, and save key topics for quick review.
            </p>
          </div>

          <div className="pp-roadmaps-hero__stats">
            <div className="pp-roadmaps-stat-box">
              <span className="pp-roadmaps-stat-box__value">{roadmaps.length}</span>
              <span className="pp-roadmaps-stat-box__label">Published Tracks</span>
            </div>
            <div className="pp-roadmaps-stat-box">
              <span className="pp-roadmaps-stat-box__value">
                {totalCompletedItems}
              </span>
              <span className="pp-roadmaps-stat-box__label">
                Milestones Done
              </span>
            </div>
            <div className="pp-roadmaps-stat-box">
              <span className="pp-roadmaps-stat-box__value">
                {totalSavedItems}
              </span>
              <span className="pp-roadmaps-stat-box__label">Saved Topics</span>
            </div>
          </div>
        </div>
      </Card>

      {roadmaps.length === 0 ? (
        <Card>
          <EmptyState
            icon={<MapIcon size={26} />}
            title="No published roadmaps available yet"
            description="Published learning roadmaps have not been added to the catalog yet. Check back soon or return to your dashboard."
            action={
              <Link to={ROUTES.DASHBOARD} className="pp-roadmap-card__cta">
                Back to Dashboard
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <Card className="pp-roadmaps-controls">
            <div className="pp-roadmaps-controls__top">
              <div className="pp-roadmaps-search">
                <Input
                  id="roadmap-search"
                  label="Search roadmaps"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by roadmap title, role, or topic..."
                />
              </div>

              {hasActiveFilters ? (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Reset Filters
                </Button>
              ) : null}
            </div>

            <div className="pp-roadmaps-filter-groups">
              <div
                className="pp-roadmaps-pill-row"
                role="group"
                aria-label="Filter by domain"
              >
                <button
                  type="button"
                  className={`pp-roadmaps-pill ${
                    selectedDomain === "all" ? "pp-roadmaps-pill--active" : ""
                  }`.trim()}
                  aria-pressed={selectedDomain === "all"}
                  onClick={() => setSelectedDomain("all")}
                >
                  All Domains
                </button>
                {DOMAINS.map((domain) => (
                  <button
                    key={domain.id}
                    type="button"
                    className={`pp-roadmaps-pill ${
                      selectedDomain === domain.id
                        ? "pp-roadmaps-pill--active"
                        : ""
                    }`.trim()}
                    aria-pressed={selectedDomain === domain.id}
                    onClick={() => setSelectedDomain(domain.id)}
                  >
                    {domain.label}
                  </button>
                ))}
              </div>

              <div
                className="pp-roadmaps-pill-row"
                role="group"
                aria-label="Filter by difficulty and status"
              >
                <button
                  type="button"
                  className={`pp-roadmaps-pill ${
                    selectedDifficulty === "all"
                      ? "pp-roadmaps-pill--active"
                      : ""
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
                    className={`pp-roadmaps-pill ${
                      selectedDifficulty === level
                        ? "pp-roadmaps-pill--active"
                        : ""
                    }`.trim()}
                    aria-pressed={selectedDifficulty === level}
                    onClick={() => setSelectedDifficulty(level)}
                  >
                    {DIFFICULTY_LABELS[level]}
                  </button>
                ))}

                <button
                  type="button"
                  className={`pp-roadmaps-pill ${
                    selectedScope === "in_progress"
                      ? "pp-roadmaps-pill--active"
                      : ""
                  }`.trim()}
                  aria-pressed={selectedScope === "in_progress"}
                  onClick={() =>
                    setSelectedScope((prev) =>
                      prev === "in_progress" ? "all" : "in_progress"
                    )
                  }
                >
                  Active / Started
                </button>
                <button
                  type="button"
                  className={`pp-roadmaps-pill ${
                    selectedScope === "bookmarked"
                      ? "pp-roadmaps-pill--active"
                      : ""
                  }`.trim()}
                  aria-pressed={selectedScope === "bookmarked"}
                  onClick={() =>
                    setSelectedScope((prev) =>
                      prev === "bookmarked" ? "all" : "bookmarked"
                    )
                  }
                >
                  Has Saved Topics
                </button>
              </div>
            </div>
          </Card>

          {filteredRoadmaps.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Search size={24} />}
                title="No roadmaps match your filters"
                description="Try clearing your search text or switching domain and difficulty filters."
                action={
                  <Button variant="outline" onClick={resetFilters}>
                    Reset Filters
                  </Button>
                }
              />
            </Card>
          ) : (
            <div className="pp-roadmaps-grid">
              {filteredRoadmaps.map((rm) => (
                <Card key={rm.id} className="pp-roadmap-card">
                  <div className="pp-roadmap-card__top">
                    <div className="pp-roadmap-card__badges">
                      <Badge variant="primary">{rm.domainLabel}</Badge>
                      <Badge
                        variant={DIFFICULTY_VARIANTS[rm.difficulty] || "neutral"}
                      >
                        {rm.difficultyLabel}
                      </Badge>
                      {rm.targetRole ? (
                        <Badge variant="neutral">{rm.targetRole}</Badge>
                      ) : null}
                      {rm.savedItemsCount > 0 ? (
                        <Badge variant="info">
                          <Bookmark size={12} aria-hidden="true" />
                          <span>{rm.savedItemsCount} saved</span>
                        </Badge>
                      ) : null}
                    </div>

                    <h2 className="pp-roadmap-card__title">{rm.title}</h2>
                    <p className="pp-roadmap-card__desc">
                      {rm.description ||
                        "Structured placement preparation track with ordered milestones."}
                    </p>

                    <div className="pp-roadmap-card__meta-row">
                      <span className="pp-roadmap-card__meta-item">
                        <Layers size={14} aria-hidden="true" />
                        <span>
                          {rm.totalItems}{" "}
                          {rm.totalItems === 1 ? "milestone" : "milestones"}
                        </span>
                      </span>
                      {rm.durationWeeks ? (
                        <span className="pp-roadmap-card__meta-item">
                          <Clock size={14} aria-hidden="true" />
                          <span>{rm.durationWeeks} weeks</span>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="pp-roadmap-card__progress">
                    <ProgressBar
                      value={rm.completionPercentage}
                      max={100}
                      label={`${rm.completedCount} of ${rm.totalItems} completed`}
                    />

                    {rm.nextItem ? (
                      <div className="pp-roadmap-card__next">
                        Up next: <strong>{rm.nextItem.title}</strong>
                      </div>
                    ) : rm.isCompleted ? (
                      <div className="pp-roadmap-card__next">
                        <strong>All milestones completed</strong>
                      </div>
                    ) : null}

                    <div className="pp-roadmap-card__footer">
                      <Link
                        to={`/app/roadmaps/${rm.slug}`}
                        className="pp-roadmap-card__cta"
                      >
                        <span>
                          {rm.hasStarted && !rm.isCompleted
                            ? "Continue Learning"
                            : rm.isCompleted
                              ? "Review Roadmap"
                              : "Start Roadmap"}
                        </span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default StudentRoadmaps;
