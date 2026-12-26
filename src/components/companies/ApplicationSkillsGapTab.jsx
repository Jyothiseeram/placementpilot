import { useMemo, useState } from "react";
import { CheckCircle2, Circle, ExternalLink, RefreshCw, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import {
  LEARNING_STATUSES,
  LEARNING_STATUS_MAP,
  TOPIC_PRIORITY_MAP,
} from "../../shared/constants/companyApplications.js";

/**
 * Tab 3: Skills Analysis — student-specific skill gap matrix comparing job
 * requirements against verified PlacementPilot evidence.
 */
function ApplicationSkillsGapTab({
  detail,
  onSyncProgress,
  isSyncing = false,
}) {
  const { skills, assessments } = detail;
  const [statusFilter, setStatusFilter] = useState("all");

  const assessmentBySkillId = useMemo(
    () => new Map(assessments.map((a) => [a.skillId, a])),
    [assessments]
  );

  const enriched = useMemo(() => {
    return skills.map((skill) => {
      const assessment = assessmentBySkillId.get(skill.id);
      const status = assessment?.learningStatus || "unknown";
      const statusMeta = LEARNING_STATUS_MAP[status] || LEARNING_STATUS_MAP.unknown;
      const prioMeta =
        TOPIC_PRIORITY_MAP[skill.priority] || TOPIC_PRIORITY_MAP.medium;
      const mappedTopics =
        skill.mappedTopics || assessment?.mappedTopics || [];
      const matchedCodingQuestions =
        skill.matchedCodingQuestions || assessment?.matchedCodingQuestions || [];
      const isMapped =
        typeof skill.isMapped === "boolean"
          ? skill.isMapped
          : assessment?.isMapped ?? mappedTopics.length > 0;
      return {
        ...skill,
        isMapped,
        mappedTopics,
        matchedCodingQuestions,
        learningStatus: status,
        learningStatusLabel: statusMeta.label,
        learningStatusVariant: statusMeta.variant,
        priorityLabel: prioMeta.label,
        priorityVariant: prioMeta.variant,
        evidenceSummary:
          assessment?.evidenceSummary ||
          "Not evaluated yet — run analysis to inspect PlacementPilot records.",
        evidenceSource: assessment?.evidenceSource || "none",
        proficiencyScore: assessment?.proficiencyScore ?? null,
        identifiedGap: assessment?.identifiedGap || "",
        recommendedAction: assessment?.recommendedAction || "",
      };
    });
  }, [skills, assessmentBySkillId]);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return enriched;
    return enriched.filter((item) => item.learningStatus === statusFilter);
  }, [enriched, statusFilter]);

  return (
    <div className="pp-company-tab-stack">
      <Card>
        <div className="pp-company-tab-header">
          <div>
            <h2 className="pp-company-section-title">
              Evidence-Based Skill Gap Analysis
            </h2>
            <p className="pp-company-section-sub">
              Skills are evaluated against your shared Aptitude and Technical
              topic completions, verified coding solutions, aptitude attempts,
              and technical question reviews.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            loading={isSyncing}
            disabled={isSyncing}
            onClick={onSyncProgress}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Sync Learning Progress</span>
          </Button>
        </div>

        <div
          className="pp-roadmaps-pill-row"
          role="group"
          aria-label="Filter skills by learning status"
        >
          <button
            type="button"
            className={`pp-roadmaps-pill ${
              statusFilter === "all" ? "pp-roadmaps-pill--active" : ""
            }`.trim()}
            aria-pressed={statusFilter === "all"}
            onClick={() => setStatusFilter("all")}
          >
            All ({enriched.length})
          </button>
          {LEARNING_STATUSES.map((st) => {
            const count = enriched.filter(
              (s) => s.learningStatus === st.id
            ).length;
            return (
              <button
                key={st.id}
                type="button"
                className={`pp-roadmaps-pill ${
                  statusFilter === st.id ? "pp-roadmaps-pill--active" : ""
                }`.trim()}
                aria-pressed={statusFilter === st.id}
                onClick={() => setStatusFilter(st.id)}
              >
                {st.label} ({count})
              </button>
            );
          })}
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ShieldCheck size={24} />}
            title="No skills in this filter"
            description="Add skills to the application or switch status filters to inspect all requirements."
          />
        </Card>
      ) : (
        <div className="pp-gap-list">
          {filtered.map((item) => (
            <Card key={item.id} className="pp-gap-card">
              <div className="pp-gap-card__header">
                <div>
                  <div className="pp-company-card__badges">
                    <Badge variant={item.learningStatusVariant}>
                      {item.learningStatusLabel}
                    </Badge>
                    <Badge variant={item.priorityVariant}>
                      {item.priorityLabel} Priority
                    </Badge>
                    <Badge variant="neutral">
                      {item.requirementType === "preferred"
                        ? "Preferred"
                        : "Required"}
                    </Badge>
                    <Badge variant="neutral">{item.categoryLabel}</Badge>
                    {!item.isMapped ? (
                      <Badge variant="warning">Unmapped Requirement</Badge>
                    ) : null}
                  </div>
                  <h3 className="pp-gap-card__title">{item.skillName}</h3>
                </div>

                {item.proficiencyScore !== null ? (
                  <div className="pp-gap-card__score">
                    <span className="pp-gap-card__score-val">
                      {item.proficiencyScore}%
                    </span>
                    <span className="pp-gap-card__score-label">
                      Verified Score
                    </span>
                  </div>
                ) : null}
              </div>

              <div className="pp-gap-card__grid">
                <div>
                  <span className="pp-company-mini-kicker">
                    Student Evidence ({item.evidenceSource})
                  </span>
                  <p className="pp-gap-card__text">{item.evidenceSummary}</p>
                </div>
                <div>
                  <span className="pp-company-mini-kicker">Identified Gap</span>
                  <p className="pp-gap-card__text">
                    {item.identifiedGap || "No gap recorded."}
                  </p>
                </div>
                <div>
                  <span className="pp-company-mini-kicker">
                    Recommended Action
                  </span>
                  <p className="pp-gap-card__text">
                    {item.recommendedAction || "—"}
                  </p>
                </div>
              </div>

              {item.mappedTopics?.length > 0 ? (
                <div className="pp-topic-mapping-col">
                  <span className="pp-company-mini-kicker">
                    Mapped Preparation Topics
                  </span>
                  <div className="pp-topic-pill-list">
                    {item.mappedTopics.map((topic) => {
                      const topicHref = topic.directTopicUrl
                        ? `${topic.directTopicUrl}${
                            topic.directTopicUrl.includes("?") ? "&" : "?"
                          }fromCompany=${encodeURIComponent(detail.application.id)}`
                        : "/app/interview/technical";
                      return (
                        <Link
                          key={topic.id || topic.slug || topic.title}
                          to={topicHref}
                          className={`pp-topic-pill-link ${
                            topic.isCompleted ? "pp-topic-pill-link--done" : ""
                          }`.trim()}
                        >
                          {topic.isCompleted ? (
                            <CheckCircle2 size={13} aria-hidden="true" />
                          ) : (
                            <Circle size={13} aria-hidden="true" />
                          )}
                          <span>{topic.title}</span>
                          <ExternalLink size={11} aria-hidden="true" />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {item.matchedCodingQuestions?.length > 0 ? (
                <div className="pp-review-skill-card__chips">
                  <span className="pp-app-form__hint">Coding practice:</span>
                  {item.matchedCodingQuestions.map((cq) => (
                    <Link
                      key={cq.slug}
                      to={`/app/practice/coding/${cq.slug}`}
                      className={`pp-topic-pill-link ${
                        cq.isSolved ? "pp-topic-pill-link--done" : ""
                      }`.trim()}
                    >
                      <span>{cq.title}</span>
                      <ExternalLink size={11} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              ) : null}

              {item.relevantRounds.length > 0 ? (
                <div className="pp-review-skill-card__chips">
                  <span className="pp-app-form__hint">Selection rounds:</span>
                  {item.relevantRounds.map((r) => (
                    <Badge key={r} variant="info">
                      {r}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default ApplicationSkillsGapTab;
