import { HOW_IT_WORKS_STEPS } from "./landingData.js";
import "./LandingSections.css";

function HowItWorksSection() {
  return (
    <section className="landing-section" aria-labelledby="how-it-works-heading">
      <div className="landing-section-inner">
        <div className="landing-section-header landing-section-header--center">
          <span className="landing-eyebrow">Simple Workflow</span>
          <h2 id="how-it-works-heading">How PlacementPilot Works</h2>
          <p>
            Follow a repeatable weekly rhythm designed around college schedules
            and campus hiring timelines.
          </p>
        </div>

        <div className="landing-grid-4">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.step} className="landing-card">
                <span className="landing-step-num">STEP {item.step}</span>
                <div className="landing-icon-box">
                  <Icon size={20} aria-hidden="true" />
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default HowItWorksSection;
