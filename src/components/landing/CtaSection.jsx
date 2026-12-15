import { Link } from "react-router-dom";
import "./LandingSections.css";

function CtaSection() {
  return (
    <section
      className="landing-section landing-section--alt"
      aria-labelledby="cta-heading"
    >
      <div className="landing-section-inner">
        <div className="cta-banner">
          <div>
            <h2 id="cta-heading">Ready to Structure Your Placement Prep?</h2>
            <p>
              Create your free student account, pick a role roadmap, and turn
              daily practice into measurable interview readiness.
            </p>
          </div>
          <div className="cta-banner-actions">
            <Link to="/signup" className="cta-btn-white">
              Create Free Account
            </Link>
            <Link to="/practice" className="cta-btn-outline">
              Explore Practice Areas
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CtaSection;
