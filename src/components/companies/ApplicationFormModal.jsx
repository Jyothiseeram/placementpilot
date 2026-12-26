import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Input from "../ui/Input.jsx";
import Modal from "../ui/Modal.jsx";
import Select from "../ui/Select.jsx";
import Textarea from "../ui/Textarea.jsx";
import {
  APPLICATION_STATUSES,
  EMPLOYMENT_TYPES,
  ROUND_TYPES,
  SKILL_CATEGORIES,
  SKILL_CATEGORY_LABELS,
  TOPIC_PRIORITIES,
  TOPIC_PRIORITY_MAP,
  WORK_MODES,
  findDuplicateApplication,
  formatLocationWithWorkMode,
  parseLocationAndWorkMode,
} from "../../shared/constants/companyApplications.js";
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_LEVELS,
} from "../../shared/constants/difficulty.js";
import { validateCompanyApplicationFields } from "../../shared/utils/validators.js";

function toMultiline(arr) {
  return Array.isArray(arr) ? arr.join("\n") : "";
}

function buildInitialState(initialData) {
  const today = new Date().toISOString().slice(0, 10);
  if (!initialData) {
    return {
      companyName: "",
      companyWebsite: "",
      companyLogoUrl: "",
      jobRole: "",
      jobLocation: "",
      workMode: "",
      employmentType: "full_time",
      applicationUrl: "",
      applicationDate: today,
      applicationDeadline: "",
      applicationStatus: "interested",
      jobDescription: "",
      roleOverview: "",
      responsibilitiesText: "",
      requiredQualificationsText: "",
      preferredQualificationsText: "",
      skills: [],
      rounds: [],
    };
  }

  const app = initialData.application || initialData;
  const rawSkills = initialData.skills || [];
  const rawRounds = initialData.rounds || [];
  const rawRoundSkills = initialData.roundSkills || [];
  const skillNameById = new Map(
    rawSkills.map((s) => [s.id, s.skillName || s.skill_name])
  );
  const parsedLoc = parseLocationAndWorkMode(app.jobLocation || "");

  return {
    companyName: app.companyName || "",
    companyWebsite: app.companyWebsite || "",
    companyLogoUrl: app.companyLogoUrl || "",
    jobRole: app.jobRole || "",
    jobLocation: parsedLoc.jobLocation,
    workMode: parsedLoc.workMode,
    employmentType: app.employmentType || "",
    applicationUrl: app.applicationUrl || "",
    applicationDate: app.applicationDate || today,
    applicationDeadline: app.applicationDeadline || "",
    applicationStatus: app.applicationStatus || "interested",
    jobDescription: app.jobDescription || "",
    roleOverview: app.roleOverview || "",
    responsibilitiesText: toMultiline(app.responsibilities),
    requiredQualificationsText: toMultiline(app.requiredQualifications),
    preferredQualificationsText: toMultiline(app.preferredQualifications),
    skills: rawSkills.map((s, idx) => ({
      localId: s.id || `sk-${idx}`,
      skillName: s.skillName || "",
      category: s.category || "cs_fundamentals",
      requirementType: s.requirementType || "required",
      priority: s.priority || "high",
      description: s.description || "",
      source: s.source || "manual",
    })),
    rounds: rawRounds.map((r, idx) => {
      const evaluatedList = Array.isArray(r.skillsEvaluated)
        ? r.skillsEvaluated
        : rawRoundSkills
            .filter((rs) => (rs.roundId || rs.round_id) === r.id)
            .map((rs) => skillNameById.get(rs.skillId || rs.skill_id))
            .filter(Boolean);
      return {
        localId: r.id || `rd-${idx}`,
        roundName: r.roundName || "",
        roundType: r.roundType || "online_assessment",
        description: r.description || "",
        topicsTestedText: Array.isArray(r.topicsTested)
          ? r.topicsTested.join(", ")
          : "",
        skillsEvaluatedText: evaluatedList.join(", "),
        expectedDifficulty: r.expectedDifficulty || "medium",
        scheduledAt: r.scheduledAt ? String(r.scheduledAt).slice(0, 16) : "",
      };
    }),
  };
}

const SECTION_LINKS = [
  { id: "ca-sec-company", label: "1. Company & Position" },
  { id: "ca-sec-jd", label: "2. Job Description" },
  { id: "ca-sec-skills", label: "3. Skills & Requirements" },
  { id: "ca-sec-rounds", label: "4. Selection Process" },
];

const EXAMPLE_ROUND_SEQUENCE = [
  "1. Online Assessment",
  "2. Technical Interview – Round 1",
  "3. Technical Interview – Round 2",
  "4. Managerial Interview",
  "5. HR Interview",
];

function ApplicationFormBody({
  initialData,
  existingApplications = [],
  onEditExisting,
  onClose,
  onSave,
  onSaveAndAnalyze,
  isSaving,
  isAnalyzing,
}) {
  const isEditing = Boolean(initialData?.application?.id || initialData?.id);
  const currentEditingId =
    initialData?.application?.id || initialData?.id || null;
  const [form, setForm] = useState(() => buildInitialState(initialData));
  const [errors, setErrors] = useState({});
  const [duplicateConflict, setDuplicateConflict] = useState(null);
  const [showStructuredJdFields, setShowStructuredJdFields] = useState(
    Boolean(isEditing)
  );
  const [expandedRoundExtras, setExpandedRoundExtras] = useState(() => new Set());
  const [activeSection, setActiveSection] = useState("ca-sec-company");
  const [pendingAction, setPendingAction] = useState(null);

  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillCategory, setNewSkillCategory] = useState("dsa");
  const [newSkillType, setNewSkillType] = useState("required");
  const [newSkillPriority, setNewSkillPriority] = useState("high");
  const [skillInputError, setSkillInputError] = useState("");

  const [editingSkillId, setEditingSkillId] = useState(null);
  const [skillDraft, setSkillDraft] = useState(null);

  const sectionRefs = useRef({});

  function jumpToSection(sectionId) {
    setActiveSection(sectionId);
    const target = sectionRefs.current[sectionId];
    if (target && typeof target.scrollIntoView === "function") {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (duplicateConflict) {
      setDuplicateConflict(null);
    }
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function handleAddSkill() {
    const trimmed = newSkillName.trim();
    if (!trimmed) {
      setSkillInputError("Enter a skill name before adding.");
      return;
    }
    if (
      form.skills.some(
        (s) => s.skillName.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setSkillInputError(`"${trimmed}" is already in the skills list.`);
      return;
    }

    setSkillInputError("");
    setForm((prev) => ({
      ...prev,
      skills: [
        ...prev.skills,
        {
          localId: `sk-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          skillName: trimmed,
          category: newSkillCategory,
          requirementType: newSkillType,
          priority: newSkillPriority,
          description: "",
          source: "manual",
        },
      ],
    }));
    setNewSkillName("");
  }

  function handleStartEditSkill(skill) {
    setEditingSkillId(skill.localId);
    setSkillDraft({
      skillName: skill.skillName,
      category: skill.category,
      requirementType: skill.requirementType,
      priority: skill.priority,
    });
  }

  function handleSaveEditSkill(localId) {
    if (!skillDraft || !skillDraft.skillName.trim()) return;
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.localId === localId
          ? {
              ...s,
              skillName: skillDraft.skillName.trim(),
              category: skillDraft.category,
              requirementType: skillDraft.requirementType,
              priority: skillDraft.priority,
              source: "edited",
            }
          : s
      ),
    }));
    setEditingSkillId(null);
    setSkillDraft(null);
  }

  function handleRemoveSkill(localId) {
    if (editingSkillId === localId) {
      setEditingSkillId(null);
      setSkillDraft(null);
    }
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s.localId !== localId),
    }));
  }

  function handleAddRound() {
    const nextIndex = form.rounds.length + 1;
    setForm((prev) => ({
      ...prev,
      rounds: [
        ...prev.rounds,
        {
          localId: `rd-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          roundName: `Round ${nextIndex}`,
          roundType:
            nextIndex === 1
              ? "online_assessment"
              : nextIndex === 2
                ? "technical_interview_1"
                : nextIndex === 3
                  ? "technical_interview_2"
                  : "hr_interview",
          description: "",
          topicsTestedText: "",
          skillsEvaluatedText: "",
          expectedDifficulty: "medium",
          scheduledAt: "",
        },
      ],
    }));
  }

  function handleUpdateRound(localId, patch) {
    setForm((prev) => ({
      ...prev,
      rounds: prev.rounds.map((r) =>
        r.localId === localId ? { ...r, ...patch } : r
      ),
    }));
  }

  function handleDeleteRound(localId) {
    setForm((prev) => ({
      ...prev,
      rounds: prev.rounds.filter((r) => r.localId !== localId),
    }));
  }

  function handleMoveRound(index, direction) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= form.rounds.length) return;
    setForm((prev) => {
      const nextRounds = [...prev.rounds];
      const [moved] = nextRounds.splice(index, 1);
      nextRounds.splice(targetIndex, 0, moved);
      return { ...prev, rounds: nextRounds };
    });
  }

  function toggleRoundExtra(localId) {
    setExpandedRoundExtras((prev) => {
      const next = new Set(prev);
      if (next.has(localId)) next.delete(localId);
      else next.add(localId);
      return next;
    });
  }

  function buildSubmissionPayload() {
    const combinedLocation = formatLocationWithWorkMode(
      form.jobLocation,
      form.workMode
    );
    return {
      companyName: form.companyName,
      companyWebsite: form.companyWebsite,
      companyLogoUrl: form.companyLogoUrl,
      jobRole: form.jobRole,
      jobLocation: combinedLocation,
      employmentType: form.employmentType || null,
      applicationUrl: form.applicationUrl,
      applicationDate: form.applicationDate,
      applicationDeadline: form.applicationDeadline || null,
      applicationStatus: form.applicationStatus,
      jobDescription: form.jobDescription,
      roleOverview: form.roleOverview,
      responsibilities: form.responsibilitiesText,
      requiredQualifications: form.requiredQualificationsText,
      preferredQualifications: form.preferredQualificationsText,
      skills: form.skills,
      rounds: form.rounds
        .filter((r) => r.roundName.trim())
        .map((r) => ({
          roundName: r.roundName.trim(),
          roundType: r.roundType,
          description: r.description,
          topicsTested: r.topicsTestedText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          skillsEvaluated: r.skillsEvaluatedText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          expectedDifficulty: r.expectedDifficulty,
          scheduledAt: r.scheduledAt ? new Date(r.scheduledAt).toISOString() : null,
        })),
    };
  }

  async function handleSubmit(withAnalysis) {
    const combinedLocation = formatLocationWithWorkMode(
      form.jobLocation,
      form.workMode
    );
    const fieldErrors = validateCompanyApplicationFields({
      ...form,
      jobLocation: combinedLocation,
    });
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      jumpToSection("ca-sec-company");
      return;
    }

    const payload = buildSubmissionPayload();
    const localDuplicate = findDuplicateApplication(
      existingApplications,
      payload,
      currentEditingId
    );
    if (localDuplicate) {
      setDuplicateConflict({
        message: `An application for ${localDuplicate.companyName} — ${localDuplicate.jobRole} already exists.`,
        existingApplication: localDuplicate,
      });
      jumpToSection("ca-sec-company");
      return;
    }

    setDuplicateConflict(null);
    setPendingAction(withAnalysis ? "analyze" : "save");
    try {
      if (withAnalysis) {
        await onSaveAndAnalyze?.(payload);
      } else {
        await onSave?.(payload);
      }
    } catch (err) {
      if (err?.code === "DUPLICATE_APPLICATION") {
        setDuplicateConflict({
          message:
            err.message ||
            "A matching company application already exists.",
          existingApplication: err?.details?.existingApplication || null,
        });
        jumpToSection("ca-sec-company");
      }
    } finally {
      setPendingAction(null);
    }
  }

  const busy = isSaving || isAnalyzing;
  const selectablePriorities = TOPIC_PRIORITIES.filter(
    (p) => p.id !== "critical"
  );

  return (
    <Modal
      open
      onClose={busy ? undefined : onClose}
      size="xl"
      title={
        isEditing ? "Edit Company Application" : "Add New Company Application"
      }
      description={
        isEditing
          ? "Update position details, skills, or recruitment rounds. Saving updates the application without overwriting your existing roadmap."
          : "Complete the opportunity details below to track this role and generate an AI-assisted skill gap and preparation roadmap."
      }
      footer={
        <div className="pp-app-modal-footer">
          <span className="pp-app-modal-footer__status">
            {isAnalyzing
              ? "Analyzing job description and building your personalized roadmap..."
              : isSaving
                ? "Saving company application..."
                : "Fields marked with * are required."}
          </span>
          <div className="pp-app-modal-footer__actions">
            <Button variant="ghost" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button
              variant="outline"
              loading={isSaving && pendingAction === "save"}
              disabled={busy}
              onClick={() => handleSubmit(false)}
            >
              Save Application
            </Button>
            <Button
              variant="primary"
              loading={
                (isAnalyzing || isSaving) && pendingAction === "analyze"
              }
              disabled={busy}
              onClick={() => handleSubmit(true)}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>Save & Generate AI Analysis</span>
            </Button>
          </div>
        </div>
      }
    >
      <div className="pp-career-form">
        <nav
          className="pp-career-form__nav"
          aria-label="Application form sections"
        >
          {SECTION_LINKS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              className={`pp-career-form__nav-item ${
                activeSection === sec.id
                  ? "pp-career-form__nav-item--active"
                  : ""
              }`.trim()}
              onClick={() => jumpToSection(sec.id)}
            >
              {sec.label}
            </button>
          ))}
        </nav>

        {duplicateConflict ? (
          <div className="pp-app-duplicate-alert" role="alert">
            <div className="pp-app-duplicate-alert__copy">
              <strong>Duplicate application detected</strong>
              <p>{duplicateConflict.message}</p>
            </div>
            {duplicateConflict.existingApplication && onEditExisting ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  onEditExisting(duplicateConflict.existingApplication)
                }
              >
                Edit Existing Application
              </Button>
            ) : null}
          </div>
        ) : null}

        {/* Section 1: Company and Position Details */}
        <section
          id="ca-sec-company"
          ref={(el) => {
            sectionRefs.current["ca-sec-company"] = el;
          }}
          className="pp-career-section"
          aria-labelledby="ca-sec-company-title"
        >
          <div className="pp-career-section__head">
            <span className="pp-career-section__num" aria-hidden="true">
              01
            </span>
            <div>
              <h3 id="ca-sec-company-title" className="pp-career-section__title">
                Company and Position Details
              </h3>
              <p className="pp-career-section__desc">
                Core company, position, location, work mode, and hiring timeline details from the job posting.
              </p>
            </div>
          </div>

          <div className="pp-career-form__grid">
            <Input
              id="ca-company-name"
              label="Company Name"
              value={form.companyName}
              onChange={(e) => updateField("companyName", e.target.value)}
              error={errors.companyName}
              placeholder="e.g., Microsoft"
              required
            />
            <Input
              id="ca-job-role"
              label="Job Title / Position"
              value={form.jobRole}
              onChange={(e) => updateField("jobRole", e.target.value)}
              error={errors.jobRole}
              placeholder="e.g., Software Development Engineer"
              required
            />
            <Input
              id="ca-company-website"
              label="Company Website"
              type="url"
              value={form.companyWebsite}
              onChange={(e) => updateField("companyWebsite", e.target.value)}
              error={errors.companyWebsite}
              placeholder="https://careers.microsoft.com"
            />
            <Input
              id="ca-company-logo"
              label="Company Logo URL"
              type="url"
              value={form.companyLogoUrl}
              onChange={(e) => updateField("companyLogoUrl", e.target.value)}
              error={errors.companyLogoUrl}
              placeholder="https://example.com/logo.png"
            />
            <Input
              id="ca-job-location"
              label="Job Location"
              value={form.jobLocation}
              onChange={(e) => updateField("jobLocation", e.target.value)}
              error={errors.jobLocation}
              placeholder="e.g., Bengaluru, India"
            />
            <Select
              id="ca-work-mode"
              label="Work Mode"
              value={form.workMode}
              onChange={(e) => updateField("workMode", e.target.value)}
              options={[
                { value: "", label: "Select work mode" },
                ...WORK_MODES.map((m) => ({
                  value: m.id,
                  label: m.label,
                })),
              ]}
            />
            <Select
              id="ca-employment-type"
              label="Employment Type"
              value={form.employmentType}
              onChange={(e) => updateField("employmentType", e.target.value)}
              options={[
                { value: "", label: "Select employment type" },
                ...EMPLOYMENT_TYPES.map((t) => ({
                  value: t.id,
                  label: t.label,
                })),
              ]}
            />
            <Input
              id="ca-application-url"
              label="Job Posting URL"
              type="url"
              value={form.applicationUrl}
              onChange={(e) => updateField("applicationUrl", e.target.value)}
              error={errors.applicationUrl}
              placeholder="https://jobs.company.com/requisition/12345"
            />
            <Select
              id="ca-application-status"
              label="Application Status"
              value={form.applicationStatus}
              onChange={(e) => updateField("applicationStatus", e.target.value)}
              options={APPLICATION_STATUSES.map((s) => ({
                value: s.id,
                label: s.label,
              }))}
            />
            <Input
              id="ca-application-date"
              label="Application Date"
              type="date"
              value={form.applicationDate}
              onChange={(e) => updateField("applicationDate", e.target.value)}
            />
            <Input
              id="ca-application-deadline"
              label="Application Deadline"
              type="date"
              value={form.applicationDeadline}
              onChange={(e) => updateField("applicationDeadline", e.target.value)}
              error={errors.applicationDeadline}
            />
          </div>
        </section>

        {/* Section 2: Job Description and Qualifications */}
        <section
          id="ca-sec-jd"
          ref={(el) => {
            sectionRefs.current["ca-sec-jd"] = el;
          }}
          className="pp-career-section"
          aria-labelledby="ca-sec-jd-title"
        >
          <div className="pp-career-section__head pp-career-section__head--split">
            <div className="pp-career-section__head-left">
              <span className="pp-career-section__num" aria-hidden="true">
                02
              </span>
              <div>
                <h3 id="ca-sec-jd-title" className="pp-career-section__title">
                  Job Description and Qualifications
                </h3>
                <p className="pp-career-section__desc">
                  Paste the complete role posting or maintain structured responsibilities and qualifications manually.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              type="button"
              aria-expanded={showStructuredJdFields}
              onClick={() => setShowStructuredJdFields((prev) => !prev)}
            >
              {showStructuredJdFields
                ? "Hide manual breakdown"
                : "Edit overview & qualifications manually"}
            </Button>
          </div>

          <div className="pp-career-ai-callout" role="note">
            <Sparkles size={16} aria-hidden="true" />
            <div>
              <strong>PlacementPilot AI Analysis</strong>
              <p>
                Paste the full job description below. Using{" "}
                <em>Save &amp; Generate AI Analysis</em> extracts responsibilities,
                required vs. preferred qualifications, technical competencies, and
                maps skill gaps to your personalized preparation roadmap.
              </p>
            </div>
          </div>

          <Textarea
            id="ca-job-description"
            label="Complete Job Description"
            rows={8}
            value={form.jobDescription}
            onChange={(e) => updateField("jobDescription", e.target.value)}
            placeholder="Paste the complete responsibilities, minimum qualifications, preferred qualifications, and role summary from the official career page..."
            hint={
              form.jobDescription.length > 0
                ? `${form.jobDescription.length.toLocaleString()} characters pasted`
                : "Supports lengthy career-portal postings."
            }
          />

          {showStructuredJdFields ? (
            <div className="pp-career-manual-jd">
              <Textarea
                id="ca-role-overview"
                label="Role Overview (optional)"
                rows={2}
                value={form.roleOverview}
                onChange={(e) => updateField("roleOverview", e.target.value)}
                placeholder="Brief summary of the team, product area, and role scope..."
              />
              <Textarea
                id="ca-responsibilities"
                label="Key Responsibilities (one per line, optional)"
                rows={3}
                value={form.responsibilitiesText}
                onChange={(e) =>
                  updateField("responsibilitiesText", e.target.value)
                }
                placeholder="Design and maintain distributed backend services..."
              />
              <div className="pp-career-form__grid">
                <Textarea
                  id="ca-req-quals"
                  label="Required Qualifications (one per line, optional)"
                  rows={3}
                  value={form.requiredQualificationsText}
                  onChange={(e) =>
                    updateField("requiredQualificationsText", e.target.value)
                  }
                  placeholder="Bachelor's degree in Computer Science or equivalent experience..."
                />
                <Textarea
                  id="ca-pref-quals"
                  label="Preferred Qualifications (one per line, optional)"
                  rows={3}
                  value={form.preferredQualificationsText}
                  onChange={(e) =>
                    updateField("preferredQualificationsText", e.target.value)
                  }
                  placeholder="Experience with cloud platforms or CI/CD workflows..."
                />
              </div>
            </div>
          ) : null}
        </section>

        {/* Section 3: Skills and Technical Requirements */}
        <section
          id="ca-sec-skills"
          ref={(el) => {
            sectionRefs.current["ca-sec-skills"] = el;
          }}
          className="pp-career-section"
          aria-labelledby="ca-sec-skills-title"
        >
          <div className="pp-career-section__head">
            <span className="pp-career-section__num" aria-hidden="true">
              03
            </span>
            <div>
              <h3 id="ca-sec-skills-title" className="pp-career-section__title">
                Skills and Technical Requirements
              </h3>
              <p className="pp-career-section__desc">
                Add key skills manually or let AI analysis extract additional requirements from the job description.
              </p>
            </div>
          </div>

          <div className="pp-career-skill-composer">
            <div className="pp-app-skill-adder">
              <Input
                id="ca-new-skill-name"
                label="Skill Name"
                value={newSkillName}
                onChange={(e) => {
                  setNewSkillName(e.target.value);
                  if (skillInputError) setSkillInputError("");
                }}
                error={skillInputError}
                placeholder="e.g., Data Structures, SQL, System Design"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
              />
              <Select
                id="ca-new-skill-cat"
                label="Skill Category"
                value={newSkillCategory}
                onChange={(e) => setNewSkillCategory(e.target.value)}
                options={SKILL_CATEGORIES.map((c) => ({
                  value: c.id,
                  label: c.label,
                }))}
              />
              <Select
                id="ca-new-skill-type"
                label="Requirement Type"
                value={newSkillType}
                onChange={(e) => setNewSkillType(e.target.value)}
                options={[
                  { value: "required", label: "Required" },
                  { value: "preferred", label: "Preferred" },
                ]}
              />
              <Select
                id="ca-new-skill-prio"
                label="Priority"
                value={newSkillPriority}
                onChange={(e) => setNewSkillPriority(e.target.value)}
                options={selectablePriorities.map((p) => ({
                  value: p.id,
                  label: p.label,
                }))}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleAddSkill}
              >
                <Plus size={14} aria-hidden="true" />
                <span>Add Skill</span>
              </Button>
            </div>
          </div>

          {form.skills.length === 0 ? (
            <div className="pp-career-empty-box">
              No manual skills added yet. Add skills above, or click{" "}
              <strong>Save &amp; Generate AI Analysis</strong> to extract them from your job description.
            </div>
          ) : (
            <div className="pp-career-skills-table-wrap">
              <table className="pp-career-skills-table">
                <thead>
                  <tr>
                    <th scope="col">Skill Name</th>
                    <th scope="col">Category</th>
                    <th scope="col">Requirement</th>
                    <th scope="col">Priority</th>
                    <th scope="col" className="pp-career-skills-table__actions-col">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {form.skills.map((skill) => {
                    const isRowEditing = editingSkillId === skill.localId;
                    const prioMeta =
                      TOPIC_PRIORITY_MAP[skill.priority] ||
                      TOPIC_PRIORITY_MAP.medium;
                    return (
                      <tr key={skill.localId}>
                        {isRowEditing && skillDraft ? (
                          <>
                            <td>
                              <Input
                                aria-label={`Edit skill name for ${skill.skillName}`}
                                value={skillDraft.skillName}
                                onChange={(e) =>
                                  setSkillDraft((prev) => ({
                                    ...prev,
                                    skillName: e.target.value,
                                  }))
                                }
                              />
                            </td>
                            <td>
                              <Select
                                aria-label={`Edit category for ${skill.skillName}`}
                                value={skillDraft.category}
                                onChange={(e) =>
                                  setSkillDraft((prev) => ({
                                    ...prev,
                                    category: e.target.value,
                                  }))
                                }
                                options={SKILL_CATEGORIES.map((c) => ({
                                  value: c.id,
                                  label: c.label,
                                }))}
                              />
                            </td>
                            <td>
                              <Select
                                aria-label={`Edit requirement type for ${skill.skillName}`}
                                value={skillDraft.requirementType}
                                onChange={(e) =>
                                  setSkillDraft((prev) => ({
                                    ...prev,
                                    requirementType: e.target.value,
                                  }))
                                }
                                options={[
                                  { value: "required", label: "Required" },
                                  { value: "preferred", label: "Preferred" },
                                ]}
                              />
                            </td>
                            <td>
                              <Select
                                aria-label={`Edit priority for ${skill.skillName}`}
                                value={skillDraft.priority}
                                onChange={(e) =>
                                  setSkillDraft((prev) => ({
                                    ...prev,
                                    priority: e.target.value,
                                  }))
                                }
                                options={TOPIC_PRIORITIES.map((p) => ({
                                  value: p.id,
                                  label: p.label,
                                }))}
                              />
                            </td>
                            <td className="pp-career-skills-table__actions-cell">
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                aria-label={`Save skill ${skill.skillName}`}
                                onClick={() => handleSaveEditSkill(skill.localId)}
                              >
                                <Check size={14} aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                aria-label="Cancel skill edit"
                                onClick={() => {
                                  setEditingSkillId(null);
                                  setSkillDraft(null);
                                }}
                              >
                                <X size={14} aria-hidden="true" />
                              </Button>
                            </td>
                          </>
                        ) : (
                          <>
                            <td data-label="Skill Name">
                              <strong>{skill.skillName}</strong>
                            </td>
                            <td data-label="Category">
                              {SKILL_CATEGORY_LABELS[skill.category] ||
                                skill.category}
                            </td>
                            <td data-label="Requirement">
                              <Badge
                                variant={
                                  skill.requirementType === "preferred"
                                    ? "neutral"
                                    : "info"
                                }
                              >
                                {skill.requirementType === "preferred"
                                  ? "Preferred"
                                  : "Required"}
                              </Badge>
                            </td>
                            <td data-label="Priority">
                              <Badge variant={prioMeta.variant}>
                                {prioMeta.label}
                              </Badge>
                            </td>
                            <td
                              data-label="Actions"
                              className="pp-career-skills-table__actions-cell"
                            >
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                aria-label={`Edit skill ${skill.skillName}`}
                                title="Edit skill"
                                onClick={() => handleStartEditSkill(skill)}
                              >
                                <Edit3 size={14} aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                aria-label={`Remove skill ${skill.skillName}`}
                                title="Remove skill"
                                onClick={() => handleRemoveSkill(skill.localId)}
                              >
                                <Trash2 size={14} aria-hidden="true" />
                              </Button>
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Section 4: Recruitment and Selection Process */}
        <section
          id="ca-sec-rounds"
          ref={(el) => {
            sectionRefs.current["ca-sec-rounds"] = el;
          }}
          className="pp-career-section"
          aria-labelledby="ca-sec-rounds-title"
        >
          <div className="pp-career-section__head pp-career-section__head--split">
            <div className="pp-career-section__head-left">
              <span className="pp-career-section__num" aria-hidden="true">
                04
              </span>
              <div>
                <h3 id="ca-sec-rounds-title" className="pp-career-section__title">
                  Recruitment and Selection Process
                </h3>
                <p className="pp-career-section__desc">
                  Outline expected interview stages in sequence so your roadmap aligns to every hiring round.
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleAddRound}
            >
              <Plus size={14} aria-hidden="true" />
              <span>Add Round</span>
            </Button>
          </div>

          {form.rounds.length === 0 ? (
            <div className="pp-career-empty-box">
              <p>
                No recruitment rounds added yet. Typical corporate loop sequence:
              </p>
              <ul className="pp-career-example-list">
                {EXAMPLE_ROUND_SEQUENCE.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="pp-app-rounds-editor">
              {form.rounds.map((round, index) => {
                const showExtras = expandedRoundExtras.has(round.localId);
                return (
                  <div key={round.localId} className="pp-app-round-edit-card">
                    <div className="pp-app-round-edit-card__bar">
                      <span className="pp-app-round-edit-card__seq">
                        Round {index + 1}
                      </span>
                      <div className="pp-app-round-edit-card__controls">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={index === 0}
                          aria-label={`Move ${
                            round.roundName || `Round ${index + 1}`
                          } up`}
                          title="Move round up"
                          onClick={() => handleMoveRound(index, -1)}
                        >
                          <ArrowUp size={14} aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={index === form.rounds.length - 1}
                          aria-label={`Move ${
                            round.roundName || `Round ${index + 1}`
                          } down`}
                          title="Move round down"
                          onClick={() => handleMoveRound(index, 1)}
                        >
                          <ArrowDown size={14} aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${
                            round.roundName || `Round ${index + 1}`
                          }`}
                          title="Delete round"
                          onClick={() => handleDeleteRound(round.localId)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    <div className="pp-career-form__grid">
                      <Input
                        label="Round Name"
                        value={round.roundName}
                        onChange={(e) =>
                          handleUpdateRound(round.localId, {
                            roundName: e.target.value,
                          })
                        }
                        placeholder="e.g., Technical Interview – Round 1"
                      />
                      <Select
                        label="Round Type"
                        value={round.roundType}
                        onChange={(e) =>
                          handleUpdateRound(round.localId, {
                            roundType: e.target.value,
                          })
                        }
                        options={ROUND_TYPES.map((t) => ({
                          value: t.id,
                          label: t.label,
                        }))}
                      />
                    </div>

                    <Input
                      label="Preparation Topics (optional)"
                      value={round.topicsTestedText}
                      onChange={(e) =>
                        handleUpdateRound(round.localId, {
                          topicsTestedText: e.target.value,
                        })
                      }
                      placeholder="e.g., Arrays, Trees, DBMS, System Design"
                    />

                    <Textarea
                      label="Description"
                      rows={2}
                      value={round.description}
                      onChange={(e) =>
                        handleUpdateRound(round.localId, {
                          description: e.target.value,
                        })
                      }
                      placeholder="Round format, expected duration, or focus areas..."
                    />

                    <div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-expanded={showExtras}
                        onClick={() => toggleRoundExtra(round.localId)}
                      >
                        {showExtras
                          ? "Hide scheduling & evaluation options"
                          : "Add scheduled date, difficulty, or evaluated skills"}
                      </Button>
                    </div>

                    {showExtras ? (
                      <div className="pp-career-form__grid pp-career-form__grid--three">
                        <Select
                          label="Expected Difficulty"
                          value={round.expectedDifficulty}
                          onChange={(e) =>
                            handleUpdateRound(round.localId, {
                              expectedDifficulty: e.target.value,
                            })
                          }
                          options={DIFFICULTY_LEVELS.map((d) => ({
                            value: d,
                            label: DIFFICULTY_LABELS[d],
                          }))}
                        />
                        <Input
                          label="Scheduled Date & Time (optional)"
                          type="datetime-local"
                          value={round.scheduledAt}
                          onChange={(e) =>
                            handleUpdateRound(round.localId, {
                              scheduledAt: e.target.value,
                            })
                          }
                        />
                        <Input
                          label="Skills Evaluated (comma-separated)"
                          value={round.skillsEvaluatedText}
                          onChange={(e) =>
                            handleUpdateRound(round.localId, {
                              skillsEvaluatedText: e.target.value,
                            })
                          }
                          placeholder="e.g., Data Structures, SQL"
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
}

/**
 * Corporate career-portal style Add / Edit Company Application dialog.
 */
function ApplicationFormModal({
  open,
  onClose,
  initialData = null,
  existingApplications = [],
  onEditExisting,
  onSave,
  onSaveAndAnalyze,
  isSaving = false,
  isAnalyzing = false,
}) {
  if (!open) return null;

  const formKey = initialData?.application?.id || initialData?.id || "new";

  return (
    <ApplicationFormBody
      key={formKey}
      initialData={initialData}
      existingApplications={existingApplications}
      onEditExisting={onEditExisting}
      onClose={onClose}
      onSave={onSave}
      onSaveAndAnalyze={onSaveAndAnalyze}
      isSaving={isSaving}
      isAnalyzing={isAnalyzing}
    />
  );
}

export default ApplicationFormModal;
