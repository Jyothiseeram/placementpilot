import { Link } from "react-router-dom";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { FEATURE_MODULES_GROUPED } from "../../components/landing/landingData.js";
import "../../components/landing/LandingSections.css";
import "../../styles/publicPages.css";

function Features() {
  usePageTitle(
    "Features",
    "Explore all 14 PlacementPilot modules: roadmaps, coding, aptitude, technical & HR interviews, companies, resume builder, mock interviews, and analytics."
  );

  return (
    <div>
      <section className="public-page-hero">
        <div className="public-page-hero-inner">
          <span className="landing-eyebrow">14 Integrated Modules</span>
          <h1>Features</h1>
          <p className="public-page-lead">
            Every stage of campus placement preparation organized into one
            connected workspace—from your first study plan to mock interviews
            and readiness scoring.
          </p>
        </div>
      </section>

      <div className="public-page-body">
        {FEATURE_MODULES_GROUPED.map((group) => (
          <section key={group.group} aria-label={group.group}>
            <div className="public-group-head">
              <h2>{group.group}</h2>
              <p>{group.subtitle}</p>
            </div>

            <div className="landing-grid-2">
              {group.modules.map((mod) => {
                const Icon = mod.icon;
                return (
                  <article key={mod.title} className="landing-card">
                    <div className="landing-icon-box">
                      <Icon size={22} aria-hidden="true" />
                    </div>
                    <h3>{mod.title}</h3>
                    <p>{mod.description}</p>
                  </article>
                );
              })}
            </div>
          </section>
        ))}

        <div className="cta-banner">
          <div>
            <h2>Start Using Every Module in One Account</h2>
            <p>
              Sign up free to unlock your student dashboard, guided roadmaps, and
              daily practice tracking.
            </p>
          </div>
          <div className="cta-banner-actions">
            <Link to="/signup" className="cta-btn-white">
              Get Started Free
            </Link>
            <Link to="/roadmaps" className="cta-btn-outline">
              Preview Roadmaps
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Features;
