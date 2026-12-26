import { CheckCircle2, Layers } from "lucide-react";
import { useRevealOnScroll } from "../../hooks/useRevealOnScroll.js";
import { PROBLEM_ITEMS } from "./landingData.js";
import "./LandingSections.css";

function ProblemSection() {
  const { ref, revealed } = useRevealOnScroll();

  return (
    <section
      ref={ref}
      className={`landing-section pp-reveal ${revealed ? "is-visible" : ""}`}
      aria-labelledby="problem-heading"
    >
      <div className="landing-section-inner">
        <div className="landing-section-header landing-section-header--center">
          <span className="landing-eyebrow">The Problem</span>
          <h2 id="problem-heading">
            Placement Preparation Shouldn&apos;t Be Scattered.
          </h2>
          <p>
            Most candidates work hard across disconnected tools without a unified
            system connecting target companies, skill gaps, and daily practice.
          </p>
        </div>

        <div className="landing-grid-4">
          {PROBLEM_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="landing-card landing-card--problem">
                <div className="landing-icon-box landing-icon-box--danger">
                  <Icon size={20} aria-hidden="true" />
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            );
          })}
        </div>

        <div className="solution-bridge" aria-label="PlacementPilot unified solution">
          <div className="solution-bridge-icon" aria-hidden="true">
            <Layers size={22} />
          </div>
          <div className="solution-bridge-copy">
            <span className="solution-bridge-kicker">One Integrated Solution</span>
            <h3>
              PlacementPilot connects your target applications directly to the
              skills and practice modules you need.
            </h3>
            <p>
              Add a company application, inspect verified skill gaps against your
              learning history, follow an auto-generated roadmap, and watch
              progress sync automatically across every module.
            </p>
          </div>
          <ul className="solution-bridge-tags" aria-label="Unified workflow stages">
            <li>
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>Applications + JD Analysis</span>
            </li>
            <li>
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>Skill-Gap Mapping</span>
            </li>
            <li>
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>Synced Practice Modules</span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

export default ProblemSection;
