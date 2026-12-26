import { collectEvidenceForSkill } from "./studentEvidenceService.js";

/**
 * Classifies one application skill against actual PlacementPilot learning evidence.
 * Strictly implements the 5 required statuses:
 * - covered
 * - partially_mastered
 * - needs_revision
 * - new
 * - unknown
 *
 * Never fabricates proficiency or treats unverified drafts as mastery.
 */
export function evaluateSkillGap(skill, evidenceProfile) {
  const ev = collectEvidenceForSkill(
    {
      skillName: skill.skillName || skill.skill_name,
      canonicalSlug: skill.canonicalSlug || skill.canonical_slug || null,
    },
    evidenceProfile
  );

  const sources = [];
  const summaryParts = [];

  const totalRoadmapCount = ev.matchedRoadmaps.length;
  const completedRoadmapCount = ev.completedRoadmaps.length;
  const inProgressRoadmapCount = ev.inProgressRoadmaps.length;
  const allMatchedTopicsCompleted =
    totalRoadmapCount > 0 && completedRoadmapCount === totalRoadmapCount;
  const someMatchedTopicsCompleted =
    completedRoadmapCount > 0 && completedRoadmapCount < totalRoadmapCount;
  const solvedCodingCount = ev.solvedCoding.length;
  const attemptedCodingCount = ev.attemptedOnlyCoding.length;
  const aptAttemptCount = ev.matchedAptitudeAttempts.length;
  const aptCorrectCount = ev.correctAptitudeAttempts.length;
  const aptIncorrectCount = ev.incorrectAptitudeAttempts.length;
  const aptAccuracy =
    aptAttemptCount > 0
      ? Math.round((aptCorrectCount / aptAttemptCount) * 100)
      : null;
  const reviewedInterviewCount = ev.reviewedInterviewCount;
  const attemptedInterviewCount = ev.attemptedInterviewCount;
  const completedStudyCount = ev.completedStudyTasks?.length || 0;
  const inProgressStudyCount = ev.inProgressStudyTasks?.length || 0;
  const globalStatus = ev.globalRow?.global_status || null;
  const globalScore = ev.globalRow?.evidence_score ?? null;

  const isMapped = Boolean(
    ev.canonicalEntry ||
      totalRoadmapCount > 0 ||
      ev.matchedCodingQuestions.length > 0 ||
      ev.matchedAptitudeQuestions.length > 0 ||
      ev.matchedInterviewQuestions.length > 0
  );

  if (completedRoadmapCount > 0 || inProgressRoadmapCount > 0) {
    sources.push("learning_roadmaps");
    summaryParts.push(
      `${completedRoadmapCount}/${totalRoadmapCount} topic(s) completed${
        inProgressRoadmapCount > 0
          ? `, ${inProgressRoadmapCount} in progress`
          : ""
      }`
    );
  }

  if (solvedCodingCount > 0 || attemptedCodingCount > 0) {
    sources.push("coding_practice");
    summaryParts.push(
      `${solvedCodingCount} coding problem(s) solved${
        attemptedCodingCount > 0
          ? `, ${attemptedCodingCount} unverified draft(s)`
          : ""
      }`
    );
  }

  if (aptAttemptCount > 0) {
    sources.push("assessments");
    summaryParts.push(
      `${aptCorrectCount}/${aptAttemptCount} assessment attempt(s) correct (${aptAccuracy}%)`
    );
  }

  if (reviewedInterviewCount > 0 || attemptedInterviewCount > 0) {
    sources.push("interview_prep");
    summaryParts.push(
      `${reviewedInterviewCount} interview question(s) reviewed${
        attemptedInterviewCount > 0
          ? `, ${attemptedInterviewCount} drafted`
          : ""
      }`
    );
  }

  if (completedStudyCount > 0 || inProgressStudyCount > 0) {
    sources.push("study_planner");
    summaryParts.push(
      `${completedStudyCount} study task(s) completed${
        inProgressStudyCount > 0 ? `, ${inProgressStudyCount} in progress` : ""
      }`
    );
  }

  if (globalStatus && globalStatus !== "not_started") {
    sources.push("global_skill_progress");
    if (summaryParts.length === 0) {
      summaryParts.push(`Global progress status: ${globalStatus}`);
    }
  }

  // Compute proficiency score ONLY when verified evidence supports it
  let proficiencyScore = null;
  if (aptAccuracy !== null) {
    proficiencyScore = aptAccuracy;
  } else if (solvedCodingCount > 0 && ev.matchedCodingQuestions.length > 0) {
    proficiencyScore = Math.min(
      100,
      Math.round(
        (solvedCodingCount / Math.min(ev.matchedCodingQuestions.length, 4)) * 100
      )
    );
  } else if (globalScore !== null && globalStatus !== "not_started") {
    proficiencyScore = globalScore;
  }

  const hasStrongEvidence =
    allMatchedTopicsCompleted ||
    solvedCodingCount >= 2 ||
    reviewedInterviewCount >= 2 ||
    (aptAttemptCount >= 2 && aptAccuracy >= 70) ||
    (totalRoadmapCount === 0 && globalStatus === "covered");

  const hasWeakAssessmentSignal =
    (aptAttemptCount > 0 && aptAccuracy < 60) ||
    aptIncorrectCount >= 2 ||
    globalStatus === "needs_revision";

  const hasPartialEvidence =
    someMatchedTopicsCompleted ||
    inProgressRoadmapCount > 0 ||
    solvedCodingCount === 1 ||
    attemptedCodingCount > 0 ||
    reviewedInterviewCount === 1 ||
    attemptedInterviewCount > 0 ||
    completedStudyCount > 0 ||
    inProgressStudyCount > 0 ||
    globalStatus === "in_progress" ||
    globalStatus === "covered";

  let learningStatus;
  let identifiedGap;
  let recommendedAction;

  const isCriticalRequirement =
    (skill.priority === "critical" || skill.requirementType === "required") &&
    ev.canonicalEntry?.category === "system_design";

  if (hasWeakAssessmentSignal) {
    learningStatus = "needs_revision";
    identifiedGap =
      aptAccuracy !== null && aptAccuracy < 60
        ? `Recent assessment accuracy is ${aptAccuracy}% (${aptIncorrectCount} incorrect attempt(s)).`
        : "Earlier completion detected, but weak or incomplete recent verification indicates revision is needed.";
    recommendedAction =
      "Run targeted revision on core concepts and retake practice questions to raise accuracy.";
  } else if (hasStrongEvidence) {
    // Distinguish global completion vs company-specific rigorous requirement
    if (
      isCriticalRequirement &&
      globalStatus === "covered" &&
      reviewedInterviewCount < 2
    ) {
      learningStatus = "partially_mastered";
      identifiedGap =
        "Global fundamentals completed, but company-specific critical interview/system design depth needs verification.";
      recommendedAction =
        "Complete role-specific design scenarios and interview practice.";
    } else {
      learningStatus = "covered";
      identifiedGap = "None — verified learning evidence exists across PlacementPilot.";
      recommendedAction = "Optional quick interview revision before the round.";
    }
  } else if (hasPartialEvidence) {
    learningStatus = "partially_mastered";
    if (attemptedCodingCount > 0 && solvedCodingCount === 0) {
      identifiedGap =
        "Saved coding drafts exist, but no verified solved submission is recorded yet.";
      recommendedAction =
        "Complete and verify solutions instead of stopping at unverified drafts.";
    } else {
      identifiedGap =
        "Foundational progress started, but insufficient verified practice to confirm mastery.";
      recommendedAction =
        "Complete remaining milestones and solve additional medium/hard practice problems.";
    }
  } else if (!evidenceProfile.summary.hasAnyEvidence || !isMapped) {
    learningStatus = "unknown";
    identifiedGap = !isMapped
      ? "Unmapped requirement — no matching preparation topic exists in PlacementPilot's current curriculum."
      : "No PlacementPilot learning, coding, or assessment history exists yet to evaluate proficiency.";
    recommendedAction = !isMapped
      ? "Track this requirement manually or review official documentation."
      : "Self-assess your readiness or start foundational study and log progress.";
  } else {
    learningStatus = "new";
    identifiedGap =
      "No completed roadmap topics, solved problems, or reviewed interview questions found for this skill.";
    recommendedAction = "Learn core concepts from fundamentals and complete guided practice.";
  }

  return {
    skillId: skill.id || null,
    skillName: skill.skillName || skill.skill_name,
    canonicalSlug: ev.canonicalSlug,
    isMapped,
    category: skill.category,
    requirementType: skill.requirementType || skill.requirement_type || "required",
    priority: skill.priority || "high",
    learningStatus,
    evidenceSummary:
      summaryParts.length > 0
        ? summaryParts.join(" · ")
        : learningStatus === "unknown"
          ? isMapped
            ? "No verified learning evidence recorded yet."
            : "Unmapped skill — no matching PlacementPilot preparation topic."
          : "No verified learning evidence recorded yet.",
    evidenceSource: sources.length > 0 ? sources.join(", ") : "none",
    proficiencyScore,
    identifiedGap,
    recommendedAction,
    matchedCodingQuestions: ev.matchedCodingQuestions.slice(0, 4),
    matchedInterviewQuestions: ev.matchedInterviewQuestions.slice(0, 4),
    matchedAptitudeQuestions: ev.matchedAptitudeQuestions.slice(0, 4),
    matchedRoadmaps: ev.matchedRoadmaps.slice(0, 10),
  };
}

/**
 * Evaluates all required & preferred skills for an application against the student's profile.
 */
export function evaluateApplicationSkillGaps(skills = [], evidenceProfile) {
  return (Array.isArray(skills) ? skills : []).map((skill) =>
    evaluateSkillGap(skill, evidenceProfile)
  );
}
