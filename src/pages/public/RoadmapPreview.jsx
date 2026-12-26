import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { getSampleRoadmapBySlug } from "../../data/sampleRoadmaps.js";
import "../../components/landing/LandingSections.css";
import "../../styles/publicPages.css";

function RoadmapPreview() {
  const { slug } = useParams();
  const roadmap = getSampleRoadmapBySlug(slug);

  usePageTitle(
    roadmap ? roadmap.title : "Roadmap Not Found",
    roadmap?.summary
  );

  if (!roadmap) {
    return (
      <div className="public-page-body">
        <div className="landing-card">
          <h1>Roadmap Not Found</h1>
          <p>
            The requested roadmap preview could not be found. Browse all
            available sample roadmaps to pick a track.
          </p>
          <div>
            <Link to="/roadmaps" className="landing-link-btn">
              <ArrowLeft size={16} aria-hidden="true" /> Back to Roadmaps
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <section className="public-page-hero">
        <div className="public-page-hero-inner">
          <Link
            to="/roadmaps"
            className="landing-roadmap-link"
            style={{ marginBottom: "14px", paddingTop: 0 }}
          >
            <ArrowLeft size={15} aria-hidden="true" /> All Roadmaps
          </Link>

          <div className="landing-roadmap-meta" style={{ marginBottom: "14px" }}>
            <span className="landing-pill landing-pill--accent">
              {roadmap.targetRole}
            </span>
            <span className="landing-pill">{roadmap.difficulty}</span>
            <span className="landing-pill">{roadmap.durationWeeks} weeks</span>
          </div>

          <h1>{roadmap.title}</h1>
          <p className="public-page-lead">{roadmap.summary}</p>
        </div>
      </section>

      <div className="public-page-body">
        <section aria-labelledby="roadmap-sections-heading">
          <div className="public-group-head">
            <h2 id="roadmap-sections-heading">
              Syllabus Outline ({roadmap.sections.length} Sections)
            </h2>
            <p>
              Sign up to track your preparation across company applications,
              personalized roadmaps, and practice modules.
            </p>
          </div>

          <ol className="roadmap-section-list">
            {roadmap.sections.map((section, index) => (
              <li key={section.title} className="roadmap-section-row">
                <div className="roadmap-section-row-left">
                  <span className="roadmap-section-index">{index + 1}</span>
                  <span className="roadmap-section-title">{section.title}</span>
                </div>
                <span className="roadmap-section-hours">
                  ~{section.estimatedHours} hrs
                </span>
              </li>
            ))}
          </ol>
        </section>

        <div className="cta-banner">
          <div>
            <h2>Start Your Personalized Prep Plan</h2>
            <p>
              Create your PlacementPilot account to generate company roadmaps
              and track aptitude, technical, and DSA progress.
            </p>
          </div>
          <div className="cta-banner-actions">
            <Link to="/signup" className="cta-btn-white">
              Sign Up to Enrol
            </Link>
            <Link to="/login" className="cta-btn-outline">
              Already Registered? Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RoadmapPreview;
