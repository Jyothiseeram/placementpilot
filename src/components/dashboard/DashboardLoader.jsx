import Card from "../ui/Card.jsx";
import Skeleton from "../ui/Skeleton.jsx";

/**
 * Skeleton loading state matching the StudentDashboard layout to prevent layout shifts.
 */
function DashboardLoader() {
  return (
    <div
      className="pp-dash-page"
      role="status"
      aria-live="polite"
      aria-label="Loading student dashboard"
    >
      <Card className="pp-dash-welcome">
        <div className="pp-dash-welcome__main">
          <div className="pp-dash-welcome__identity">
            <Skeleton width="56px" height="56px" circle />
            <div style={{ display: "grid", gap: "8px", flex: 1, minWidth: 0 }}>
              <Skeleton width="min(140px, 60%)" height="0.85rem" />
              <Skeleton width="min(260px, 100%)" height="1.6rem" />
              <Skeleton width="min(220px, 85%)" height="0.95rem" />
            </div>
          </div>
          <Skeleton width="130px" height="1.8rem" />
        </div>
      </Card>

      <div className="pp-dash-grid">
        {[1, 2, 3, 4].map((slot) => (
          <Card key={slot} className="pp-dash-card">
            <div style={{ display: "grid", gap: "12px" }}>
              <Skeleton width="55%" height="1.2rem" />
              <Skeleton width="80%" height="0.9rem" />
              <Skeleton width="100%" height="3.2rem" />
              <Skeleton width="90%" height="1rem" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default DashboardLoader;
