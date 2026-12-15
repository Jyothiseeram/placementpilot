import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { SAMPLE_ROADMAPS } from "../../data/sampleRoadmaps.js";
import "./LandingSections.css";

function RoadmapPreviewSection() {
  return (
    <section
      className="landing-section landing-section--alt"
      aria-labelledby="roadmap-preview-heading"
    >
      <div className="landing-section-inner">
        <div className="landing-section-header landing-section-header--center">
          <span className="landing-eyebrow">Structured Roadmaps</span>
          <h2 id="roadmap-preview-heading">
            Pick a Role Track and Track Every Milestone
          </h2>
          <p>
            Preview our sample placement roadmaps below. Enrol once you sign up
            to track item-by-item completion.
          </p>
        </div>

        <div className="landing-grid-2">
          {SAMPLE_ROADMAPS.map((roadmap) => (
            <article key={roadmap.slug} className="landing-card">
              <div className="landing-roadmap-meta">
                <span className="landing-pill landing-pill--accent">
                  {roadmap.targetRole}
                </span>
                <span className="landing-pill">{roadmap.difficulty}</span>
                <span className="landing-pill">{roadmap.durationWeeks} weeks</span>
              </div>
              <h3>{roadmap.title}</h3>
              <p>{roadmap.summary}</p>
              <Link
                to={`/roadmaps/${roadmap.slug}`}
                className="landing-roadmap-link"
              >
                Preview {roadmap.sections.length} sections{" "}
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>

        <div className="landing-section-actions">
          <Link to="/roadmaps" className="landing-link-btn">
            View All Roadmaps <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default RoadmapPreviewSection;
