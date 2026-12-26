import { Link } from "react-router-dom";
import {
  ArrowRight,
  Brain,
  Building2,
  CheckCircle2,
  Code2,
  Cpu,
  Map,
  Sparkles,
} from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import { HERO_TRUST_ITEMS } from "./landingData.js";

const HERO_COMPANIES = [
  { name: "Razorpay", role: "SDE Intern", status: "Interviewing", coverage: 78 },
  { name: "Atlassian", role: "Software Engineer", status: "Assessment", coverage: 64 },
  { name: "Flipkart", role: "SDE-1", status: "Preparing", coverage: 52 },
];

const HERO_ROADMAP_ITEMS = [
  { topic: "DBMS Transactions & Indexing", module: "Technical", status: "Completed" },
  { topic: "Quantitative Time & Work", module: "Aptitude", status: "In Progress" },
  { topic: "Dynamic Programming Patterns", module: "Coding", status: "Pending" },
];

function HeroSection({ onExplorePlatform }) {
  return (
    <section className="pp-hero" aria-labelledby="hero-heading">
      <div className="pp-hero-container">
        <div className="pp-hero-content">
          <div className="pp-hero-eyebrow">
            <span className="pp-hero-eyebrow-dot" aria-hidden="true" />
            <span>YOUR PERSONAL PLACEMENT PREPARATION PLATFORM</span>
          </div>

          <h1 id="hero-heading" className="pp-hero-title">
            Prepare Smarter. Practice Better.{" "}
            <span>Get Placement Ready.</span>
          </h1>

          <p className="pp-hero-subtitle">
            One platform to manage company applications, identify skill gaps,
            follow personalized preparation roadmaps, and track your placement
            readiness.
          </p>

          <div className="pp-hero-actions">
            <Link to={ROUTES.REGISTER} className="pp-hero-btn-primary">
              <span>Get Started Free</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <a
              href="#preparation-modules"
              onClick={onExplorePlatform}
              className="pp-hero-btn-secondary"
            >
              <span>Explore Platform</span>
            </a>
          </div>

          <ul className="pp-hero-trust" aria-label="Platform highlights">
            {HERO_TRUST_ITEMS.map((item) => (
              <li key={item}>
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pp-hero-visual" aria-label="PlacementPilot student dashboard preview">
          <div className="pp-preview-shell">
            <div className="pp-preview-topbar">
              <div className="pp-preview-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <div className="pp-preview-route">PlacementPilot · Student Workspace</div>
              <span className="pp-preview-live-pill">Preview</span>
            </div>

            <div className="pp-preview-body">
              {/* Top readiness + active applications banner */}
              <div className="pp-preview-readiness-card">
                <div className="pp-preview-readiness-head">
                  <div>
                    <span className="pp-preview-kicker">
                      <Sparkles size={12} aria-hidden="true" />
                      Placement Readiness
                    </span>
                    <div className="pp-preview-score-row">
                      <strong className="pp-preview-score">74%</strong>
                      <span className="pp-preview-score-meta">
                        Across 3 active company roadmaps
                      </span>
                    </div>
                  </div>
                  <span className="pp-preview-status-badge">On Track</span>
                </div>
                <div className="pp-preview-bar-track" aria-hidden="true">
                  <div className="pp-preview-bar-fill" style={{ width: "74%" }} />
                </div>
              </div>

              {/* Module KPI row */}
              <div className="pp-preview-kpi-grid">
                <div className="pp-preview-kpi">
                  <div className="pp-preview-kpi-top">
                    <span>Technical Prep</span>
                    <Cpu size={14} aria-hidden="true" />
                  </div>
                  <strong>24 / 35</strong>
                  <span className="pp-preview-kpi-sub">68% topics done</span>
                </div>

                <div className="pp-preview-kpi">
                  <div className="pp-preview-kpi-top">
                    <span>Aptitude</span>
                    <Brain size={14} aria-hidden="true" />
                  </div>
                  <strong>82% Acc.</strong>
                  <span className="pp-preview-kpi-sub">14 / 22 topics</span>
                </div>

                <div className="pp-preview-kpi">
                  <div className="pp-preview-kpi-top">
                    <span>DSA Coding</span>
                    <Code2 size={14} aria-hidden="true" />
                  </div>
                  <strong>38 / 100</strong>
                  <span className="pp-preview-kpi-sub">18E · 15M · 5H</span>
                </div>
              </div>

              {/* Active company applications + Personalized roadmap split */}
              <div className="pp-preview-split">
                <div className="pp-preview-panel">
                  <div className="pp-preview-panel-head">
                    <span>
                      <Building2 size={13} aria-hidden="true" />
                      Active Applications
                    </span>
                    <span className="pp-preview-count">3</span>
                  </div>
                  <ul className="pp-preview-list">
                    {HERO_COMPANIES.map((company) => (
                      <li key={company.name} className="pp-preview-company-row">
                        <div className="pp-preview-company-info">
                          <strong>{company.name}</strong>
                          <span>{company.role}</span>
                        </div>
                        <div className="pp-preview-company-right">
                          <span className="pp-preview-pill">{company.status}</span>
                          <span className="pp-preview-pct">{company.coverage}%</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pp-preview-panel">
                  <div className="pp-preview-panel-head">
                    <span>
                      <Map size={13} aria-hidden="true" />
                      Roadmap Progress
                    </span>
                    <span className="pp-preview-count">Synced</span>
                  </div>
                  <ul className="pp-preview-list">
                    {HERO_ROADMAP_ITEMS.map((item) => (
                      <li key={item.topic} className="pp-preview-roadmap-row">
                        <div className="pp-preview-roadmap-copy">
                          <strong>{item.topic}</strong>
                          <span>{item.module} Module</span>
                        </div>
                        <span
                          className={`pp-preview-state pp-preview-state--${item.status
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                        >
                          {item.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
