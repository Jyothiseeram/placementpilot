import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  ListChecks,
  PlayCircle,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorState from "../../components/ui/ErrorState.jsx";
import ProgressBar from "../../components/ui/ProgressBar.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { toast } from "../../components/ui/toast.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useStudentRoadmapDetail } from "../../hooks/useRoadmaps.js";
import { toAppError } from "../../shared/errors.js";
import { formatDate } from "../../shared/utils/format.js";
import { isValidHttpUrl } from "../../shared/utils/validators.js";
import "./StudentRoadmaps.css";

const DIFFICULTY_VARIANTS = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

const STATUS_META = {
  completed: { label: "Completed", variant: "success" },
  in_progress: { label: "In Progress", variant: "info" },
  not_started: { label: "Pending", variant: "neutral" },
};

function RoadmapDetailLoader() {
  return (
    <div
      className="pp-roadmaps-page"
      role="status"
      aria-live="polite"
      aria-label="Loading roadmap details"
    >
      <Card>
        <div style={{ display: "grid", gap: "12px" }}>
          <Skeleton width="min(160px, 50%)" height="1rem" />
          <Skeleton width="min(320px, 90%)" height="1.7rem" />
          <Skeleton width="100%" height="1.2rem" />
          <Skeleton width="100%" height="2.6rem" />
        </div>
      </Card>
      {[1, 2, 3].map((slot) => (
        <Card key={slot}>
          <div style={{ display: "grid", gap: "10px" }}>
            <Skeleton width="60%" height="1.2rem" />
            <Skeleton width="90%" height="0.95rem" />
          </div>
        </Card>
      ))}
    </div>
  );
}

/**
 * Authenticated Roadmap Detail view (/app/roadmaps/:slug) displaying ordered milestones,
 * completion toggles, next recommended incomplete topic, and item bookmarks.
 */
function StudentRoadmapDetail() {
  const { slug } = useParams();
  const {
    detail,
    isLoading,
    error,
    refetch,
    updateItemProgress,
    pendingProgressItemId,
    toggleItemBookmark,
    pendingBookmarkItemId,
  } = useStudentRoadmapDetail(slug);

  const [milestoneFilter, setMilestoneFilter] = useState("all");

  usePageTitle(
    detail?.roadmap ? detail.roadmap.title : "Roadmap Detail",
    detail?.roadmap?.description ||
      "Track individual learning milestones and bookmarks."
  );

  const milestones = useMemo(
    () => detail?.milestones ?? [],
    [detail?.milestones]
  );

  const filteredMilestones = useMemo(() => {
    if (milestoneFilter === "completed") {
      return milestones.filter((m) => m.status === "completed");
    }
    if (milestoneFilter === "in_progress") {
      return milestones.filter((m) => m.status === "in_progress");
    }
    if (milestoneFilter === "pending") {
      return milestones.filter((m) => m.status !== "completed");
    }
    if (milestoneFilter === "bookmarked") {
      return milestones.filter((m) => m.isBookmarked);
    }
    return milestones;
  }, [milestones, milestoneFilter]);

  if (isLoading) {
    return <RoadmapDetailLoader />;
  }

  if (error) {
    return (
      <div className="pp-roadmaps-page">
        <Card>
          <ErrorState
            title="Unable to load roadmap"
            message={
              error.message || "We could not retrieve this roadmap's milestones."
            }
            onRetry={() => refetch()}
            retryLabel="Retry Loading Roadmap"
          />
        </Card>
      </div>
    );
  }

  if (!detail?.roadmap) {
    return (
      <div className="pp-roadmaps-page">
        <Card>
          <EmptyState
            icon={<ListChecks size={26} />}
            title="Roadmap not found"
            description="This learning roadmap either does not exist or is not published yet."
            action={
              <Link to={ROUTES.STUDENT_ROADMAPS} className="pp-roadmap-card__cta">
                Browse My Roadmaps
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const { roadmap, nextRecommendedItem } = detail;

  async function handleStatusChange(item, nextStatus) {
    try {
      await updateItemProgress({
        roadmapId: roadmap.id,
        roadmapItemId: item.id,
        status: nextStatus,
      });
      const label =
        nextStatus === "completed"
          ? "Milestone marked as completed."
          : nextStatus === "in_progress"
            ? "Milestone marked as in progress."
            : "Milestone reset to pending.";
      toast.success(label);
    } catch (err) {
      const appError = toAppError(err, "Unable to update milestone status.");
      toast.error(appError.message);
    }
  }

  async function handleToggleBookmark(item) {
    try {
      const res = await toggleItemBookmark({ roadmapItemId: item.id });
      toast.success(
        res.bookmarked
          ? "Milestone saved to bookmarks."
          : "Removed milestone bookmark."
      );
    } catch (err) {
      const appError = toAppError(err, "Unable to update bookmark.");
      toast.error(appError.message);
    }
  }

  return (
    <div className="pp-roadmaps-page">
      <div className="pp-roadmap-nav-bar">
        <Link to={ROUTES.STUDENT_ROADMAPS} className="pp-roadmap-nav-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to My Roadmaps</span>
        </Link>
        <Link to={ROUTES.DASHBOARD} className="pp-roadmap-nav-link">
          <span>Back to Dashboard</span>
        </Link>
      </div>

      <Card className="pp-roadmaps-hero" elevated>
        <div className="pp-roadmaps-hero__main">
          <div className="pp-roadmaps-hero__copy">
            <div className="pp-roadmap-card__badges">
              <Badge variant="primary">{roadmap.domainLabel}</Badge>
              <Badge
                variant={DIFFICULTY_VARIANTS[roadmap.difficulty] || "neutral"}
              >
                {roadmap.difficultyLabel}
              </Badge>
              {roadmap.durationWeeks ? (
                <Badge variant="neutral">{roadmap.durationWeeks} weeks</Badge>
              ) : null}
              {roadmap.targetRole ? (
                <Badge variant="neutral">{roadmap.targetRole}</Badge>
              ) : null}
            </div>

            <h1 className="pp-roadmaps-hero__title">{roadmap.title}</h1>
            <p className="pp-roadmaps-hero__subtitle">
              {roadmap.description ||
                "Work through each milestone below and track your readiness."}
            </p>
          </div>

          <div className="pp-roadmaps-hero__stats">
            <div className="pp-roadmaps-stat-box">
              <span className="pp-roadmaps-stat-box__value">
                {roadmap.completedCount}/{roadmap.totalItems}
              </span>
              <span className="pp-roadmaps-stat-box__label">Completed</span>
            </div>
            <div className="pp-roadmaps-stat-box">
              <span className="pp-roadmaps-stat-box__value">
                {roadmap.pendingCount}
              </span>
              <span className="pp-roadmaps-stat-box__label">Remaining</span>
            </div>
            <div className="pp-roadmaps-stat-box">
              <span className="pp-roadmaps-stat-box__value">
                {roadmap.savedItemsCount}
              </span>
              <span className="pp-roadmaps-stat-box__label">Saved</span>
            </div>
          </div>
        </div>

        <div style={{ marginTop: "16px" }}>
          <ProgressBar
            value={roadmap.completionPercentage}
            max={100}
            label="Overall Roadmap Completion"
          />
        </div>
      </Card>

      {nextRecommendedItem ? (
        <div className="pp-roadmap-next-banner">
          <div className="pp-roadmap-next-banner__copy">
            <span className="pp-roadmap-next-banner__label">
              Next Recommended Milestone
            </span>
            <div className="pp-roadmap-next-banner__title">
              Step {nextRecommendedItem.stepNumber}: {nextRecommendedItem.title}
            </div>
          </div>
          <Button
            size="sm"
            loading={pendingProgressItemId === nextRecommendedItem.id}
            disabled={pendingProgressItemId === nextRecommendedItem.id}
            onClick={() => handleStatusChange(nextRecommendedItem, "completed")}
          >
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>Mark Complete</span>
          </Button>
        </div>
      ) : milestones.length > 0 ? (
        <div className="pp-roadmap-next-banner">
          <div className="pp-roadmap-next-banner__copy">
            <span className="pp-roadmap-next-banner__label">
              Track Complete
            </span>
            <div className="pp-roadmap-next-banner__title">
              You have completed all {roadmap.totalItems} milestones in this
              roadmap.
            </div>
          </div>
        </div>
      ) : null}

      {milestones.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ListChecks size={24} />}
            title="No milestones added yet"
            description="This roadmap does not have any learning milestones published yet."
          />
        </Card>
      ) : (
        <Card className="pp-roadmap-card">
          <div className="pp-roadmaps-pill-row" role="group" aria-label="Filter milestones">
            {[
              { id: "all", label: `All (${milestones.length})` },
              {
                id: "pending",
                label: `Pending (${roadmap.pendingCount})`,
              },
              {
                id: "in_progress",
                label: `In Progress (${roadmap.inProgressCount})`,
              },
              {
                id: "completed",
                label: `Completed (${roadmap.completedCount})`,
              },
              {
                id: "bookmarked",
                label: `Saved (${roadmap.savedItemsCount})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`pp-roadmaps-pill ${
                  milestoneFilter === tab.id ? "pp-roadmaps-pill--active" : ""
                }`.trim()}
                aria-pressed={milestoneFilter === tab.id}
                onClick={() => setMilestoneFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredMilestones.length === 0 ? (
            <EmptyState
              icon={<ListChecks size={24} />}
              title="No milestones in this filter"
              description="Switch filters to inspect all milestones in this roadmap."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setMilestoneFilter("all")}
                >
                  Show All Milestones
                </Button>
              }
            />
          ) : (
            <ol className="pp-roadmap-milestones">
              {filteredMilestones.map((item) => {
                const statusInfo =
                  STATUS_META[item.status] || STATUS_META.not_started;
                const isProgressBusy = pendingProgressItemId === item.id;
                const isBookmarkBusy = pendingBookmarkItemId === item.id;
                const isCompleted = item.status === "completed";
                const safeResource = isValidHttpUrl(item.resourceUrl)
                  ? item.resourceUrl
                  : null;

                return (
                  <li
                    key={item.id}
                    id={`milestone-${item.id}`}
                    className={`pp-milestone-card ${
                      isCompleted ? "pp-milestone-card--completed" : ""
                    }`.trim()}
                  >
                    <div className="pp-milestone-card__header">
                      <div className="pp-milestone-card__left">
                        <input
                          type="checkbox"
                          className="pp-milestone-card__check"
                          checked={isCompleted}
                          disabled={isProgressBusy}
                          aria-label={`Mark ${item.title} as ${
                            isCompleted ? "pending" : "completed"
                          }`}
                          onChange={() =>
                            handleStatusChange(
                              item,
                              isCompleted ? "not_started" : "completed"
                            )
                          }
                        />
                        <div style={{ minWidth: 0 }}>
                          <span className="pp-milestone-card__step">
                            Step {item.stepNumber}
                          </span>
                          <h2 className="pp-milestone-card__title">
                            {item.title}
                          </h2>
                        </div>
                      </div>

                      <div className="pp-roadmap-card__badges">
                        <Badge variant={statusInfo.variant}>
                          {statusInfo.label}
                        </Badge>
                        <Badge
                          variant={
                            DIFFICULTY_VARIANTS[item.difficulty] || "neutral"
                          }
                        >
                          {item.difficultyLabel}
                        </Badge>
                        {item.estimatedMinutes ? (
                          <Badge variant="neutral">
                            <Clock size={12} aria-hidden="true" />
                            <span>{item.estimatedMinutes} min</span>
                          </Badge>
                        ) : null}
                      </div>
                    </div>

                    {item.description ? (
                      <p className="pp-milestone-card__desc">
                        {item.description}
                      </p>
                    ) : null}

                    <div className="pp-milestone-card__actions">
                      <div className="pp-milestone-card__buttons">
                        <Button
                          size="sm"
                          variant={isCompleted ? "outline" : "primary"}
                          disabled={isProgressBusy}
                          loading={isProgressBusy}
                          onClick={() =>
                            handleStatusChange(
                              item,
                              isCompleted ? "not_started" : "completed"
                            )
                          }
                        >
                          {isCompleted ? "Mark Pending" : "Mark Completed"}
                        </Button>

                        {item.status !== "completed" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isProgressBusy}
                            onClick={() =>
                              handleStatusChange(
                                item,
                                item.status === "in_progress"
                                  ? "not_started"
                                  : "in_progress"
                              )
                            }
                          >
                            <PlayCircle size={14} aria-hidden="true" />
                            <span>
                              {item.status === "in_progress"
                                ? "Pause Progress"
                                : "Mark In Progress"}
                            </span>
                          </Button>
                        ) : null}

                        <button
                          type="button"
                          className={`pp-bookmark-btn ${
                            item.isBookmarked ? "pp-bookmark-btn--active" : ""
                          }`.trim()}
                          aria-pressed={item.isBookmarked}
                          disabled={isBookmarkBusy}
                          onClick={() => handleToggleBookmark(item)}
                        >
                          <Bookmark size={14} aria-hidden="true" />
                          <span>{item.isBookmarked ? "Saved" : "Save"}</span>
                        </button>
                      </div>

                      <div className="pp-roadmap-card__meta-row">
                        {item.completedAt ? (
                          <span>
                            Completed {formatDate(item.completedAt)}
                          </span>
                        ) : null}
                        {safeResource ? (
                          <a
                            href={safeResource}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="pp-milestone-card__resource"
                          >
                            <span>Open Resource</span>
                            <ExternalLink size={13} aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
      )}
    </div>
  );
}

export default StudentRoadmapDetail;
