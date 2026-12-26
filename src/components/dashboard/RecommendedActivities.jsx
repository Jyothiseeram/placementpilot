import { Link } from "react-router-dom";
import { ArrowUpRight, Compass } from "lucide-react";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";

/**
 * Personalized next-step recommendations linking only to existing PlacementPilot modules.
 */
function RecommendedActivities({ recommendations = [] }) {
  return (
    <Card className="pp-dash-card">
      <div className="pp-dash-card__header">
        <div>
          <h2 className="pp-dash-card__title">Recommended Next Activities</h2>
          <p className="pp-dash-card__subtitle">
            Tailored next steps based on your progress and available modules
          </p>
        </div>
      </div>

      {recommendations.length === 0 ? (
        <EmptyState
          icon={<Compass size={24} />}
          title="No recommendations available yet"
          description="Explore roadmaps or practice tracks from the sidebar to get started."
        />
      ) : (
        <div className="pp-dash-rec-grid">
          {recommendations.map((rec) => (
            <Link key={rec.id} to={rec.to} className="pp-dash-rec-card">
              <div className="pp-dash-rec-card__top">
                <Badge variant="primary">{rec.badge}</Badge>
                <ArrowUpRight
                  size={16}
                  aria-hidden="true"
                  className="pp-dash-rec-card__arrow"
                />
              </div>
              <h3 className="pp-dash-rec-card__title">{rec.title}</h3>
              <p className="pp-dash-rec-card__desc">{rec.description}</p>
            </Link>
          ))}
        </div>
      )}
    </Card>
  );
}

export default RecommendedActivities;
