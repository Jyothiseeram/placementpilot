import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";

/**
 * First-time student welcome prompt shown when no activity records exist yet.
 */
function DashboardEmptyState({ studentName }) {
  return (
    <Card className="pp-dash-card">
      <EmptyState
        icon={<Compass size={26} />}
        title={`Start your placement journey${studentName ? `, ${studentName}` : ""}`}
        description="Add a target company application to derive required skills, or start working through Aptitude Practice, Technical Preparation, and Coding Practice."
        action={
          <div className="pp-dash-empty-actions">
            <Link to={ROUTES.COMPANY_APPLICATIONS} className="pp-dash-cta-link">
              Add Company Application
            </Link>
            <Link to={ROUTES.APTITUDE_HOME} className="pp-dash-cta-secondary">
              Aptitude Practice
            </Link>
            <Link to={ROUTES.INTERVIEW_TECHNICAL} className="pp-dash-cta-secondary">
              Technical Preparation
            </Link>
            <Link to={ROUTES.CODING_LIST} className="pp-dash-cta-secondary">
              Coding Practice
            </Link>
          </div>
        }
      />
    </Card>
  );
}

export default DashboardEmptyState;
