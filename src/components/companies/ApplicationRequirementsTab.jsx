import { FileText, RefreshCw } from "lucide-react";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";

/**
 * Tab 2: Job Requirements — role overview, extracted responsibilities,
 * required vs preferred qualifications, technical competencies, and raw JD.
 */
function ApplicationRequirementsTab({
  detail,
  onRunAnalysis,
  isAnalyzing = false,
}) {
  const { application, skills } = detail;
  const requiredSkills = skills.filter((s) => s.requirementType === "required");
  const preferredSkills = skills.filter((s) => s.requirementType === "preferred");

  return (
    <div className="pp-company-tab-stack">
      <Card>
        <div className="pp-company-tab-header">
          <div>
            <div className="pp-company-card__badges" style={{ marginBottom: "6px" }}>
              <h2 className="pp-company-section-title" style={{ margin: 0 }}>
                Role Overview &amp; Responsibilities
              </h2>
              {application.analysisStatus === "analyzed" ? (
                application.analysisMetadata?.analysisSource === "ai_provider" &&
                !application.analysisMetadata?.fallbackUsed ? (
                  <Badge variant="primary">
                    {application.analysisMetadata?.provider === "openai"
                      ? "OpenAI"
                      : "Gemini AI"}
                  </Badge>
                ) : (
                  <Badge variant="warning">Deterministic Fallback</Badge>
                )
              ) : null}
            </div>
            <p className="pp-company-section-sub">
              Structured requirements extracted from the job description without
              inventing unrelated technologies.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            loading={isAnalyzing}
            disabled={isAnalyzing}
            onClick={onRunAnalysis}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Re-run Analysis</span>
          </Button>
        </div>

        {application.roleOverview ? (
          <p className="pp-company-body-text">{application.roleOverview}</p>
        ) : (
          <p className="pp-app-form__hint">
            No separate role overview provided yet.
          </p>
        )}

        <div className="pp-company-two-col" style={{ marginTop: "16px" }}>
          <div>
            <h3 className="pp-company-subhead">Responsibilities</h3>
            {application.responsibilities.length > 0 ? (
              <ul className="pp-company-bullets">
                {application.responsibilities.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="pp-app-form__hint">
                No explicit responsibilities extracted yet.
              </p>
            )}
          </div>

          <div>
            <h3 className="pp-company-subhead">Qualifications</h3>
            {application.requiredQualifications.length > 0 ? (
              <>
                <span className="pp-company-mini-kicker">Required</span>
                <ul className="pp-company-bullets">
                  {application.requiredQualifications.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </>
            ) : null}
            {application.preferredQualifications.length > 0 ? (
              <>
                <span className="pp-company-mini-kicker">Preferred</span>
                <ul className="pp-company-bullets">
                  {application.preferredQualifications.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </>
            ) : null}
            {application.requiredQualifications.length === 0 &&
            application.preferredQualifications.length === 0 ? (
              <p className="pp-app-form__hint">
                No explicit qualification lines extracted yet.
              </p>
            ) : null}
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="pp-company-section-title">
          Required vs Preferred Skills & Technical Competencies
        </h2>
        {skills.length === 0 ? (
          <EmptyState
            icon={<FileText size={24} />}
            title="No skills extracted yet"
            description="Run Job Description Analysis or edit this application to add required skills."
          />
        ) : (
          <div className="pp-company-two-col">
            <div>
              <h3 className="pp-company-subhead">
                Mandatory / Required ({requiredSkills.length})
              </h3>
              <div className="pp-req-skill-list">
                {requiredSkills.map((skill) => (
                  <div key={skill.id} className="pp-req-skill-box">
                    <div className="pp-req-skill-box__top">
                      <strong>{skill.skillName}</strong>
                      <div className="pp-company-card__badges">
                        <Badge variant="primary">{skill.categoryLabel}</Badge>
                        <Badge variant="warning">{skill.priority}</Badge>
                      </div>
                    </div>
                    {skill.technicalCompetencies.length > 0 ? (
                      <div className="pp-review-skill-card__chips">
                        {skill.technicalCompetencies.map((comp) => (
                          <Badge key={comp} variant="neutral">
                            {comp}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="pp-company-subhead">
                Preferred / Advantage ({preferredSkills.length})
              </h3>
              {preferredSkills.length === 0 ? (
                <p className="pp-app-form__hint">
                  No separate preferred skills identified.
                </p>
              ) : (
                <div className="pp-req-skill-list">
                  {preferredSkills.map((skill) => (
                    <div key={skill.id} className="pp-req-skill-box">
                      <div className="pp-req-skill-box__top">
                        <strong>{skill.skillName}</strong>
                        <div className="pp-company-card__badges">
                          <Badge variant="neutral">{skill.categoryLabel}</Badge>
                          <Badge variant="info">{skill.priority}</Badge>
                        </div>
                      </div>
                      {skill.technicalCompetencies.length > 0 ? (
                        <div className="pp-review-skill-card__chips">
                          {skill.technicalCompetencies.map((comp) => (
                            <Badge key={comp} variant="neutral">
                              {comp}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Card>

      {application.jobDescription ? (
        <Card>
          <h2 className="pp-company-section-title">Submitted Job Description</h2>
          <pre className="pp-company-raw-jd">{application.jobDescription}</pre>
        </Card>
      ) : null}
    </div>
  );
}

export default ApplicationRequirementsTab;
