import { PROBLEM_ITEMS } from "./landingData.js";
import "./LandingSections.css";

function ProblemSection() {
  return (
    <section className="landing-section" aria-labelledby="problem-heading">
      <div className="landing-section-inner">
        <div className="landing-section-header landing-section-header--center">
          <span className="landing-eyebrow">Why PlacementPilot</span>
          <h2 id="problem-heading">
            Stop Guessing What to Study Next for Placements
          </h2>
          <p>
            Most students prepare across disconnected spreadsheets, video playlists,
            and random coding sites—never sure which gaps still block an offer.
          </p>
        </div>

        <div className="landing-grid-3">
          {PROBLEM_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="landing-card">
                <div className="landing-icon-box landing-icon-box--danger">
                  <Icon size={22} aria-hidden="true" />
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

export default ProblemSection;
