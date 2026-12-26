import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import { useRevealOnScroll } from "../../hooks/useRevealOnScroll.js";
import "./LandingSections.css";

function CtaSection() {
  const { ref, revealed } = useRevealOnScroll();

  return (
    <section
      ref={ref}
      className={`landing-section landing-section--alt pp-reveal ${
        revealed ? "is-visible" : ""
      }`}
      aria-labelledby="cta-heading"
    >
      <div className="landing-section-inner">
        <div className="cta-banner">
          <div className="cta-banner-copy">
            <h2 id="cta-heading">Your Placement Journey Starts Here.</h2>
            <p>
              Turn your placement goals into a structured preparation plan. Start
              building the skills companies are looking for.
            </p>
          </div>
          <div className="cta-banner-actions">
            <Link to={ROUTES.REGISTER} className="cta-btn-white">
              <span>Get Started Free</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to={ROUTES.LOGIN} className="cta-btn-link">
              Already have an account? <span>Log In</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CtaSection;
