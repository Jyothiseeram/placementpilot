import { AlertTriangle } from "lucide-react";
import Button from "./Button.jsx";
import "./ErrorState.css";

/**
 * Reusable error state banner/card with optional retry action.
 */
function ErrorState({
  title = "Something went wrong",
  message = "We couldn't load this view right now.",
  onRetry,
  retryLabel = "Try again",
  isRetrying = false,
  className = "",
}) {
  return (
    <div
      className={`pp-error-state ${className}`.trim()}
      role="alert"
    >
      <div className="pp-error-state__icon" aria-hidden="true">
        <AlertTriangle size={24} />
      </div>
      <h3 className="pp-error-state__title">{title}</h3>
      <p className="pp-error-state__message">{message}</p>
      {onRetry ? (
        <div className="pp-error-state__action">
          <Button
            variant="outline"
            onClick={onRetry}
            loading={isRetrying}
            disabled={isRetrying}
          >
            {retryLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export default ErrorState;
