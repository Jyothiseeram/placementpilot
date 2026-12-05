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
  description = "This module is scaffolded in the router and will be implemented in an upcoming phase.",
  backTo = "/",
  backLabel = "Back to Home",
}) {
  return (
    <section className="pp-coming-soon">
      <Card elevated padding="lg" className="pp-coming-soon__card">
        <div className="pp-coming-soon__icon" aria-hidden="true">
          <Compass size={26} />
        </div>
        <Badge variant="primary">Planned Module</Badge>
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
