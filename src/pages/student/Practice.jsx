import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { PRACTICE_CATEGORIES } from "../../components/landing/landingData.js";
import "../../components/landing/LandingSections.css";
import "../../styles/publicPages.css";

function Practice() {
  usePageTitle(
    "Practice",
    "Practise DSA coding problems, aptitude MCQs, timed mock tests, technical interviews, HR questions, and company-tagged rounds."
  );

  return (
    <div>
      <section className="public-page-hero">
        <div className="public-page-hero-inner">
          <span className="landing-eyebrow">Focused Practice Banks</span>
          <h1>Practice Every Hiring Round in One Place</h1>
          <p className="public-page-lead">
            Build speed, accuracy, and interview confidence across coding,
            aptitude, CS core subjects, HR frameworks, and company-specific tracks.
          </p>
        </div>
      </section>

      <div className="public-page-body">
        <div className="landing-grid-3">
          {PRACTICE_CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <article key={category.title} className="landing-card">
                <div className="landing-roadmap-meta">
                  <span className="landing-pill landing-pill--accent">
                    {category.badge}
                  </span>
                </div>
                <div className="landing-icon-box">
                  <Icon size={22} aria-hidden="true" />
                </div>
                <h2>{category.title}</h2>
                <p>{category.description}</p>
                <ul className="public-bullet-list">
                  {category.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
                <Link to="/signup" className="landing-roadmap-link">
                  Start Practising <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Practice;
