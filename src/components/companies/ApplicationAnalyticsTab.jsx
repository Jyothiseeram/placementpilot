import { Info } from "lucide-react";
import Badge from "../ui/Badge.jsx";
import Card from "../ui/Card.jsx";
import ProgressBar from "../ui/ProgressBar.jsx";
import { formatDate } from "../../shared/utils/format.js";

/**
 * Tab 6: Progress & Analytics — transparent coverage, demonstrated proficiency,
 * category coverage bars, selection-round readiness, and preparation timeline.
 */
function ApplicationAnalyticsTab({ detail }) {
  const { analytics } = detail;
  const {
    skillCounts,
    roadmapCounts,
    metrics,
    methodology,
    categoryBreakdown,
    roundReadiness,
    timeline,
  } = analytics;

  return (
    <div className="pp-company-tab-stack">
      <div className="pp-analytics-kpi-grid">
        <Card className="pp-analytics-kpi-card">
          <span className="pp-company-mini-kicker">Skill Coverage</span>
          <span className="pp-analytics-kpi-val">
            {metrics.skillCoveragePercentage}%
          </span>
          <span className="pp-app-form__hint">
            {skillCounts.covered} covered, {skillCounts.partiallyMastered}{" "}
            partial, {skillCounts.needsRevision} revision, {skillCounts.newSkills}{" "}
            new, {skillCounts.unknown} unknown
          </span>
        </Card>

        <Card className="pp-analytics-kpi-card">
          <span className="pp-company-mini-kicker">Roadmap Topic Completion</span>
          <span className="pp-analytics-kpi-val">
            {metrics.roadmapCompletionPercentage}%
          </span>
          <span className="pp-app-form__hint">
            {roadmapCounts.completedTopics}/{roadmapCounts.totalTopics} topics ·{" "}
            {roadmapCounts.completedModules}/{roadmapCounts.totalModules}{" "}
            modules done
          </span>
        </Card>

        <Card className="pp-analytics-kpi-card">
          <span className="pp-company-mini-kicker">
            Demonstrated Proficiency
          </span>
          <span className="pp-analytics-kpi-val">
            {metrics.demonstratedProficiencyScore !== null
              ? `${metrics.demonstratedProficiencyScore}%`
              : "N/A"}
          </span>
          <span className="pp-app-form__hint">
            {metrics.demonstratedProficiencyScore !== null
              ? "From verified assessments & solved problems"
              : "Insufficient verified assessment evidence yet"}
          </span>
        </Card>
      </div>

      <Card>
        <div className="pp-analytics-methodology">
          <Info size={16} aria-hidden="true" />
          <div>
            <strong>How Readiness Metrics Are Calculated</strong>
            <ul className="pp-company-bullets" style={{ marginTop: "6px" }}>
              <li>{methodology.coverageFormula}</li>
              <li>{methodology.proficiencyFormula}</li>
              <li>{methodology.readinessDisclaimer}</li>
            </ul>
          </div>
        </div>
      </Card>

      <div className="pp-company-two-col">
        <Card>
          <h2 className="pp-company-section-title">Skill Coverage by Category</h2>
          {categoryBreakdown.length === 0 ? (
            <p className="pp-app-form__hint">
              Add skills or analyze the job description to view category coverage.
            </p>
          ) : (
            <div className="pp-analytics-bars">
              {categoryBreakdown.map((cat) => (
                <div key={cat.category} className="pp-analytics-bar-row">
                  <div className="pp-analytics-bar-row__top">
                    <span>{cat.label}</span>
                    <span>
                      {cat.covered}/{cat.total} covered ({cat.coveragePercentage}
                      %)
                    </span>
                  </div>
                  <ProgressBar
                    value={cat.coveragePercentage}
                    max={100}
                    label={`${cat.label} coverage`}
                  />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="pp-company-section-title">Selection-Round Readiness</h2>
          {roundReadiness.length === 0 ? (
            <p className="pp-app-form__hint">
              Add selection rounds to track round-specific preparation readiness.
            </p>
          ) : (
            <div className="pp-analytics-bars">
              {roundReadiness.map((round) => (
                <div key={round.roundId} className="pp-round-readiness-row">
                  <div className="pp-analytics-bar-row__top">
                    <div>
                      <strong>{round.roundName}</strong>{" "}
                      <Badge variant="neutral">{round.roundTypeLabel}</Badge>
                    </div>
                    <span>
                      {round.readinessPercentage !== null
                        ? `${round.readinessPercentage}% skill match`
                        : "No skills mapped"}
                    </span>
                  </div>
                  {round.readinessPercentage !== null ? (
                    <ProgressBar
                      value={round.readinessPercentage}
                      max={100}
                      label={`${round.roundName} skill readiness`}
                    />
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <h2 className="pp-company-section-title">
          Preparation Activity Over Time
        </h2>
        {timeline.length === 0 ? (
          <p className="pp-app-form__hint">
            No preparation events recorded yet. Complete roadmap topics or
            update your status to track progress over time.
          </p>
        ) : (
          <ul className="pp-analytics-timeline">
            {timeline.map((evt) => (
              <li key={evt.id} className="pp-analytics-timeline__item">
                <div>
                  <Badge variant="info">{evt.event_type.replaceAll("_", " ")}</Badge>
                  <span style={{ marginLeft: "8px" }}>
                    {evt.payload?.topicName ||
                      (evt.payload?.generationVersion
                        ? `Roadmap v${evt.payload.generationVersion}`
                        : evt.payload?.applicationStatus || "Progress event")}
                  </span>
                </div>
                <span className="pp-app-form__hint">
                  {formatDate(evt.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default ApplicationAnalyticsTab;
