import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, ListChecks } from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import { DOMAIN_LABELS } from "../../shared/constants/domains.js";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";

const STATUS_BADGE = {
  completed: { label: "Completed", variant: "success" },
  in_progress: { label: "In Progress", variant: "info" },
  not_started: { label: "Pending", variant: "neutral" },
};

/**
 * Displays completed, in-progress, and pending student learning activities with filter tabs.
 */
function ActivityOverview({ activities }) {
  const [filter, setFilter] = useState("all");

  const completed = activities?.completed || [];
  const inProgress = activities?.inProgress || [];
  const pending = activities?.pending || [];
  const counts = activities?.counts || {
    completed: completed.length,
    inProgress: inProgress.length,
    pending: pending.length,
  };

  const totalCount = counts.completed + counts.inProgress + counts.pending;

  let visibleItems;
  if (filter === "completed") {
    visibleItems = completed;
  } else if (filter === "in_progress") {
    visibleItems = inProgress;
  } else if (filter === "pending") {
    visibleItems = pending;
  } else {
    visibleItems = [...inProgress, ...pending, ...completed].slice(0, 8);
  }

  return (
    <Card className="pp-dash-card">
      <div className="pp-dash-card__header">
        <div>
          <h2 className="pp-dash-card__title">Completed &amp; Pending Activities</h2>
          <p className="pp-dash-card__subtitle">
            Status breakdown across roadmap milestones and practice items
          </p>
        </div>
      </div>

      <div className="pp-dash-filter-row" role="group" aria-label="Filter activities by status">
        <button
          type="button"
          className={`pp-dash-filter-btn ${filter === "all" ? "pp-dash-filter-btn--active" : ""}`.trim()}
          aria-pressed={filter === "all"}
          onClick={() => setFilter("all")}
        >
          All ({totalCount})
        </button>
        <button
          type="button"
          className={`pp-dash-filter-btn ${filter === "in_progress" ? "pp-dash-filter-btn--active" : ""}`.trim()}
          aria-pressed={filter === "in_progress"}
          onClick={() => setFilter("in_progress")}
        >
          In Progress ({counts.inProgress})
        </button>
        <button
          type="button"
          className={`pp-dash-filter-btn ${filter === "pending" ? "pp-dash-filter-btn--active" : ""}`.trim()}
          aria-pressed={filter === "pending"}
          onClick={() => setFilter("pending")}
        >
          Pending ({counts.pending})
        </button>
        <button
          type="button"
          className={`pp-dash-filter-btn ${filter === "completed" ? "pp-dash-filter-btn--active" : ""}`.trim()}
          aria-pressed={filter === "completed"}
          onClick={() => setFilter("completed")}
        >
          Completed ({counts.completed})
        </button>
      </div>

      {visibleItems.length === 0 ? (
        <EmptyState
          icon={<ListChecks size={24} />}
          title="No activities in this category"
          description="Open an Aptitude or Technical preparation topic or solve a coding problem to populate your activity tracker."
          action={
            <Link to={ROUTES.COMPANY_APPLICATIONS} className="pp-dash-cta-link">
              Open Company Applications
            </Link>
          }
        />
      ) : (
        <ul className="pp-dash-activity-list">
          {visibleItems.map((item) => {
            const meta = STATUS_BADGE[item.status] || STATUS_BADGE.not_started;
            return (
              <li key={item.id} className="pp-dash-activity-item">
                <div className="pp-dash-activity-item__left">
                  <span className="pp-dash-activity-item__icon" aria-hidden="true">
                    {item.status === "completed" ? (
                      <CheckCircle2 size={16} />
                    ) : (
                      <Clock size={16} />
                    )}
                  </span>
                  <div className="pp-dash-activity-item__text">
                    <Link to={item.to} className="pp-dash-activity-item__title">
                      {item.title}
                    </Link>
                    <span className="pp-dash-activity-item__meta">
                      {item.category} · {DOMAIN_LABELS[item.domain] || item.domain}
                    </span>
                  </div>
                </div>
                <Badge variant={meta.variant}>{meta.label}</Badge>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export default ActivityOverview;
