import { useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Cpu, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import { toAppError } from "../../shared/errors.js";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import Select from "../ui/Select.jsx";
import { toast } from "../ui/toast.js";

const STATUS_META = {
  covered: { label: "Proficient / Covered", variant: "success" },
  in_progress: { label: "Familiar / Learning", variant: "info" },
  needs_revision: { label: "Needs Revision", variant: "warning" },
};

/**
 * Interactive Technical Skills manager backed by canonical_skills + student_skill_progress.
 * Syncs declared and verified skills directly with Company Applications skill matching.
 */
function StudentSkillsCard({
  catalog = [],
  skills = [],
  isLoading = false,
  error = null,
  onSaveSkill,
  onRemoveSkill,
  isSaving = false,
  isRemoving = false,
}) {
  const [selectedSkillId, setSelectedSkillId] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("covered");
  const [actionError, setActionError] = useState("");

  const activeSkills = useMemo(
    () =>
      skills.filter(
        (item) => item.global_status && item.global_status !== "not_started"
      ),
    [skills]
  );

  const skillOptions = useMemo(() => {
    return [
      { value: "", label: "Select a technical skill..." },
      ...catalog.map((item) => ({
        value: item.id,
        label: item.name,
      })),
    ];
  }, [catalog]);

  const effectiveSelectedId =
    selectedSkillId || (catalog.length > 0 ? catalog[0].id : "");

  async function handleAddSkill(event) {
    event.preventDefault();
    setActionError("");
    if (!effectiveSelectedId) {
      setActionError("Select a technical skill from the catalog.");
      return;
    }

    try {
      await onSaveSkill?.({
        canonicalSkillId: effectiveSelectedId,
        globalStatus: selectedLevel,
      });
      setSelectedSkillId("");
      toast.success("Technical skill saved and synced to company applications.");
    } catch (err) {
      const appError = toAppError(err, "Unable to save technical skill.");
      setActionError(appError.message);
      toast.error(appError.message);
    }
  }

  async function handleRemove(item) {
    setActionError("");
    try {
      await onRemoveSkill?.({ progressId: item.id });
      toast.success(`Removed ${item.skillName}.`);
    } catch (err) {
      const appError = toAppError(err, "Unable to remove technical skill.");
      setActionError(appError.message);
      toast.error(appError.message);
    }
  }

  return (
    <Card className="pp-profile-card">
      <div className="pp-profile-card__header">
        <div>
          <h2 className="pp-profile-card__title">Technical Skills &amp; Competencies</h2>
          <p className="pp-profile-card__subtitle">
            Skills saved here automatically feed into Company Applications skill-gap matching
          </p>
        </div>
        <Link to={ROUTES.COMPANY_APPLICATIONS} className="pp-profile-nav-link">
          <span>View Company Match</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {catalog.length > 0 ? (
        <form className="pp-profile-skills-form" onSubmit={handleAddSkill}>
          <Select
            id="profile-skill-select"
            label="Skill / Technology"
            options={skillOptions}
            value={selectedSkillId}
            onChange={(e) => {
              setSelectedSkillId(e.target.value);
              if (actionError) setActionError("");
            }}
            disabled={isSaving}
          />
          <Select
            id="profile-skill-level"
            label="Proficiency"
            options={[
              { value: "covered", label: "Proficient / Covered" },
              { value: "in_progress", label: "Familiar / Learning" },
            ]}
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            disabled={isSaving}
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={isSaving}
            disabled={isSaving || !selectedSkillId}
          >
            <Plus size={15} aria-hidden="true" />
            <span>Add Skill</span>
          </Button>
        </form>
      ) : null}

      {actionError ? (
        <div className="pp-profile-alert pp-profile-alert--error" role="status">
          {actionError}
        </div>
      ) : null}

      {isLoading ? (
        <p className="pp-profile-card__subtitle">Loading your technical skills...</p>
      ) : error ? (
        <p className="pp-profile-card__subtitle">
          Technical skills catalog unavailable right now. Practice progress still syncs automatically.
        </p>
      ) : activeSkills.length === 0 ? (
        <div className="pp-profile-skills-empty">
          <Cpu size={18} aria-hidden="true" />
          <span>
            No technical skills added yet. Select skills above or complete Aptitude, Technical, or Coding topics to build verified skill evidence.
          </span>
        </div>
      ) : (
        <ul className="pp-profile-skills-list">
          {activeSkills.map((item) => {
            const meta = STATUS_META[item.global_status] || {
              label: item.global_status,
              variant: "neutral",
            };
            const hasVerifiedPractice =
              (item.evidence_summary?.roadmapItemsCompleted ?? 0) > 0 ||
              (item.evidence_summary?.codingSolvedCount ?? 0) > 0 ||
              (item.evidence_summary?.assessmentAttempts ?? 0) > 0 ||
              (item.evidence_summary?.interviewReviewedCount ?? 0) > 0;

            return (
              <li key={item.id} className="pp-profile-skill-item">
                <div className="pp-profile-skill-item__info">
                  <span className="pp-profile-skill-item__name">
                    {item.skillName}
                  </span>
                  <div className="pp-profile-skill-item__badges">
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                    {hasVerifiedPractice ? (
                      <Badge variant="primary">
                        <CheckCircle2 size={11} aria-hidden="true" />
                        <span>Practice Evidence</span>
                      </Badge>
                    ) : item.selfDeclared ? (
                      <Badge variant="neutral">Profile Declared</Badge>
                    ) : null}
                  </div>
                </div>
                <button
                  type="button"
                  className="pp-profile-skill-remove"
                  aria-label={`Remove ${item.skillName}`}
                  disabled={isRemoving}
                  onClick={() => handleRemove(item)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export default StudentSkillsCard;
