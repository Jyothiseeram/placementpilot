import { Link } from "react-router-dom";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { FEATURE_MODULES_GROUPED } from "../../components/landing/landingData.js";
import "../../components/landing/LandingSections.css";
import "../../styles/publicPages.css";

function Features() {
  usePageTitle(
    "Features",
    "Explore PlacementPilot's public beta modules: company applications, skill gap roadmaps, coding tracker, aptitude practice, and technical preparation."
  );

  return (
    <div>
      <section className="public-page-hero">
        <div className="public-page-hero-inner">
          <span className="landing-eyebrow">Public Beta Workspace</span>
          <h1>Features</h1>
          <p className="public-page-lead">
            Every core stage of campus placement preparation organized into one
            connected workspace—from company applications and skill-gap roadmaps
            to daily aptitude, technical, and DSA practice.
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
