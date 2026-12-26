import { useRevealOnScroll } from "../../hooks/useRevealOnScroll.js";
import { WHY_DIFFERENTIATORS } from "./landingData.js";
import "./LandingSections.css";

function WhyPlacementPilotSection() {
  const { ref, revealed } = useRevealOnScroll();

  return (
    <section
      id="why-placementpilot"
      ref={ref}
      className={`landing-section pp-reveal ${revealed ? "is-visible" : ""}`}
      aria-labelledby="why-heading"
    >
      <div className="landing-section-inner">
        <div className="landing-section-header landing-section-header--center">
          <span className="landing-eyebrow">Why PlacementPilot</span>
          <h2 id="why-heading">
            Designed Around How Campus Hiring Actually Works
          </h2>
          <p>
            Instead of treating coding, aptitude, technical subjects, and job
            applications as separate silos, PlacementPilot links every milestone
            into one synchronized system.
          </p>
        </div>

        <div className="landing-grid-3">
          {WHY_DIFFERENTIATORS.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="landing-card landing-card--why">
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

export default WhyPlacementPilotSection;
