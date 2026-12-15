import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { SAMPLE_ROADMAPS } from "../../data/sampleRoadmaps.js";
import "../../components/landing/LandingSections.css";
import "../../styles/publicPages.css";

const DIFFICULTIES = ["all", "beginner", "intermediate", "advanced"];

function Roadmaps() {
  const [difficulty, setDifficulty] = useState("all");

  usePageTitle(
    "Learning Roadmaps",
    "Browse structured placement preparation roadmaps for SDE, full-stack web, campus foundation, and data analytics tracks."
  );

  const visibleRoadmaps =
    difficulty === "all"
      ? SAMPLE_ROADMAPS
      : SAMPLE_ROADMAPS.filter((item) => item.difficulty === difficulty);

  return (
    <div>
      <section className="public-page-hero">
        <div className="public-page-hero-inner">
          <span className="landing-eyebrow">Structured Learning Paths</span>
          <h1>Learning Roadmaps</h1>
          <p className="public-page-lead">
            Follow clear, week-by-week preparation tracks built for campus
            hiring roles. Preview the syllabus below and enrol once signed in.
          </p>
        </div>
      </section>

      <div className="public-page-body">
        <div className="public-filter-bar" role="group" aria-label="Filter by difficulty">
          {DIFFICULTIES.map((level) => (
            <button
              key={level}
              type="button"
              className={`public-filter-btn ${difficulty === level ? "is-active" : ""}`}
              onClick={() => setDifficulty(level)}
              aria-pressed={difficulty === level}
            >
              {level === "all" ? "All Tracks" : level}
            </button>
          ))}
        </div>

        <div className="landing-grid-2">
          {visibleRoadmaps.map((roadmap) => (
            <article key={roadmap.slug} className="landing-card">
              <div className="landing-roadmap-meta">
                <span className="landing-pill landing-pill--accent">
                  {roadmap.targetRole}
                </span>
                <span className="landing-pill">{roadmap.difficulty}</span>
                <span className="landing-pill">{roadmap.durationWeeks} weeks</span>
              </div>

              <h2>{roadmap.title}</h2>
              <p>{roadmap.summary}</p>

              <ul className="public-bullet-list">
                {roadmap.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>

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
      </div>
    </div>
  );
}

export default Roadmaps;
