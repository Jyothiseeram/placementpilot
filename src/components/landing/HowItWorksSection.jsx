import { useRevealOnScroll } from "../../hooks/useRevealOnScroll.js";
import { HOW_IT_WORKS_STEPS } from "./landingData.js";
import "./LandingSections.css";

function HowItWorksSection() {
  const { ref, revealed } = useRevealOnScroll();

  return (
    <section
      id="how-it-works"
      ref={ref}
      className={`landing-section pp-reveal ${revealed ? "is-visible" : ""}`}
      aria-labelledby="how-it-works-heading"
    >
      <div className="landing-section-inner">
        <div className="landing-section-header landing-section-header--center">
          <span className="landing-eyebrow">How It Works</span>
          <h2 id="how-it-works-heading">
            A Clear Four-Step System From Application to Offer Readiness
          </h2>
          <p>
            Turn any target company requirement into an actionable, measurable
            study plan in minutes.
          </p>
        </div>

        <ol className="timeline-steps">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.step} className="timeline-step">
                <div className="timeline-step-marker">
                  <span className="timeline-step-num">{item.step}</span>
                </div>
                <div className="timeline-step-card">
                  <div className="timeline-step-icon">
                    <Icon size={18} aria-hidden="true" />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export default HowItWorksSection;
