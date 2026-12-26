import { Link } from "react-router-dom";
import { Activity } from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import { formatDate } from "../../shared/utils/format.js";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";

function getTimelineBadgeVariant(status) {
  if (status === "completed" || status === "solved" || status === "reviewed") {
    return "success";
  }
  if (status === "in_progress" || status === "attempted") {
    return "info";
  }
  return "neutral";
}

/**
 * Chronological feed of the student's latest roadmap, practice, and bookmark activity.
 */
function RecentActivity({ recentActivity = [] }) {
  return (
    <Card className="pp-dash-card">
      <div className="pp-dash-card__header">
        <div>
          <h2 className="pp-dash-card__title">Recent Activity</h2>
          <p className="pp-dash-card__subtitle">
            Your latest milestones, practice submissions, and saved bookmarks
          </p>
        </div>
      </div>

      {recentActivity.length === 0 ? (
        <EmptyState
          icon={<Activity size={24} />}
          title="No recent activity yet"
          description="Once you complete a roadmap topic or submit a practice attempt, your timeline will update here."
          action={
            <Link to={ROUTES.CODING_LIST} className="pp-dash-cta-link">
              Start Practicing
            </Link>
          }
        />
      ) : (
        <ul className="pp-dash-activity-list">
          {recentActivity.map((item) => (
            <li key={item.id} className="pp-dash-activity-item">
              <div className="pp-dash-activity-item__left">
                <div className="pp-dash-activity-item__text">
                  <Link to={item.to} className="pp-dash-activity-item__title">
                    {item.title}
                  </Link>
                  <span className="pp-dash-activity-item__meta">
                    {item.context} · {formatDate(item.timestamp)}
                  </span>
                </div>
              </div>
              <Badge variant={getTimelineBadgeVariant(item.status)}>
                {item.status.replace("_", " ")}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default RecentActivity;
