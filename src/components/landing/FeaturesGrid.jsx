import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { HOME_FEATURES } from "./landingData.js";
import "./LandingSections.css";

function FeaturesGrid() {
  return (
    <section
      id="features"
      className="landing-section landing-section--alt"
      aria-labelledby="home-features-heading"
    >
      <div className="landing-section-inner">
        <div className="landing-section-header landing-section-header--center">
          <span className="landing-eyebrow">All-In-One Workspace</span>
          <h2 id="home-features-heading">
            Everything Required From First Line of Code to Final HR Round
          </h2>
          <p>
            One unified platform covering structured roadmaps, practice banks,
            company guides, resumes, mock interviews, and honest readiness analytics.
          </p>
        </div>

        <div className="landing-grid-3">
          {HOME_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article key={feature.title} className="landing-card">
                <div className="landing-icon-box">
                  <Icon size={22} aria-hidden="true" />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            );
          })}
        </div>

        <div className="landing-section-actions">
          <Link to="/features" className="landing-link-btn">
            Explore All 14 Modules <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default FeaturesGrid;
