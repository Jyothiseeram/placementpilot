import { Link } from "react-router-dom";
import { READINESS_BREAKDOWN_PREVIEW } from "./landingData.js";
import "./LandingSections.css";

function ReadinessPreviewSection() {
  return (
    <section className="landing-section" aria-labelledby="readiness-heading">
      <div className="landing-section-inner readiness-preview-grid">
        <div className="landing-section-header">
          <span className="landing-eyebrow">Honest Self-Assessment</span>
          <h2 id="readiness-heading">
            Know Exactly How Ready You Are Before Drive Day
          </h2>
          <p>
            Your Readiness Score combines first-attempt accuracy, topic coverage,
            interview confidence, roadmap progress, and resume completeness—never
            vanity counts.
          </p>
          <div style={{ marginTop: "24px" }}>
            <Link to="/signup" className="landing-link-btn landing-link-btn--primary">
              Start Tracking Readiness
            </Link>
          </div>
        </div>

        <div className="readiness-panel">
          <div className="readiness-panel-top">
            <div>
              <p style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>
                SAMPLE READINESS SCORE
              </p>
              <div className="readiness-score-value">76 / 100</div>
            </div>
            <span className="readiness-band-badge">Placement Ready</span>
          </div>

          <div className="readiness-rows">
            {READINESS_BREAKDOWN_PREVIEW.map((item) => (
              <div key={item.label}>
                <div className="readiness-row-head">
                  <span>
                    {item.label} ({item.weight})
                  </span>
                  <span>{item.sampleScore}%</span>
                </div>
                <div className="readiness-bar-track">
                  <div
                    className="readiness-bar-fill"
                    style={{ width: `${item.sampleScore}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="readiness-note">
            Illustrative preview. Live readiness scores unlock after at least 10
            distinct practice attempts.
          </p>
        </div>
      </div>
    </section>
  );
}

export default ReadinessPreviewSection;
