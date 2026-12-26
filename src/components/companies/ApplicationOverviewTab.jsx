import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Circle,
  ExternalLink,
  Globe,
  HelpCircle,
  MapPin,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import ProgressBar from "../ui/ProgressBar.jsx";
import Select from "../ui/Select.jsx";
import { APPLICATION_STATUSES } from "../../shared/constants/companyApplications.js";
import { formatDate } from "../../shared/utils/format.js";
import { isValidHttpUrl } from "../../shared/utils/validators.js";

function sourceLabel(state) {
  if (state === "available") return { label: "Available", variant: "success" };
  if (state === "empty") return { label: "No Activity Yet", variant: "neutral" };
  return { label: "Unavailable", variant: "warning" };
}

/**
 * Tab 1: Overview — company metadata, independent application status selector,
 * student learning evidence sources, and quick actions.
 */
function ApplicationOverviewTab({
  detail,
  onStatusChange,
  isUpdatingStatus,
  onRunAnalysis,
  isAnalyzing,
  onGenerateRoadmap,
  isGeneratingRoadmap,
  onOpenRoadmapTab,
}) {
  const {
    application,
    analytics,
    studentEvidenceSummary,
    topicMappingSummary,
    roadmap,
  } = detail;
  const sources = studentEvidenceSummary?.sourcesAvailability || {};
  const mappedTopicsCount = topicMappingSummary?.totalMappedTopics ?? 0;
  const coveredTopics = topicMappingSummary?.coveredTopics ?? [];
  const missingTopics = topicMappingSummary?.missingTopics ?? [];
  const unmappedSkills = topicMappingSummary?.unmappedSkills ?? [];

  function withCompanyContext(url) {
    if (!url || !url.startsWith("/app/")) return url || "/app/companies";
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}fromCompany=${encodeURIComponent(application.id)}`;
  }

  const safeWebsite = isValidHttpUrl(application.companyWebsite)
    ? application.companyWebsite
    : null;
  const safeAppUrl = isValidHttpUrl(application.applicationUrl)
    ? application.applicationUrl
    : null;

  return (
    <div className="pp-company-tab-stack">
      <div className="pp-company-two-col">
        <Card>
          <h2 className="pp-company-section-title">Application Summary</h2>
          <p className="pp-company-section-sub">
            Application status is tracked independently from your roadmap
            preparation progress.
          </p>

          <div className="pp-company-overview-meta">
            <div className="pp-company-meta-line">
              <Calendar size={15} aria-hidden="true" />
              <span>
                Applied: <strong>{formatDate(application.applicationDate)}</strong>
              </span>
            </div>
            {application.applicationDeadline ? (
              <div className="pp-company-meta-line">
                <Calendar size={15} aria-hidden="true" />
                <span>
                  Deadline:{" "}
                  <strong>{formatDate(application.applicationDeadline)}</strong>
                </span>
              </div>
            ) : null}
            {application.jobLocation ? (
              <div className="pp-company-meta-line">
                <MapPin size={15} aria-hidden="true" />
                <span>Location: {application.jobLocation}</span>
              </div>
            ) : null}
            {safeWebsite ? (
              <div className="pp-company-meta-line">
                <Globe size={15} aria-hidden="true" />
                <a
                  href={safeWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pp-roadmap-nav-link"
                >
                  <span>Company Website</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              </div>
            ) : null}
            {safeAppUrl ? (
              <div className="pp-company-meta-line">
                <ExternalLink size={15} aria-hidden="true" />
                <a
                  href={safeAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pp-roadmap-nav-link"
                >
                  <span>Job Posting Link</span>
                </a>
              </div>
            ) : null}
          </div>

          <div className="pp-company-status-box">
            <Select
              id="detail-app-status"
              label="Update Application Status"
              value={application.applicationStatus}
              disabled={isUpdatingStatus}
              onChange={(e) => onStatusChange?.(e.target.value)}
              options={APPLICATION_STATUSES.map((s) => ({
                value: s.id,
                label: s.label,
              }))}
            />
          </div>
        </Card>

        <Card>
          <h2 className="pp-company-section-title">Preparation Readiness</h2>
          <p className="pp-company-section-sub">
            Derived strictly from verified PlacementPilot history and this
            application&apos;s skill requirements.
          </p>

          <div className="pp-company-overview-progress">
            <ProgressBar
              value={analytics.metrics.skillCoveragePercentage}
              max={100}
              label="Skill Coverage"
            />
            <ProgressBar
              value={analytics.metrics.roadmapCompletionPercentage}
              max={100}
              label={`Roadmap Completion (${analytics.roadmapCounts.completedTopics}/${analytics.roadmapCounts.totalTopics} topics)`}
            />
          </div>

          <div className="pp-company-overview-actions">
            <Button
              size="sm"
              variant="outline"
              loading={isAnalyzing}
              disabled={isAnalyzing || isGeneratingRoadmap}
              onClick={onRunAnalysis}
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>
                {application.analysisStatus === "analyzed"
                  ? "Re-analyze Job Description"
                  : "Analyze Job Description"}
              </span>
            </Button>

            {roadmap ? (
              <Button
                size="sm"
                variant="primary"
                onClick={onOpenRoadmapTab}
              >
                <Sparkles size={14} aria-hidden="true" />
                <span>Open Preparation Roadmap</span>
              </Button>
            ) : (
              <Button
                size="sm"
                variant="primary"
                loading={isGeneratingRoadmap}
                disabled={isGeneratingRoadmap || isAnalyzing}
                onClick={onGenerateRoadmap}
              >
                <Sparkles size={14} aria-hidden="true" />
                <span>Generate Personalized Roadmap</span>
              </Button>
            )}
          </div>
        </Card>
      </div>

      {application.analysisStatus === "analyzed" ? (
        <div className="pp-company-card__badges">
          {application.analysisMetadata?.analysisSource === "ai_provider" &&
          !application.analysisMetadata?.fallbackUsed ? (
            <Badge variant="primary">
              AI-Analyzed (
              {application.analysisMetadata?.provider === "openai"
                ? "OpenAI"
                : "Gemini"}
              {application.analysisMetadata?.model
                ? ` · ${application.analysisMetadata.model}`
                : ""}
              )
            </Badge>
          ) : (
            <Badge variant="warning">Deterministic Fallback Analysis</Badge>
          )}
        </div>
      ) : null}

      {application.analysisMetadata?.notice ? (
        <div className="pp-app-notice" role="status">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{application.analysisMetadata.notice}</span>
        </div>
      ) : null}

      {application.analysisAmbiguities?.length > 0 ? (
        <Card>
          <h2 className="pp-company-section-title">
            Job Description Ambiguities & Missing Details
          </h2>
          <ul className="pp-company-bullets">
            {application.analysisAmbiguities.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card>
        <div className="pp-company-tab-header">
          <div>
            <h2 className="pp-company-section-title">
              Company Preparation Context & Topic Mapping
            </h2>
            <p className="pp-company-section-sub">
              Required skills are mapped to shared Aptitude Practice and Technical
              Preparation topics. Completing a topic once updates readiness across
              all matching company applications.
            </p>
          </div>
          {mappedTopicsCount > 0 ? (
            <Badge variant="info">
              {coveredTopics.length}/{mappedTopicsCount} Mapped Topics Completed
            </Badge>
          ) : null}
        </div>

        {mappedTopicsCount === 0 && unmappedSkills.length === 0 ? (
          <p className="pp-company-section-sub">
            Add required skills or analyze this job description to map company
            requirements to Aptitude, Technical, and Coding practice topics.
          </p>
        ) : (
          <div className="pp-topic-mapping-stack">
            {mappedTopicsCount > 0 ? (
              <ProgressBar
                value={topicMappingSummary?.topicCompletionPercentage ?? 0}
                max={100}
                label={`Shared Topic Readiness (${coveredTopics.length} covered, ${missingTopics.length} remaining)`}
              />
            ) : null}

            <div className="pp-topic-mapping-grid">
              <div className="pp-topic-mapping-col">
                <span className="pp-company-mini-kicker">
                  Topics to Prepare ({missingTopics.length})
                </span>
                {missingTopics.length === 0 ? (
                  <p className="pp-company-evidence-tile__detail">
                    {mappedTopicsCount > 0
                      ? "All mapped topics for this company are completed."
                      : "No mapped topics found yet."}
                  </p>
                ) : (
                  <div className="pp-topic-pill-list">
                    {missingTopics.map((topic) => (
                      <Link
                        key={topic.id || topic.slug || topic.title}
                        to={withCompanyContext(topic.directTopicUrl)}
                        className="pp-topic-pill-link"
                      >
                        <Circle size={13} aria-hidden="true" />
                        <span>{topic.title}</span>
                        {topic.status === "in_progress" ? (
                          <Badge variant="info">In Progress</Badge>
                        ) : null}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="pp-topic-mapping-col">
                <span className="pp-company-mini-kicker">
                  Covered Topics ({coveredTopics.length})
                </span>
                {coveredTopics.length === 0 ? (
                  <p className="pp-company-evidence-tile__detail">
                    Complete topics from Aptitude or Technical Preparation to mark
                    them covered here.
                  </p>
                ) : (
                  <div className="pp-topic-pill-list">
                    {coveredTopics.map((topic) => (
                      <Link
                        key={topic.id || topic.slug || topic.title}
                        to={withCompanyContext(topic.directTopicUrl)}
                        className="pp-topic-pill-link pp-topic-pill-link--done"
                      >
                        <CheckCircle2 size={13} aria-hidden="true" />
                        <span>{topic.title}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {unmappedSkills.length > 0 ? (
              <div className="pp-unmapped-box">
                <div className="pp-unmapped-box__head">
                  <HelpCircle size={15} aria-hidden="true" />
                  <strong>
                    Unmapped Requirements ({unmappedSkills.length})
                  </strong>
                </div>
                <p className="pp-company-evidence-tile__detail">
                  These requirements do not have an exact topic match in the
                  current curriculum and are kept unmapped instead of forcing an
                  inaccurate topic:
                </p>
                <div className="pp-review-skill-card__chips">
                  {unmappedSkills.map((sk) => (
                    <Badge key={sk.id || sk.skillName} variant="warning">
                      {sk.skillName} (Unmapped)
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </Card>

      <Card>
        <h2 className="pp-company-section-title">
          Student Learning Evidence Sources
        </h2>
        <p className="pp-company-section-sub">
          PlacementPilot inspects your actual records across these modules before
          classifying skill gaps. Missing or empty sources are never fabricated.
        </p>

        <div className="pp-company-evidence-grid">
          {[
            {
              key: "roadmaps",
              title: "Shared Preparation Topics",
              detail: `${studentEvidenceSummary?.roadmapCompletedCount ?? 0} completed, ${studentEvidenceSummary?.roadmapInProgressCount ?? 0} in progress`,
            },
            {
              key: "codingPractice",
              title: "Coding Practice",
              detail: `${studentEvidenceSummary?.codingSolvedCount ?? 0} verified solved, ${studentEvidenceSummary?.codingSubmissionsCount ?? 0} total submissions`,
            },
            {
              key: "assessments",
              title: "Aptitude Assessments",
              detail:
                studentEvidenceSummary?.assessmentAttemptCount > 0
                  ? `${studentEvidenceSummary.assessmentAttemptCount} evaluated (${studentEvidenceSummary.assessmentAccuracy}% accuracy)`
                  : "0 evaluated attempts",
            },
            {
              key: "interviewPrep",
              title: "Technical Questions",
              detail: `${studentEvidenceSummary?.interviewReviewedCount ?? 0} reviewed questions`,
            },
          ].map((item) => {
            const meta = sourceLabel(sources[item.key]);
            return (
              <div key={item.key} className="pp-company-evidence-tile">
                <div className="pp-company-evidence-tile__top">
                  <strong>{item.title}</strong>
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </div>
                <span className="pp-company-evidence-tile__detail">
                  {item.detail}
                </span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

export default ApplicationOverviewTab;
