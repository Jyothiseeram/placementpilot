import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import { useRevealOnScroll } from "../../hooks/useRevealOnScroll.js";
import { HOME_FEATURES } from "./landingData.js";
import "./LandingSections.css";

function FeaturesGrid({ onSelectModule }) {
  const { ref, revealed } = useRevealOnScroll();

  function handleExploreClick(event, moduleTab) {
    if (!onSelectModule) return;
    event.preventDefault();
    onSelectModule(moduleTab);
  }

  return (
    <section
      id="features"
      ref={ref}
      className={`landing-section landing-section--alt pp-reveal ${
        revealed ? "is-visible" : ""
      }`}
      aria-labelledby="home-features-heading"
    >
      <div className="landing-section-inner">
        <div className="landing-section-header landing-section-header--center">
          <span className="landing-eyebrow">Core Features</span>
          <h2 id="home-features-heading">
            Six Connected Modules Built for End-to-End Preparation
          </h2>
          <p>
            Every part of your placement workflow lives in one place—designed to
            keep applications, roadmaps, and practice in sync.
          </p>
        </div>

        <div className="landing-grid-3">
          {HOME_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article key={feature.id} className="landing-card landing-card--feature">
                <div className="landing-icon-box">
                  <Icon size={20} aria-hidden="true" />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <a
                  href="#preparation-modules"
                  onClick={(event) =>
                    handleExploreClick(event, feature.moduleTab)
                  }
                  className="landing-roadmap-link"
                >
                  <span>{feature.ctaLabel}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              </article>
            );
          })}
        </div>

        <div className="landing-section-actions">
          <Link to={ROUTES.FEATURES} className="landing-link-btn">
            <span>Explore Full Platform Overview</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link to={ROUTES.ROADMAPS} className="landing-link-btn">
            <span>Preview Sample Roadmaps</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default FeaturesGrid;
