import { Link } from "react-router-dom";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import ProblemSection from "../../components/landing/ProblemSection.jsx";
import FeaturesGrid from "../../components/landing/FeaturesGrid.jsx";
import HowItWorksSection from "../../components/landing/HowItWorksSection.jsx";
import RoadmapPreviewSection from "../../components/landing/RoadmapPreviewSection.jsx";
import ReadinessPreviewSection from "../../components/landing/ReadinessPreviewSection.jsx";
import CtaSection from "../../components/landing/CtaSection.jsx";
import "./Home.css";

function Home() {
  usePageTitle(
    "Placement Preparation Platform",
    "Prepare smarter for campus placements with structured roadmaps, DSA & aptitude practice, interview prep, and readiness analytics."
  );

  return (
    <>
      <section className="hero">
        <div className="hero-container">
          {/* LEFT CONTENT */}
          <div className="hero-content">
            <div className="hero-badge">
              <span className="badge-dot"></span>
              Your Journey to Career Success Starts Here
            </div>

            <h1>
              Prepare Smarter.
              <br />
              <span>Get Placed Faster.</span>
            </h1>

            <p className="hero-description">
              Your all-in-one placement preparation platform. Master coding,
              aptitude, technical concepts and interview skills with structured
              learning roadmaps and focused practice.
            </p>

            <div className="hero-actions">
              <Link to="/register" className="btn btn-primary">
                Get Started →
              </Link>

              <a href="#features" className="btn btn-secondary">
                Explore Features
              </a>
            </div>

            <div className="hero-trust">
              <span>✓ Structured Learning</span>
              <span>✓ Practice & Improve</span>
              <span>✓ Placement Ready</span>
            </div>
          </div>

          {/* RIGHT DASHBOARD PREVIEW */}
          <div className="hero-visual">
            <div className="dashboard-card">
              {/* DASHBOARD HEADER */}
              <div className="dashboard-top">
                <div>
                  <p>STUDENT DASHBOARD</p>
                  <h3>Welcome Back!</h3>
                </div>

                <div className="dashboard-avatar">S</div>
              </div>

              {/* WELCOME SECTION */}
              <div className="dashboard-welcome">
                <h3>Your Placement Journey</h3>
                <p>Keep learning. Keep improving.</p>
              </div>

              {/* PROGRESS */}
              <div className="progress-card">
                <div className="progress-heading">
                  <h3>Overall Progress</h3>
                  <span>68%</span>
                </div>

                <div className="progress-track">
                  <div className="progress-fill"></div>
                </div>

                <p>You're making great progress!</p>
              </div>

              {/* STATS */}
              <div className="dashboard-stats">
                <div className="stat-card">
                  <div className="stat-icon">⌘</div>
                  <p>Coding Practice</p>
                  <h3>24 Problems</h3>
                </div>

                <div className="stat-card">
                  <div className="stat-icon">✓</div>
                  <p>Skills Improved</p>
                  <h3>12 Skills</h3>
                </div>
              </div>

              {/* TODAY'S TASK */}
              <div className="dashboard-task">
                <div className="task-icon">✓</div>

                <div>
                  <h4>Today's Goal</h4>
                  <p>Complete your daily practice</p>
                </div>

                <span className="task-arrow">→</span>
              </div>
            </div>

            {/* FLOATING CARD */}
            <div className="floating-card floating-bottom">
              <div className="floating-icon">↗</div>

              <div>
                <strong>Keep Growing!</strong>
                <p>Improve every day</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ProblemSection />
      <FeaturesGrid />
      <HowItWorksSection />
      <RoadmapPreviewSection />
      <ReadinessPreviewSection />
      <CtaSection />
    </>
  );
}

export default Home;
