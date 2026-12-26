import { useId, useRef } from "react";
import {
  ArrowRight,
  Bookmark,
  Brain,
  Building2,
  CalendarClock,
  CheckCircle2,
  Code2,
  Cpu,
  LayoutDashboard,
  Map,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import { useRevealOnScroll } from "../../hooks/useRevealOnScroll.js";
import { SHOWCASE_MODULES } from "./landingData.js";
import "./LandingSections.css";

function PreviewDashboard() {
  return (
    <div className="showcase-ui">
      <div className="showcase-welcome">
        <div>
          <span className="showcase-tag">Personalized Workspace</span>
          <h4>Welcome back, Aarav Sharma</h4>
          <p>B.Tech CSE · Class of 2027 · Target: Software Engineer</p>
        </div>
        <div className="showcase-welcome-badge">In Progress · 74% Ready</div>
      </div>

      <div className="showcase-kpi-strip">
        <div className="showcase-kpi-box">
          <span>Applications</span>
          <strong>4</strong>
          <small>3 active drives</small>
        </div>
        <div className="showcase-kpi-box">
          <span>Coding Solved</span>
          <strong>38 / 100</strong>
          <small>DSA Collection</small>
        </div>
        <div className="showcase-kpi-box">
          <span>Aptitude Accuracy</span>
          <strong>82%</strong>
          <small>14 / 22 topics</small>
        </div>
        <div className="showcase-kpi-box showcase-kpi-box--accent">
          <span>Overall Readiness</span>
          <strong>74%</strong>
          <small>Avg. coverage</small>
        </div>
      </div>

      <div className="showcase-two-col">
        <div className="showcase-subcard">
          <div className="showcase-subcard-head">
            <strong>Company Preparation Overview</strong>
            <span>3 active</span>
          </div>
          <div className="showcase-item-stack">
            <div className="showcase-company-mini">
              <div className="showcase-company-mini-top">
                <span>Razorpay — SDE Intern</span>
                <span className="showcase-badge showcase-badge--info">Interviewing</span>
              </div>
              <div className="showcase-progress">
                <div className="showcase-progress-fill" style={{ width: "78%" }} />
              </div>
              <div className="showcase-company-mini-meta">
                <span>11/14 skills covered</span>
                <span>3 skill gaps</span>
              </div>
            </div>

            <div className="showcase-company-mini">
              <div className="showcase-company-mini-top">
                <span>Atlassian — Software Engineer</span>
                <span className="showcase-badge showcase-badge--warning">Assessment</span>
              </div>
              <div className="showcase-progress">
                <div className="showcase-progress-fill" style={{ width: "64%" }} />
              </div>
              <div className="showcase-company-mini-meta">
                <span>9/14 skills covered</span>
                <span>5 skill gaps</span>
              </div>
            </div>
          </div>
        </div>

        <div className="showcase-subcard">
          <div className="showcase-subcard-head">
            <strong>Recent Preparation Topics</strong>
            <span>Synced</span>
          </div>
          <ul className="showcase-checklist">
            <li>
              <CheckCircle2 size={15} className="showcase-check-done" aria-hidden="true" />
              <div>
                <strong>ACID Properties &amp; Normalization</strong>
                <span>Technical · DBMS &amp; SQL</span>
              </div>
              <span className="showcase-badge showcase-badge--success">Completed</span>
            </li>
            <li>
              <CheckCircle2 size={15} className="showcase-check-done" aria-hidden="true" />
              <div>
                <strong>Time, Speed &amp; Distance</strong>
                <span>Aptitude · Quantitative</span>
              </div>
              <span className="showcase-badge showcase-badge--success">Completed</span>
            </li>
            <li>
              <span className="showcase-dot-active" aria-hidden="true" />
              <div>
                <strong>Deadlocks &amp; CPU Scheduling</strong>
                <span>Technical · Operating Systems</span>
              </div>
              <span className="showcase-badge showcase-badge--info">In Progress</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function PreviewCompanies() {
  return (
    <div className="showcase-ui">
      <div className="showcase-toolbar">
        <div className="showcase-search-pill">
          <Search size={14} aria-hidden="true" />
          <span>Search company, role, or location...</span>
        </div>
        <div className="showcase-toolbar-actions">
          <span className="showcase-btn-ghost">
            <RefreshCw size={13} aria-hidden="true" />
            Sync Progress
          </span>
          <span className="showcase-btn-solid">+ Add Application</span>
        </div>
      </div>

      <div className="showcase-two-col">
        <div className="showcase-subcard">
          <div className="showcase-company-header">
            <div className="showcase-avatar">RZ</div>
            <div>
              <strong>Razorpay — SDE Intern</strong>
              <span>Bengaluru · Internship · 4 Selection Rounds</span>
            </div>
            <span className="showcase-badge showcase-badge--success">JD Analyzed</span>
          </div>

          <div className="showcase-badge-row">
            <span className="showcase-badge showcase-badge--info">App: Interviewing</span>
            <span className="showcase-badge showcase-badge--primary">Prep: On Track</span>
          </div>

          <div className="showcase-progress-meta">
            <span>Preparation Coverage</span>
            <strong>78%</strong>
          </div>
          <div className="showcase-progress">
            <div className="showcase-progress-fill" style={{ width: "78%" }} />
          </div>

          <div className="showcase-skill-pills">
            <span className="showcase-skill-ok">Node.js · Covered</span>
            <span className="showcase-skill-ok">SQL &amp; Indexing · Covered</span>
            <span className="showcase-skill-gap">System Design · Gap</span>
          </div>

          <div className="showcase-round-chip">
            <CalendarClock size={14} aria-hidden="true" />
            <span>Next Round: Technical Round 2 · 11/14 skills matched</span>
          </div>
        </div>

        <div className="showcase-subcard">
          <div className="showcase-company-header">
            <div className="showcase-avatar">AT</div>
            <div>
              <strong>Atlassian — Software Engineer</strong>
              <span>Bengaluru / Remote · Full-time · 5 Selection Rounds</span>
            </div>
            <span className="showcase-badge showcase-badge--success">JD Analyzed</span>
          </div>

          <div className="showcase-badge-row">
            <span className="showcase-badge showcase-badge--warning">App: Assessment</span>
            <span className="showcase-badge showcase-badge--neutral">Prep: In Progress</span>
          </div>

          <div className="showcase-progress-meta">
            <span>Preparation Coverage</span>
            <strong>64%</strong>
          </div>
          <div className="showcase-progress">
            <div className="showcase-progress-fill" style={{ width: "64%" }} />
          </div>

          <div className="showcase-skill-pills">
            <span className="showcase-skill-ok">Data Structures · Covered</span>
            <span className="showcase-skill-partial">Concurrency · Partial</span>
            <span className="showcase-skill-gap">API Rate Limiting · Gap</span>
          </div>

          <div className="showcase-round-chip">
            <CalendarClock size={14} aria-hidden="true" />
            <span>Next Round: Online Coding Test · 9/14 skills matched</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewRoadmap() {
  return (
    <div className="showcase-ui">
      <div className="showcase-roadmap-banner">
        <div>
          <span className="showcase-tag">Razorpay · SDE Intern</span>
          <h4>Personalized Preparation Roadmap</h4>
          <p>Grouped by skill category · Automatically linked to Technical &amp; Aptitude modules</p>
        </div>
        <div className="showcase-roadmap-pct">
          <strong>14 / 18</strong>
          <span>Topics Completed</span>
        </div>
      </div>

      <div className="showcase-roadmap-groups">
        <div className="showcase-subcard">
          <div className="showcase-subcard-head">
            <strong>DBMS &amp; SQL</strong>
            <span className="showcase-badge showcase-badge--success">3 / 3 Completed</span>
          </div>
          <div className="showcase-topic-rows">
            <div className="showcase-topic-row">
              <span>Normalization &amp; Schema Design</span>
              <span className="showcase-badge showcase-badge--success">Synced from Technical</span>
            </div>
            <div className="showcase-topic-row">
              <span>Transactions, ACID &amp; Isolation Levels</span>
              <span className="showcase-badge showcase-badge--success">Completed</span>
            </div>
          </div>
        </div>

        <div className="showcase-subcard">
          <div className="showcase-subcard-head">
            <strong>Data Structures &amp; Algorithms</strong>
            <span className="showcase-badge showcase-badge--info">4 / 5 Completed</span>
          </div>
          <div className="showcase-topic-rows">
            <div className="showcase-topic-row">
              <span>Sliding Window &amp; Hashing Patterns</span>
              <span className="showcase-badge showcase-badge--success">Completed</span>
            </div>
            <div className="showcase-topic-row">
              <span>Graphs &amp; Shortest Path Algorithms</span>
              <span className="showcase-badge showcase-badge--info">In Progress</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewAptitude() {
  return (
    <div className="showcase-ui">
      <div className="showcase-kpi-strip">
        <div className="showcase-kpi-box">
          <span>Total Topics</span>
          <strong>22</strong>
          <small>3 core modules</small>
        </div>
        <div className="showcase-kpi-box">
          <span>Completed</span>
          <strong>14</strong>
          <small>64% track done</small>
        </div>
        <div className="showcase-kpi-box">
          <span>Questions Solved</span>
          <strong>112</strong>
          <small>MCQ practice</small>
        </div>
        <div className="showcase-kpi-box showcase-kpi-box--accent">
          <span>Accuracy</span>
          <strong>82%</strong>
          <small>Verified attempts</small>
        </div>
      </div>

      <div className="showcase-subcard">
        <div className="showcase-subcard-head">
          <strong>Module 1 · Quantitative Aptitude</strong>
          <span>8 / 10 Topics</span>
        </div>
        <ul className="showcase-checklist">
          <li>
            <CheckCircle2 size={15} className="showcase-check-done" aria-hidden="true" />
            <div>
              <strong>Number System &amp; Divisibility</strong>
              <span>Easy · 15/15 questions attempted · ~30 min</span>
            </div>
            <span className="showcase-badge showcase-badge--success">Completed</span>
          </li>
          <li>
            <CheckCircle2 size={15} className="showcase-check-done" aria-hidden="true" />
            <div>
              <strong>Percentages, Profit &amp; Loss</strong>
              <span>Medium · 18/18 questions attempted · ~35 min</span>
            </div>
            <span className="showcase-badge showcase-badge--success">Completed</span>
          </li>
          <li>
            <span className="showcase-dot-active" aria-hidden="true" />
            <div>
              <strong>Permutations, Combinations &amp; Probability</strong>
              <span>Hard · 9/16 questions attempted · ~45 min</span>
            </div>
            <span className="showcase-badge showcase-badge--info">In Progress</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

function PreviewTechnical() {
  return (
    <div className="showcase-ui">
      <div className="showcase-kpi-strip">
        <div className="showcase-kpi-box">
          <span>Core Subjects</span>
          <strong>6</strong>
          <small>OOP, DBMS, OS, CN...</small>
        </div>
        <div className="showcase-kpi-box">
          <span>Topics Completed</span>
          <strong>24 / 35</strong>
          <small>68% curriculum</small>
        </div>
        <div className="showcase-kpi-box">
          <span>Questions Reviewed</span>
          <strong>64</strong>
          <small>Concept checks</small>
        </div>
        <div className="showcase-kpi-box showcase-kpi-box--accent">
          <span>Confidence Avg</span>
          <strong>4.1 / 5</strong>
          <small>Self-rated mastery</small>
        </div>
      </div>

      <div className="showcase-subcard">
        <div className="showcase-subcard-head">
          <strong>Core CS Preparation Modules</strong>
          <span>Linked to Company Roadmaps</span>
        </div>
        <ul className="showcase-checklist">
          <li>
            <CheckCircle2 size={15} className="showcase-check-done" aria-hidden="true" />
            <div>
              <strong>Object-Oriented Programming · SOLID &amp; Polymorphism</strong>
              <span>6/6 concepts · Model answers reviewed</span>
            </div>
            <span className="showcase-badge showcase-badge--success">Completed</span>
          </li>
          <li>
            <CheckCircle2 size={15} className="showcase-check-done" aria-hidden="true" />
            <div>
              <strong>Operating Systems · Deadlocks &amp; Virtual Memory</strong>
              <span>5/6 concepts · Notes saved</span>
            </div>
            <span className="showcase-badge showcase-badge--info">In Progress</span>
          </li>
          <li>
            <span className="showcase-dot-active" aria-hidden="true" />
            <div>
              <strong>Computer Networks · HTTP/2, TLS &amp; DNS Resolution</strong>
              <span>4/6 concepts · Active study</span>
            </div>
            <span className="showcase-badge showcase-badge--info">In Progress</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

function PreviewCoding() {
  return (
    <div className="showcase-ui">
      <div className="showcase-kpi-strip">
        <div className="showcase-kpi-box">
          <span>100 DSA Tracker</span>
          <strong>38 / 100</strong>
          <small>38% solved</small>
        </div>
        <div className="showcase-kpi-box">
          <span>Easy</span>
          <strong>18 / 35</strong>
          <small>Foundations</small>
        </div>
        <div className="showcase-kpi-box">
          <span>Medium</span>
          <strong>15 / 45</strong>
          <small>Interview core</small>
        </div>
        <div className="showcase-kpi-box">
          <span>Hard</span>
          <strong>5 / 20</strong>
          <small>Stretch set</small>
        </div>
      </div>

      <div className="showcase-subcard">
        <div className="showcase-subcard-head">
          <strong>100 DSA Problems – Placement Preparation</strong>
          <span>Filter: All Patterns</span>
        </div>
        <div className="showcase-coding-table">
          <div className="showcase-coding-row">
            <span className="showcase-serial">#01</span>
            <div className="showcase-coding-title">
              <strong>Two Sum</strong>
              <span>Arrays &amp; Hashing</span>
            </div>
            <span className="showcase-badge showcase-badge--success">Easy</span>
            <span className="showcase-badge showcase-badge--success">Solved</span>
          </div>
          <div className="showcase-coding-row">
            <span className="showcase-serial">#14</span>
            <div className="showcase-coding-title">
              <strong>Merge Intervals</strong>
              <span>Intervals &amp; Sorting</span>
            </div>
            <span className="showcase-badge showcase-badge--warning">Medium</span>
            <span className="showcase-badge showcase-badge--success">Solved</span>
          </div>
          <div className="showcase-coding-row">
            <span className="showcase-serial">#29</span>
            <div className="showcase-coding-title">
              <strong>Course Schedule</strong>
              <span>Graphs · Topological Sort</span>
            </div>
            <span className="showcase-badge showcase-badge--warning">Medium</span>
            <span className="showcase-badge showcase-badge--info">In Progress</span>
          </div>
          <div className="showcase-coding-row">
            <span className="showcase-serial">#42</span>
            <div className="showcase-coding-title">
              <strong>Edit Distance</strong>
              <span>Dynamic Programming</span>
            </div>
            <span className="showcase-badge showcase-badge--danger">Hard</span>
            <span className="showcase-badge showcase-badge--warning">
              <Bookmark size={11} aria-hidden="true" /> Review
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

const PREVIEW_COMPONENTS = {
  dashboard: PreviewDashboard,
  companies: PreviewCompanies,
  roadmap: PreviewRoadmap,
  aptitude: PreviewAptitude,
  technical: PreviewTechnical,
  coding: PreviewCoding,
};

const SIDEBAR_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "companies", label: "Company Applications", icon: Building2 },
  { id: "roadmap", label: "Personalized Roadmap", icon: Map },
  { id: "aptitude", label: "Aptitude Practice", icon: Brain },
  { id: "technical", label: "Technical Prep", icon: Cpu },
  { id: "coding", label: "Coding Practice", icon: Code2 },
];

function ProductShowcaseSection({ activeTab, onTabChange }) {
  const { ref, revealed } = useRevealOnScroll();
  const baseId = useId();
  const tabRefs = useRef([]);

  const currentTab =
    SHOWCASE_MODULES.find((item) => item.id === activeTab) || SHOWCASE_MODULES[0];
  const PreviewContent = PREVIEW_COMPONENTS[currentTab.id] || PreviewDashboard;

  function selectTab(nextId, focusElement = false) {
    onTabChange(nextId);
    if (focusElement) {
      const idx = SHOWCASE_MODULES.findIndex((item) => item.id === nextId);
      const targetBtn = tabRefs.current[idx];
      if (targetBtn) {
        targetBtn.focus();
        targetBtn.scrollIntoView({
          block: "nearest",
          inline: "nearest",
          behavior: "smooth",
        });
      }
    }
  }

  function handleTabKeyDown(event, index) {
    let nextIndex = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % SHOWCASE_MODULES.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex =
        (index - 1 + SHOWCASE_MODULES.length) % SHOWCASE_MODULES.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = SHOWCASE_MODULES.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      selectTab(SHOWCASE_MODULES[nextIndex].id, true);
    }
  }

  return (
    <section
      id="preparation-modules"
      ref={ref}
      className={`landing-section landing-section--alt pp-reveal ${
        revealed ? "is-visible" : ""
      }`}
      aria-labelledby="showcase-heading"
    >
      <div className="landing-section-inner">
        <div className="landing-section-header landing-section-header--center">
          <span className="landing-eyebrow">Product Showcase</span>
          <h2 id="showcase-heading">
            Inside the PlacementPilot Preparation Workspace
          </h2>
          <p>
            Switch between modules to inspect how PlacementPilot connects company
            applications, personalized roadmaps, aptitude, technical concepts,
            and DSA practice.
          </p>
        </div>

        <div className="showcase-tabs-wrap">
          <div
            className="showcase-tablist"
            role="tablist"
            aria-label="PlacementPilot workspace modules"
          >
            {SHOWCASE_MODULES.map((mod, index) => {
              const Icon = mod.icon;
              const isSelected = mod.id === currentTab.id;
              return (
                <button
                  key={mod.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`${baseId}-tab-${mod.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  className={`showcase-tab ${isSelected ? "is-selected" : ""}`}
                  onClick={() => selectTab(mod.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{mod.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          id={`${baseId}-panel-${currentTab.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${currentTab.id}`}
          className="showcase-frame"
        >
          <div className="showcase-frame-top">
            <div className="pp-preview-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <div className="showcase-frame-url">
              <Sparkles size={12} aria-hidden="true" />
              <span>app.placementpilot{currentTab.routeLabel}</span>
            </div>
            <Link to={ROUTES.REGISTER} className="showcase-frame-cta">
              <span>Start Free</span>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>

          <div className="showcase-frame-body">
            <aside className="showcase-sidebar" aria-hidden="true">
              <div className="showcase-sidebar-brand">
                Placement<span>Pilot</span>
              </div>
              <div className="showcase-sidebar-nav">
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = item.id === currentTab.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      tabIndex={-1}
                      onClick={() => selectTab(item.id)}
                      className={`showcase-sidebar-item ${
                        active ? "is-active" : ""
                      }`}
                    >
                      <Icon size={14} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </aside>

            <div className="showcase-main">
              <div className="showcase-module-intro">
                <div>
                  <h3>{currentTab.title}</h3>
                  <p>{currentTab.description}</p>
                </div>
              </div>
              <PreviewContent />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ProductShowcaseSection;
