import { History } from "lucide-react";
import { formatDate } from "../../shared/utils/format.js";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import "./InterviewComponents.css";

/**
 * Displays saved personal response drafts and review history for the current interview question.
 */
function InterviewAttemptHistory({ history = [] }) {
  return (
    <Card>
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <h2 style={{ fontSize: "var(--text-base)", fontWeight: 700 }}>
          <History
            size={15}
            aria-hidden="true"
            style={{ verticalAlign: "text-bottom", marginRight: "6px" }}
          />
          Saved Response History ({history.length})
        </h2>

        {history.length === 0 ? (
          <EmptyState
            icon={<History size={22} />}
            title="No saved responses yet"
            description="Write your personal notes above and click Save Draft or Mark as Reviewed to track your preparation."
          />
        ) : (
          <ul className="pp-int-history-list">
            {history.map((item) => (
              <li key={item.id} className="pp-int-history-item">
                <div className="pp-int-history-item__top">
                  <span
                    style={{
                      fontSize: "var(--text-xs)",
                      color: "var(--color-muted)",
                    }}
                  >
                    Updated {formatDate(item.updatedAt)}
                    {item.timeSpentSeconds > 0
                      ? ` · ${item.timeSpentSeconds}s`
                      : ""}
                  </span>
                  <Badge
                    variant={item.status === "reviewed" ? "success" : "info"}
                  >
                    {item.status === "reviewed" ? "Reviewed" : "Draft / Attempted"}
                  </Badge>
                </div>
                {item.previewText ? (
                  <p className="pp-int-history-item__preview">
                    {item.previewText}
                  </p>
                ) : (
                  <p
                    style={{
                      fontSize: "var(--text-xs)",
                      color: "var(--color-muted)",
                    }}
                  >
                    Marked as reviewed without written notes.
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

export default InterviewAttemptHistory;
