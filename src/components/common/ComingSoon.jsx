import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import Card from "../ui/Card.jsx";
import Badge from "../ui/Badge.jsx";
import "./ComingSoon.css";

/**
 * Placeholder view for routes scheduled in later phases.
 */
function ComingSoon({
  title = "Coming Soon",
  description = "This feature is currently in development and will be available in a future update.",
  backTo = "/",
  backLabel = "Back to Home",
}) {
  return (
    <section className="pp-coming-soon">
      <Card elevated padding="lg" className="pp-coming-soon__card">
        <div className="pp-coming-soon__icon" aria-hidden="true">
          <Compass size={26} />
        </div>
        <Badge variant="primary">Coming Soon</Badge>
        <h1 className="pp-coming-soon__title">{title}</h1>
        <p className="pp-coming-soon__desc">{description}</p>
        <Link to={backTo} className="pp-btn pp-btn--primary pp-btn--md">
          {backLabel}
        </Link>
      </Card>
    </section>
  );
}

export default ComingSoon;
