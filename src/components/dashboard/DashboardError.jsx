import Card from "../ui/Card.jsx";
import ErrorState from "../ui/ErrorState.jsx";

/**
 * Dashboard error boundary/fallback state with retry handler.
 */
function DashboardError({ message, onRetry }) {
  return (
    <Card className="pp-dash-card">
      <ErrorState
        title="Unable to load your dashboard"
        message={
          message ||
          "We could not retrieve your latest learning records. Please try again."
        }
        onRetry={onRetry}
        retryLabel="Retry Loading Dashboard"
      />
    </Card>
  );
}

export default DashboardError;
