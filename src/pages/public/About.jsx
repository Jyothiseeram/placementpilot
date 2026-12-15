import { Link } from "react-router-dom";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { ABOUT_PILLARS } from "../../components/landing/landingData.js";
import "../../components/landing/LandingSections.css";
import "../../styles/publicPages.css";

function About() {
  usePageTitle(
    "About PlacementPilot",
    "Learn about PlacementPilot's mission to help engineering students structure campus placement preparation and track honest readiness."
  );

  return (
    <div>
      <section className="public-page-hero">
        <div className="public-page-hero-inner">
          <span className="landing-eyebrow">Our Mission</span>
          <h1>About PlacementPilot</h1>
          <p className="public-page-lead">
            PlacementPilot was created to replace scattered notes, disconnected
            practice websites, and guesswork with one structured companion for
            engineering campus placements.
          </p>
        </div>
      </section>

      <div className="public-page-body">
        <section aria-labelledby="pillars-heading">
          <div className="public-group-head">
            <h2 id="pillars-heading">How We Design the Platform</h2>
            <p>
              Built around clarity, practical repetition, and honest
              self-assessment.
            </p>
          </div>

          <div className="landing-grid-3">
            {ABOUT_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article key={pillar.title} className="landing-card">
                  <div className="landing-icon-box">
                    <Icon size={22} aria-hidden="true" />
                  </div>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="public-contact-box" aria-labelledby="contact-heading">
          <div>
            <h2 id="contact-heading">Campus & Student Inquiries</h2>
            <p>
              Questions about onboarding your batch, contributing curated
              placement guides, or sharing feedback? Reach out at{" "}
              <strong>support@placementpilot.example</strong>.
            </p>
          </div>
          <Link to="/signup" className="landing-link-btn landing-link-btn--primary">
            Join as a Student
          </Link>
        </section>
      </div>
    </div>
  );
}

export default About;
