import {
  ROADMAP_PHASES,
  TOPIC_PRIORITY_MAP,
  matchCanonicalSkill,
} from "../shared/constants/companyApplications.js";
import { resolveRoadmapTopicMapping } from "../shared/constants/roadmapMappings.js";

function priorityWeight(priority) {
  return TOPIC_PRIORITY_MAP[priority]?.weight ?? 2;
}

function buildInternalResourcesForTopic(skill, assessment) {
  const resources = [];
  const seenUrls = new Set();

  const pushResource = (title, url, type) => {
    if (!title || !url || seenUrls.has(url)) return;
    seenUrls.add(url);
    resources.push({
      resourceTitle: title,
      resourceUrl: url,
      resourceType: type,
    });
  };

  for (const rm of (assessment.matchedRoadmaps || []).slice(0, 5)) {
    const url =
      rm.directTopicUrl ||
      (rm.roadmapDomain === "aptitude" && rm.slug
        ? `/app/practice/aptitude/topics/${rm.slug}`
        : rm.roadmapDomain === "technical" && rm.slug
          ? `/app/interview/technical/topics/${rm.slug}`
          : null);
    if (url) {
      pushResource(
        `${rm.roadmapDomain === "aptitude" ? "Aptitude" : "Technical"} Topic: ${rm.title}`,
        url,
        rm.roadmapDomain === "aptitude" ? "aptitude_practice" : "interview_prep"
      );
    }
  }

  for (const q of (assessment.matchedCodingQuestions || []).slice(0, 2)) {
    if (q.slug) {
      pushResource(
        `Coding Problem: ${q.title}`,
        `/app/practice/coding/${q.slug}`,
        "coding_practice"
      );
    }
  }

  for (const q of (assessment.matchedInterviewQuestions || []).slice(0, 2)) {
    if (q.slug) {
      pushResource(
        `Technical Question: ${q.title}`,
        `/app/interview/technical/${q.slug}`,
        "interview_prep"
      );
    }
  }

  for (const q of (assessment.matchedAptitudeQuestions || []).slice(0, 2)) {
    if (q.slug) {
      pushResource(
        `Aptitude Practice: ${q.title}`,
        `/app/practice/aptitude/${q.slug}`,
        "aptitude_practice"
      );
    }
  }

  const canonical = matchCanonicalSkill(skill.skillName || skill.skill_name);
  if (
    resources.length === 0 &&
    assessment.isMapped !== false &&
    canonical?.internalRoute &&
    !canonical.internalRoute.startsWith("/app/roadmaps")
  ) {
    pushResource(
      `PlacementPilot ${canonical.internalLabel}`,
      canonical.internalRoute,
      "internal_module"
    );
  }

  return resources;
}

function buildPracticeQuestionsList(assessment) {
  const items = [];
  for (const q of (assessment.matchedCodingQuestions || []).slice(0, 3)) {
    items.push({
      title: q.title,
      domain: "coding",
      difficulty: q.difficulty || "medium",
      to: q.slug ? `/app/practice/coding/${q.slug}` : "/app/practice/coding",
    });
  }
  for (const q of (assessment.matchedInterviewQuestions || []).slice(0, 3)) {
    items.push({
      title: q.title,
      domain: q.domain || "technical",
      difficulty: q.difficulty || "medium",
      to: q.slug
        ? `/app/interview/technical/${q.slug}`
        : "/app/interview/technical",
    });
  }
  for (const q of (assessment.matchedAptitudeQuestions || []).slice(0, 2)) {
    items.push({
      title: q.title,
      domain: "aptitude",
      difficulty: q.difficulty || "easy",
      to: q.slug ? `/app/practice/aptitude/${q.slug}` : "/app/practice/aptitude",
    });
  }
  return items;
}

function estimateTopicMinutes(learningStatus, priority, requirementType) {
  if (learningStatus === "covered") {
    return priority === "critical" ? 25 : 15;
  }
  if (learningStatus === "needs_revision") {
    return priority === "critical" ? 60 : 45;
  }
  if (learningStatus === "partially_mastered") {
    return priority === "critical" ? 90 : 60;
  }
  if (learningStatus === "unknown") {
    return 60;
  }
  const base = requirementType === "preferred" ? 60 : 90;
  return priority === "critical" ? base + 30 : base;
}

/**
 * Generates an adaptive, personalized 6-phase preparation roadmap structure for a
 * single company application using the skill gap analysis and supplied selection rounds.
 *
 * Previously covered topics remain explicitly visible in Phase 1 with lighter
 * optional revision workload.
 */
export function generatePersonalizedRoadmapPlan({
  application,
  skills = [],
  assessments = [],
  rounds = [],
  roundSkills = [],
  existingRoadmap = null,
  dbMappings = [],
  roadmapItems = [],
} = {}) {
  const assessmentBySkillKey = new Map();
  for (const a of assessments) {
    if (a.skillId) assessmentBySkillKey.set(a.skillId, a);
    if (a.skillName) {
      assessmentBySkillKey.set(a.skillName.toLowerCase(), a);
    }
  }

  const roundById = new Map(rounds.map((r) => [r.id, r]));
  const roundsForSkillId = new Map();
  const skillsForRoundId = new Map();

  for (const link of roundSkills) {
    const r = roundById.get(link.roundId || link.round_id);
    if (!r) continue;
    const sId = link.skillId || link.skill_id;
    const rId = r.id;
    if (!roundsForSkillId.has(sId)) roundsForSkillId.set(sId, []);
    roundsForSkillId.get(sId).push(r.roundName || r.round_name);

    if (!skillsForRoundId.has(rId)) skillsForRoundId.set(rId, []);
    skillsForRoundId.get(rId).push(sId);
  }

  // Index existing topic progress & notes by canonical skill or normalized topic name for regeneration preservation
  const existingTopicByKey = new Map();
  if (existingRoadmap?.modules) {
    for (const mod of existingRoadmap.modules) {
      for (const topic of mod.topics || []) {
        if (topic.canonicalSkillId) {
          const exactCanonicalKey = `canonical:${topic.canonicalSkillId}:${mod.phaseKey}`;
          existingTopicByKey.set(exactCanonicalKey, topic);
          const crossPhaseCanonicalKey = `canonical:${topic.canonicalSkillId}`;
          if (!existingTopicByKey.has(crossPhaseCanonicalKey)) {
            existingTopicByKey.set(crossPhaseCanonicalKey, topic);
          }
        }
        const normalizedName = String(topic.topicName || "").trim().toLowerCase();
        const phaseNameKey = `name:${normalizedName}:${mod.phaseKey}`;
        existingTopicByKey.set(phaseNameKey, topic);
        const fallbackKey = `name:${normalizedName}`;
        if (!existingTopicByKey.has(fallbackKey)) {
          existingTopicByKey.set(fallbackKey, topic);
        }
      }
    }
  }

  const sortedSkills = (Array.isArray(skills) ? skills : []).slice().sort((a, b) => {
    const reqDiff =
      (a.requirementType === "required" ? 0 : 1) -
      (b.requirementType === "required" ? 0 : 1);
    if (reqDiff !== 0) return reqDiff;
    return priorityWeight(b.priority) - priorityWeight(a.priority);
  });

  const phaseBuckets = {
    existing_knowledge: [],
    revision: [],
    skill_gap_learning: [],
    advanced_practice: [],
    selection_round_prep: [],
    final_assessment: [],
  };

  for (const skill of sortedSkills) {
    const skillName = skill.skillName || skill.skill_name;
    const assessment =
      assessmentBySkillKey.get(skill.id) ||
      assessmentBySkillKey.get(skillName.toLowerCase()) ||
      {};
    const learningStatus = assessment.learningStatus || "unknown";
    const priority = skill.priority || "medium";
    const requirementType = skill.requirementType || skill.requirement_type || "required";
    const relatedRounds =
      (skill.id && roundsForSkillId.get(skill.id)) ||
      skill.relevantRounds ||
      [];
    const competencies = Array.isArray(skill.technicalCompetencies)
      ? skill.technicalCompetencies
      : [];

    const mapping = resolveRoadmapTopicMapping({
      topicName: skillName,
      canonicalSkillId: skill.canonicalSkillId || skill.canonical_skill_id || null,
      canonicalSlug:
        skill.canonicalSlug ||
        assessment.canonicalSlug ||
        matchCanonicalSkill(skillName)?.slug ||
        null,
      skillCategory: skill.category || "",
      dbMappings,
      roadmapItems,
    });

    const matchedLinkedRoadmap = (assessment.matchedRoadmaps || []).find(
      (rm) =>
        (mapping.linkedRoadmapItemId && rm.id === mapping.linkedRoadmapItemId) ||
        (mapping.linkedTopicSlug && rm.slug === mapping.linkedTopicSlug)
    );
    const linkedCompleted = matchedLinkedRoadmap?.status === "completed";
    const linkedInProgress = matchedLinkedRoadmap?.status === "in_progress";

    const baseTopic = {
      skillId: skill.id || null,
      canonicalSkillId: skill.canonicalSkillId || skill.canonical_skill_id || null,
      topicName: skillName,
      categoryGroup: mapping.categoryGroup,
      difficulty: mapping.difficulty || "medium",
      linkedModule: mapping.linkedModule,
      linkedRoadmapItemId: mapping.linkedRoadmapItemId,
      linkedTopicSlug: mapping.linkedTopicSlug,
      description:
        assessment.recommendedAction ||
        skill.description ||
        `Prepare ${skillName} for ${application?.companyName || "this role"}.`,
      subtopics: competencies,
      learningStatus,
      priority,
      estimatedDurationMinutes: estimateTopicMinutes(
        learningStatus,
        priority,
        requirementType
      ),
      practiceQuestions: buildPracticeQuestionsList(assessment),
      assessmentCheckpoints: [
        learningStatus === "covered"
          ? `Quick 15-minute concept check for ${skillName}`
          : `Complete practice problems and self-check core ${skillName} concepts`,
      ],
      relatedRequirements: [
        `${requirementType === "preferred" ? "Preferred" : "Required"} skill: ${skillName}`,
      ],
      relatedRounds,
      resources: buildInternalResourcesForTopic(skill, assessment),
    };

    if (learningStatus === "covered") {
      phaseBuckets.existing_knowledge.push({
        ...baseTopic,
        completionStatus: linkedCompleted ? "completed" : "optional_revision",
        isCompleted: Boolean(linkedCompleted),
      });
    } else if (learningStatus === "needs_revision") {
      phaseBuckets.revision.push({
        ...baseTopic,
        completionStatus: linkedInProgress ? "in_progress" : "pending",
        isCompleted: false,
      });
    } else if (learningStatus === "partially_mastered") {
      phaseBuckets.advanced_practice.push({
        ...baseTopic,
        topicName: `${skillName} — Applied Practice`,
        completionStatus: linkedCompleted
          ? "completed"
          : linkedInProgress
            ? "in_progress"
            : "pending",
        isCompleted: Boolean(linkedCompleted),
      });
    } else {
      // 'new' or 'unknown'
      phaseBuckets.skill_gap_learning.push({
        ...baseTopic,
        completionStatus: linkedInProgress ? "in_progress" : "pending",
        isCompleted: false,
      });
    }
  }

  // Phase 5: Selection-Round Preparation (strictly mapped to student's supplied rounds)
  const sortedRounds = (Array.isArray(rounds) ? rounds : [])
    .slice()
    .sort((a, b) => (a.roundOrder ?? a.round_order ?? 1) - (b.roundOrder ?? b.round_order ?? 1));

  for (const round of sortedRounds) {
    const roundName = round.roundName || round.round_name;
    const mappedSkillIds = skillsForRoundId.get(round.id) || [];
    const mappedSkills = sortedSkills.filter((s) => mappedSkillIds.includes(s.id));
    const mappedNames = mappedSkills.map((s) => s.skillName || s.skill_name);

    const worstStatus = mappedSkills.some((s) => {
      const st = assessmentBySkillKey.get(s.id)?.learningStatus;
      return st === "new" || st === "needs_revision";
    })
      ? "new"
      : mappedSkills.some(
            (s) => assessmentBySkillKey.get(s.id)?.learningStatus === "partially_mastered"
          )
        ? "partially_mastered"
        : mappedSkills.length > 0 &&
            mappedSkills.every(
              (s) => assessmentBySkillKey.get(s.id)?.learningStatus === "covered"
            )
          ? "covered"
          : "unknown";

    phaseBuckets.selection_round_prep.push({
      skillId: null,
      canonicalSkillId: null,
      topicName: `${roundName} Preparation`,
      categoryGroup: "Interview Preparation",
      difficulty: round.expectedDifficulty || "medium",
      linkedModule:
        round.roundType === "online_assessment" ||
        round.roundType === "coding_assessment"
          ? "coding"
          : "interview",
      linkedRoadmapItemId: null,
      linkedTopicSlug: null,
      description:
        round.description ||
        `Simulated preparation and topic checklist for ${roundName} (${round.expectedDifficulty || "medium"} difficulty).`,
      subtopics:
        mappedNames.length > 0
          ? mappedNames
          : Array.isArray(round.topicsTested || round.topics_tested)
            ? round.topicsTested || round.topics_tested
            : ["Review round format and core role requirements"],
      learningStatus: worstStatus,
      completionStatus: worstStatus === "covered" ? "optional_revision" : "pending",
      priority:
        round.expectedDifficulty === "hard" ? "critical" : "high",
      estimatedDurationMinutes: 60,
      practiceQuestions: [],
      assessmentCheckpoints: [
        `Complete timed practice aligned with ${roundName}`,
      ],
      relatedRequirements: mappedNames.map((n) => `Evaluates ${n}`),
      relatedRounds: [roundName],
      resources: [
        {
          resourceTitle: "Technical & Interview Practice Hub",
          resourceUrl:
            round.roundType === "online_assessment" ||
            round.roundType === "coding_assessment"
              ? "/app/practice/coding"
              : "/app/interview/technical",
          resourceType:
            round.roundType === "online_assessment" ||
            round.roundType === "coding_assessment"
              ? "coding_practice"
              : "interview_prep",
        },
      ],
      isCompleted: false,
    });
  }

  // Phase 6: Final Assessment checkpoint (always include if any skills or rounds exist)
  if (sortedSkills.length > 0 || sortedRounds.length > 0) {
    phaseBuckets.final_assessment.push({
      skillId: null,
      canonicalSkillId: null,
      topicName: `${application?.companyName || "Company"} Readiness Review`,
      categoryGroup: "Company-Specific Preparation",
      difficulty: "medium",
      linkedModule: "company",
      linkedRoadmapItemId: null,
      linkedTopicSlug: null,
      description: `Verify skill gap closure, revise flagged topics, and review ${application?.jobRole || "role"} responsibilities before interviews.`,
      subtopics: [
        "Verify all critical skill gaps are closed",
        "Review project explanations and role alignment",
        "Timed problem-solving warm-up",
      ],
      learningStatus: sortedSkills.every(
        (s) => assessmentBySkillKey.get(s.id)?.learningStatus === "covered"
      )
        ? "covered"
        : "new",
      completionStatus: "pending",
      priority: "high",
      estimatedDurationMinutes: 45,
      practiceQuestions: [],
      assessmentCheckpoints: [
        "Confirm readiness across every scheduled selection round",
      ],
      relatedRequirements: (application?.responsibilities || []).slice(0, 3),
      relatedRounds: sortedRounds.map((r) => r.roundName || r.round_name),
      resources: [
        {
          resourceTitle: "PlacementPilot Dashboard Overview",
          resourceUrl: "/app/dashboard",
          resourceType: "internal_module",
        },
      ],
      isCompleted: false,
    });
  }

  const modules = [];
  let moduleSeq = 1;

  for (const phase of ROADMAP_PHASES) {
    const rawTopics = phaseBuckets[phase.key] || [];
    if (rawTopics.length === 0) continue;

    const maxPriority = rawTopics.reduce((best, t) => {
      return priorityWeight(t.priority) > priorityWeight(best)
        ? t.priority
        : best;
    }, "low");

    const topics = rawTopics.map((topic, idx) => {
      const normalizedName = topic.topicName.trim().toLowerCase();
      const prior =
        (topic.canonicalSkillId &&
          (existingTopicByKey.get(`canonical:${topic.canonicalSkillId}:${phase.key}`) ||
            existingTopicByKey.get(`canonical:${topic.canonicalSkillId}`))) ||
        existingTopicByKey.get(`name:${normalizedName}:${phase.key}`) ||
        existingTopicByKey.get(`name:${normalizedName}`) ||
        null;

      const preservedCompleted = Boolean(prior?.isCompleted || topic.isCompleted);
      return {
        ...topic,
        sequenceOrder: idx + 1,
        isCompleted: preservedCompleted,
        completionStatus: preservedCompleted
          ? "completed"
          : prior?.completionStatus === "in_progress"
            ? "in_progress"
            : topic.completionStatus,
        completedAt: preservedCompleted ? prior?.completedAt || null : null,
        revisionCompletedAt: prior?.revisionCompletedAt || null,
        studentNotes: prior?.studentNotes || "",
      };
    });

    modules.push({
      phaseKey: phase.key,
      title: phase.title,
      description: phase.description,
      sequenceOrder: moduleSeq++,
      priority: maxPriority,
      topics,
    });
  }

  return {
    modules,
    summary: {
      totalModules: modules.length,
      totalTopics: modules.reduce((s, m) => s + m.topics.length, 0),
      coveredTopics: modules.reduce(
        (s, m) =>
          s + m.topics.filter((t) => t.learningStatus === "covered").length,
        0
      ),
      revisionTopics: modules.reduce(
        (s, m) =>
          s +
          m.topics.filter((t) => t.learningStatus === "needs_revision").length,
        0
      ),
      newTopics: modules.reduce(
        (s, m) => s + m.topics.filter((t) => t.learningStatus === "new").length,
        0
      ),
    },
  };
}

/**
 * Compares an existing persisted roadmap with a newly generated roadmap plan
 * so the student can inspect added, removed, changed, and preserved topics
 * before confirming regeneration.
 */
export function computeRoadmapDiff(existingRoadmap, nextPlan) {
  const oldTopics = [];
  for (const mod of existingRoadmap?.modules || []) {
    for (const t of mod.topics || []) {
      oldTopics.push({ ...t, phaseKey: mod.phaseKey });
    }
  }

  const newTopics = [];
  for (const mod of nextPlan?.modules || []) {
    for (const t of mod.topics || []) {
      newTopics.push({ ...t, phaseKey: mod.phaseKey });
    }
  }

  const diffKey = (topic) => {
    if (topic.canonicalSkillId) return `canonical:${topic.canonicalSkillId}`;
    return `name:${String(topic.topicName || "")
      .replace(/\s+—\s+Applied Practice$/i, "")
      .trim()
      .toLowerCase()}`;
  };

  const oldByKey = new Map(oldTopics.map((t) => [diffKey(t), t]));
  const newByKey = new Map(newTopics.map((t) => [diffKey(t), t]));

  const added = [];
  const changed = [];
  const preservedCompleted = [];
  const removed = [];

  for (const [key, nextTopic] of newByKey.entries()) {
    const oldTopic = oldByKey.get(key);
    if (!oldTopic) {
      added.push({
        topicName: nextTopic.topicName,
        learningStatus: nextTopic.learningStatus,
        priority: nextTopic.priority,
      });
    } else {
      if (oldTopic.isCompleted) {
        preservedCompleted.push({
          topicName: nextTopic.topicName,
          completedAt: oldTopic.completedAt || null,
        });
      }
      if (
        oldTopic.learningStatus !== nextTopic.learningStatus ||
        oldTopic.priority !== nextTopic.priority
      ) {
        changed.push({
          topicName: nextTopic.topicName,
          previousStatus: oldTopic.learningStatus,
          nextStatus: nextTopic.learningStatus,
          previousPriority: oldTopic.priority,
          nextPriority: nextTopic.priority,
        });
      }
    }
  }

  for (const [key, oldTopic] of oldByKey.entries()) {
    if (!newByKey.has(key)) {
      removed.push({
        topicName: oldTopic.topicName,
        wasCompleted: Boolean(oldTopic.isCompleted),
        hadNotes: Boolean(oldTopic.studentNotes?.trim()),
      });
    }
  }

  return {
    hasExistingRoadmap: oldTopics.length > 0,
    added,
    removed,
    changed,
    preservedCompleted,
  };
}

/**
 * Applies validated Gemini roadmap enrichment onto a deterministic baseline plan
 * while strictly preserving canonicalSkillId, linkedRoadmapItemId, linkedTopicSlug,
 * linkedModule, categoryGroup, learningStatus, isCompleted, completedAt, and studentNotes.
 */
export function applyGeminiRoadmapEnrichment(plan, enrichment = null) {
  if (!plan || !Array.isArray(plan.modules)) {
    return plan;
  }

  if (!enrichment?.enriched) {
    return {
      ...plan,
      summary: {
        ...plan.summary,
        aiEnriched: false,
        provider: null,
        model: null,
        strategySummary: null,
        fallbackUsed: Boolean(enrichment?.fallbackUsed),
        fallbackReason: enrichment?.fallbackReason || null,
        notice: enrichment?.notice || null,
      },
    };
  }

  const enrichmentByTopicName = new Map();
  for (const item of enrichment.topicEnrichments || []) {
    if (!item || typeof item.topicName !== "string") continue;
    const key = item.topicName.trim().toLowerCase();
    if (key && !enrichmentByTopicName.has(key)) {
      enrichmentByTopicName.set(key, item);
    }
  }

  const modules = plan.modules.map((mod) => ({
    ...mod,
    topics: (mod.topics || []).map((topic) => {
      const key = String(topic.topicName || "").trim().toLowerCase();
      const extra = enrichmentByTopicName.get(key);
      if (!extra) return topic;

      const nextDescription =
        typeof extra.description === "string" && extra.description.trim()
          ? extra.description.trim()
          : topic.description;
      const nextSubtopics =
        Array.isArray(extra.subtopics) && extra.subtopics.length > 0
          ? extra.subtopics
          : topic.subtopics;
      const nextCheckpoints =
        Array.isArray(extra.assessmentCheckpoints) &&
        extra.assessmentCheckpoints.length > 0
          ? extra.assessmentCheckpoints
          : topic.assessmentCheckpoints;
      const nextMinutes =
        !topic.isCompleted &&
        Number.isFinite(extra.estimatedDurationMinutes) &&
        extra.estimatedDurationMinutes >= 10
          ? extra.estimatedDurationMinutes
          : topic.estimatedDurationMinutes;

      return {
        ...topic,
        description: nextDescription,
        subtopics: nextSubtopics,
        assessmentCheckpoints: nextCheckpoints,
        estimatedDurationMinutes: nextMinutes,
      };
    }),
  }));

  return {
    ...plan,
    modules,
    summary: {
      ...plan.summary,
      aiEnriched: true,
      provider: enrichment.provider || "gemini",
      model: enrichment.model || null,
      strategySummary: enrichment.strategySummary || null,
      fallbackUsed: false,
      fallbackReason: null,
      notice: null,
    },
  };
}
