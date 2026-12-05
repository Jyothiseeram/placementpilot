import { Inbox } from "lucide-react";
import "./EmptyState.css";

/**
 * Reusable empty-state placeholder.
 */
function EmptyState({
  icon,
  title = "Nothing here yet",
  description = "Check back soon or adjust your filters.",
  action = null,
  className = "",
}) {
  return (
    <div className={`pp-empty-state ${className}`.trim()}>
      <div className="pp-empty-state__icon" aria-hidden="true">
        {icon || <Inbox size={26} />}
      </div>
      <h3 className="pp-empty-state__title">{title}</h3>
      {description ? (
        <p className="pp-empty-state__desc">{description}</p>
      ) : null}
      {action ? <div className="pp-empty-state__action">{action}</div> : null}
    </div>
  );
}

export default EmptyState;
