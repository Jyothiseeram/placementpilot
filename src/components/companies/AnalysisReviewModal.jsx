import { useState } from "react";
import { AlertTriangle, Plus, Sparkles, Trash2 } from "lucide-react";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Input from "../ui/Input.jsx";
import Modal from "../ui/Modal.jsx";
import Select from "../ui/Select.jsx";
import {
  SKILL_CATEGORIES,
  TOPIC_PRIORITIES,
} from "../../shared/constants/companyApplications.js";

function createDraftFromAnalysis(analysis) {
  return {
    ...analysis,
    skills: (analysis.skills || []).map((s, idx) => ({
      ...s,
      localId: s.localId || `rev-${idx}-${s.skillName}`,
    })),
    responsibilities: [...(analysis.responsibilities || [])],
  };
}

function AnalysisReviewBody({
  analysis,
  rounds,
  onClose,
  onConfirm,
  isSaving,
}) {
  const [draft, setDraft] = useState(() => createDraftFromAnalysis(analysis));
  const [newSkillName, setNewSkillName] = useState("");

  function updateSkill(localId, patch) {
    setDraft((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.localId === localId ? { ...s, ...patch, source: "edited" } : s
      ),
    }));
  }

  function removeSkill(localId) {
    setDraft((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s.localId !== localId),
    }));
  }

  function addSkill() {
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    if (
      draft.skills.some(
        (s) => s.skillName.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      return;
    }
    setDraft((prev) => ({
      ...prev,
      skills: [
        ...prev.skills,
        {
          localId: `rev-new-${Date.now()}`,
          skillName: trimmed,
          category: "cs_fundamentals",
          requirementType: "required",
          priority: "high",
          description: "",
          technicalCompetencies: [],
          relevantRounds: [],
          source: "manual",
        },
      ],
    }));
    setNewSkillName("");
  }

  function toggleRoundForSkill(localId, roundName) {
    setDraft((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => {
        if (s.localId !== localId) return s;
        const current = Array.isArray(s.relevantRounds) ? s.relevantRounds : [];
        const next = current.includes(roundName)
          ? current.filter((r) => r !== roundName)
          : [...current, roundName];
        return { ...s, relevantRounds: next, source: "edited" };
      }),
    }));
  }

  return (
    <Modal
      open
      onClose={isSaving ? undefined : onClose}
      size="lg"
      title="Review Job Analysis & Extracted Skills"
      description="Verify extracted requirements, adjust priority or required/preferred status, and map skills to your selection rounds before generating your roadmap."
      footer={
        <div className="pp-app-modal-footer">
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={isSaving}
            disabled={isSaving}
            onClick={() => onConfirm?.(draft)}
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>Accept & Generate Personalized Roadmap</span>
          </Button>
        </div>
      }
    >
      <div className="pp-app-form">
        <div className="pp-company-card__badges">
          {draft.analysisSource === "ai_provider" && !draft.fallbackUsed ? (
            <Badge variant="primary">
              AI-Generated ({draft.provider === "openai" ? "OpenAI" : "Gemini"}
              {draft.model ? ` · ${draft.model}` : ""})
            </Badge>
          ) : (
            <Badge variant="warning">Deterministic Fallback Extractor</Badge>
          )}
        </div>

        {draft.notice ? (
          <div className="pp-app-notice" role="status">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{draft.notice}</span>
          </div>
        ) : null}

        {draft.ambiguities?.length > 0 ? (
          <div className="pp-app-ambiguities">
            <strong>Detected Ambiguities & Missing Details</strong>
            <ul>
              {draft.ambiguities.map((amb, i) => (
                <li key={i}>{amb}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <section className="pp-app-form__section">
          <h3 className="pp-app-form__heading">
            Extracted Skills ({draft.skills.length})
          </h3>
          <div
            className="pp-app-skill-adder"
            style={{ gridTemplateColumns: "1fr auto" }}
          >
            <Input
              label="Add missing skill"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              placeholder="Add any skill missed during extraction..."
            />
            <Button type="button" size="sm" variant="outline" onClick={addSkill}>
              <Plus size={14} aria-hidden="true" />
              <span>Add</span>
            </Button>
          </div>

          <div className="pp-review-skills-list">
            {draft.skills.map((skill) => (
              <div key={skill.localId} className="pp-review-skill-card">
                <div className="pp-review-skill-card__row">
                  <Input
                    label="Skill Name"
                    value={skill.skillName}
                    onChange={(e) =>
                      updateSkill(skill.localId, { skillName: e.target.value })
                    }
                  />
                  <Select
                    label="Category"
                    value={skill.category}
                    onChange={(e) =>
                      updateSkill(skill.localId, { category: e.target.value })
                    }
                    options={SKILL_CATEGORIES.map((c) => ({
                      value: c.id,
                      label: c.label,
                    }))}
                  />
                  <Select
                    label="Requirement"
                    value={skill.requirementType}
                    onChange={(e) =>
                      updateSkill(skill.localId, {
                        requirementType: e.target.value,
                      })
                    }
                    options={[
                      { value: "required", label: "Required" },
                      { value: "preferred", label: "Preferred" },
                    ]}
                  />
                  <Select
                    label="Priority"
                    value={skill.priority}
                    onChange={(e) =>
                      updateSkill(skill.localId, { priority: e.target.value })
                    }
                    options={TOPIC_PRIORITIES.map((p) => ({
                      value: p.id,
                      label: p.label,
                    }))}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Remove ${skill.skillName}`}
                    onClick={() => removeSkill(skill.localId)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </Button>
                </div>

                {skill.technicalCompetencies?.length > 0 ? (
                  <div className="pp-review-skill-card__chips">
                    <span className="pp-app-form__hint">Competencies:</span>
                    {skill.technicalCompetencies.map((comp) => (
                      <Badge key={comp} variant="neutral">
                        {comp}
                      </Badge>
                    ))}
                  </div>
                ) : null}

                {rounds.length > 0 ? (
                  <div className="pp-review-skill-card__rounds">
                    <span className="pp-app-form__hint">Relevant rounds:</span>
                    {rounds.map((r) => {
                      const active = (skill.relevantRounds || []).includes(
                        r.roundName
                      );
                      return (
                        <button
                          key={r.id || r.roundName}
                          type="button"
                          className={`pp-roadmaps-pill ${
                            active ? "pp-roadmaps-pill--active" : ""
                          }`.trim()}
                          aria-pressed={active}
                          onClick={() =>
                            toggleRoundForSkill(skill.localId, r.roundName)
                          }
                        >
                          {r.roundName}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      </div>
    </Modal>
  );
}

/**
 * Allows the student to review and edit AI/JD-extracted skills, responsibilities,
 * and selection-round mappings before persisting and generating the roadmap.
 */
function AnalysisReviewModal({
  open,
  onClose,
  analysis,
  rounds = [],
  onConfirm,
  isSaving = false,
}) {
  if (!open || !analysis) return null;

  return (
    <AnalysisReviewBody
      key={analysis.analyzedAt || "review"}
      analysis={analysis}
      rounds={rounds}
      onClose={onClose}
      onConfirm={onConfirm}
      isSaving={isSaving}
    />
  );
}

export default AnalysisReviewModal;
