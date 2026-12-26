import { History } from "lucide-react";
import { formatDate } from "../../shared/utils/format.js";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import "./AptitudeComponents.css";

/**
 * Displays verified historical attempts for the current aptitude question.
 */
function AptitudeAttemptHistory({ attempts = [] }) {
  return (
    <Card>
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <h2 style={{ fontSize: "var(--text-base)", fontWeight: 700 }}>
          <History
            size={15}
            aria-hidden="true"
            style={{ verticalAlign: "text-bottom", marginRight: "6px" }}
          />
          Attempt History ({attempts.length})
        </h2>

        {attempts.length === 0 ? (
          <EmptyState
            icon={<History size={22} />}
            title="No attempts recorded yet"
            description="Select an option above and submit your answer to log your first evaluated attempt."
          />
        ) : (
          <ul className="pp-apt-history-list">
            {attempts.map((item) => (
              <li key={item.id} className="pp-apt-history-item">
                <div>
                  <div style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>
                    Selected: {item.selectedOptionText}
                  </div>
                  <div
                    style={{
                      fontSize: "var(--text-xs)",
                      color: "var(--color-muted)",
                    }}
                  >
                    {formatDate(item.timestamp)} · {item.timeSpentSeconds}s
                    {item.score !== null ? ` · Score: ${item.score}%` : ""}
                  </div>
                </div>
                <Badge variant={item.isCorrect ? "success" : "warning"}>
                  {item.isCorrect ? "Correct" : "Incorrect"}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

export default AptitudeAttemptHistory;
