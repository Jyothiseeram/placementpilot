import {
  CANONICAL_SKILL_TAXONOMY,
  matchCanonicalSkill,
} from "../shared/constants/companyApplications.js";
import { toAppError } from "../shared/errors.js";
import { getSupabase } from "../shared/supabaseRegistry.js";
import { isCorrectAptitudeAttempt, isEvaluatedAptitudeAttempt } from "./aptitudeService.js";

function matchesSkillText(text, skillName, canonicalEntry) {
  if (!text || typeof text !== "string") return false;
  const lower = text.toLowerCase();
  const normalizedSkill = String(skillName || "").trim().toLowerCase();

  if (normalizedSkill && normalizedSkill.length >= 2) {
    if (normalizedSkill === "java") {
      if (/\bjava\b(?!script)/i.test(lower)) return true;
    } else if (lower.includes(normalizedSkill)) {
      return true;
    }
  }

  if (canonicalEntry) {
    if (canonicalEntry.name && lower.includes(canonicalEntry.name.toLowerCase())) {
      return true;
    }
    for (const alias of canonicalEntry.aliases || []) {
      const a = alias.toLowerCase();
      if (a === "java") {
        if (/\bjava\b(?!script)/i.test(lower)) return true;
      } else if (a.length >= 3 && lower.includes(a)) {
        return true;
      }
    }
  }

  return false;
}

function extractQuestionTopicStrings(question) {
  const out = [];
  if (question.title) out.push(question.title);
  if (question.company_tag) out.push(question.company_tag);
  if (question.topic_pattern) out.push(question.topic_pattern);
  const opts = question.options;
  if (opts && typeof opts === "object" && !Array.isArray(opts)) {
    if (typeof opts.topic === "string") out.push(opts.topic);
    if (typeof opts.category === "string") out.push(opts.category);
    if (typeof opts.category_group === "string") out.push(opts.category_group);
    if (Array.isArray(opts.topics)) out.push(...opts.topics);
    if (Array.isArray(opts.topic_tags)) out.push(...opts.topic_tags);
    if (Array.isArray(opts.topicTags)) out.push(...opts.topicTags);
    if (Array.isArray(opts.concepts)) out.push(...opts.concepts);
    if (Array.isArray(opts.tags)) out.push(...opts.tags);
  }
  return out.filter((v) => typeof v === "string" && v.trim());
}

/**
 * Pure builder transforming raw PlacementPilot tables into a verified StudentEvidenceProfile.
 * Never fabricates completion, coding stats, or assessment accuracy.
 */
export function buildStudentEvidenceProfile({
  profile = null,
  preferences = null,
  roadmaps = [],
  roadmapItems = [],
  roadmapProgress = [],
  questions = [],
  attempts = [],
  dsaProgress = [],
  studyTasks = [],
  canonicalSkills = [],
  globalSkillProgress = [],
} = {}) {
  const safeRoadmaps = Array.isArray(roadmaps) ? roadmaps : [];
  const safeItems = Array.isArray(roadmapItems) ? roadmapItems : [];
  const safeProgress = Array.isArray(roadmapProgress) ? roadmapProgress : [];
  const safeQuestions = Array.isArray(questions) ? questions : [];
  const safeAttempts = Array.isArray(attempts) ? attempts : [];
  const safeDsaProgress = Array.isArray(dsaProgress) ? dsaProgress : [];
  const safeStudyTasks = Array.isArray(studyTasks) ? studyTasks : [];
  const safeCanonical = Array.isArray(canonicalSkills) ? canonicalSkills : [];
  const safeGlobalSkill = Array.isArray(globalSkillProgress) ? globalSkillProgress : [];

  const roadmapById = new Map(safeRoadmaps.map((r) => [r.id, r]));
  const progressByItemId = new Map(
    safeProgress.map((p) => [p.roadmap_item_id, p])
  );
  const questionById = new Map(safeQuestions.map((q) => [q.id, q]));
  const canonicalById = new Map(safeCanonical.map((c) => [c.id, c]));
  const canonicalBySlug = new Map(safeCanonical.map((c) => [c.slug, c]));

  const globalSkillBySlug = new Map();
  for (const row of safeGlobalSkill) {
    const c = canonicalById.get(row.canonical_skill_id);
    if (c?.slug) {
      globalSkillBySlug.set(c.slug, row);
    }
  }

  // 1. Roadmaps evidence (shared Aptitude & Technical preparation topics)
  const roadmapEntries = safeItems.map((item) => {
    const prog = progressByItemId.get(item.id);
    const parentRoadmap = roadmapById.get(item.roadmap_id);
    const roadmapDomain = parentRoadmap?.domain || item.domain || null;
    const topicSlug = item.slug || item.id;
    let directTopicUrl = null;
    if (roadmapDomain === "aptitude" && item.slug) {
      directTopicUrl = `/app/practice/aptitude/topics/${item.slug}`;
    } else if (roadmapDomain === "technical" && item.slug) {
      directTopicUrl = `/app/interview/technical/topics/${item.slug}`;
    }

    return {
      id: item.id,
      roadmapId: item.roadmap_id,
      roadmapSlug: parentRoadmap?.slug || null,
      roadmapTitle: parentRoadmap?.title || "Preparation Track",
      roadmapDomain,
      slug: topicSlug,
      category: item.category || null,
      canonicalSkillId: item.canonical_skill_id || null,
      directTopicUrl,
      title: item.title,
      description: item.description || "",
      domain: item.domain,
      difficulty: item.difficulty,
      status: prog?.status || "not_started",
      completedAt: prog?.completed_at || null,
      updatedAt: prog?.updated_at || null,
    };
  });

  // 2. Coding practice evidence (strictly separate solved vs unverified drafts)
  const codingQuestions = safeQuestions.filter((q) => q.domain === "coding");
  const codingAttempts = safeAttempts.filter(
    (a) => questionById.get(a.question_id)?.domain === "coding"
  );
  const solvedCodingIds = new Set(
    codingAttempts.filter((a) => a.status === "solved").map((a) => a.question_id)
  );
  const attemptedCodingIds = new Set(
    codingAttempts.map((a) => a.question_id)
  );

  let hasDsaTrackerActivity = false;
  for (const row of safeDsaProgress) {
    if (questionById.get(row.question_id)?.domain !== "coding") continue;
    if (row.tracker_status === "solved") {
      solvedCodingIds.add(row.question_id);
      attemptedCodingIds.add(row.question_id);
      hasDsaTrackerActivity = true;
    } else if (
      row.tracker_status === "in_progress" ||
      row.tracker_status === "review"
    ) {
      attemptedCodingIds.add(row.question_id);
      hasDsaTrackerActivity = true;
    }
  }

  // 3. Aptitude / Assessment evidence (strictly evaluated attempts)
  const aptitudeQuestions = safeQuestions.filter((q) => q.domain === "aptitude");
  const aptitudeAttempts = safeAttempts.filter((a) => {
    const q = questionById.get(a.question_id);
    return q?.domain === "aptitude" && isEvaluatedAptitudeAttempt(a);
  });
  const correctAptitudeCount = aptitudeAttempts.filter(isCorrectAptitudeAttempt).length;

  // 4. Technical, System Design & HR Interview evidence
  const interviewDomains = new Set(["technical", "system-design", "hr"]);
  const interviewQuestions = safeQuestions.filter((q) =>
    interviewDomains.has(q.domain)
  );
  const interviewAttempts = safeAttempts.filter((a) =>
    interviewDomains.has(questionById.get(a.question_id)?.domain)
  );

  const activeOrCompletedStudyTasks = safeStudyTasks.filter(
    (t) => t.status === "completed" || t.status === "in_progress"
  );
  const studyPlannerCompletedCount = safeStudyTasks.filter(
    (t) => t.status === "completed"
  ).length;
  const studyPlannerInProgressCount = safeStudyTasks.filter(
    (t) => t.status === "in_progress"
  ).length;

  const hasRoadmapActivity = safeProgress.some((p) => p.status !== "not_started");
  const hasCodingActivity = codingAttempts.length > 0 || hasDsaTrackerActivity;
  const hasAssessmentActivity = aptitudeAttempts.length > 0;
  const hasInterviewActivity = interviewAttempts.length > 0;
  const hasStudyPlannerActivity = activeOrCompletedStudyTasks.length > 0;
  const hasGlobalSkillActivity = safeGlobalSkill.some(
    (s) => s.global_status !== "not_started"
  );

  const hasAnyEvidence =
    hasRoadmapActivity ||
    hasCodingActivity ||
    hasAssessmentActivity ||
    hasInterviewActivity ||
    hasStudyPlannerActivity ||
    hasGlobalSkillActivity;

  const sourcesAvailability = {
    profile: profile ? "available" : "empty",
    preferences: preferences ? "available" : "empty",
    roadmaps:
      roadmapEntries.length === 0
        ? "unavailable"
        : hasRoadmapActivity
          ? "available"
          : "empty",
    studyPlanner: hasStudyPlannerActivity ? "available" : "empty",
    codingPractice:
      codingQuestions.length === 0
        ? "unavailable"
        : hasCodingActivity
          ? "available"
          : "empty",
    assessments:
      aptitudeQuestions.length === 0
        ? "unavailable"
        : hasAssessmentActivity
          ? "available"
          : "empty",
    interviewPrep:
      interviewQuestions.length === 0
        ? "unavailable"
        : hasInterviewActivity
          ? "available"
          : "empty",
  };

  return {
    profile: profile
      ? {
          id: profile.id,
          fullName: profile.full_name,
          branch: profile.branch || null,
          collegeName: profile.college_name || null,
          graduationYear: profile.graduation_year || null,
        }
      : null,
    preferences: preferences
      ? {
          targetRole: preferences.target_role || null,
          preferredDomains: preferences.preferred_domains || [],
          dailyStudyMinutes: preferences.daily_study_minutes ?? null,
          onboardingCompleted: Boolean(preferences.onboarding_completed),
        }
      : null,
    canonicalBySlug,
    globalSkillBySlug,
    roadmapEntries,
    codingQuestions,
    codingAttempts,
    solvedCodingIds,
    attemptedCodingIds,
    aptitudeQuestions,
    aptitudeAttempts,
    interviewQuestions,
    interviewAttempts,
    studyTasks: safeStudyTasks,
    questionById,
    summary: {
      hasAnyEvidence,
      sourcesAvailability,
      roadmapCompletedCount: roadmapEntries.filter((r) => r.status === "completed").length,
      roadmapInProgressCount: roadmapEntries.filter((r) => r.status === "in_progress").length,
      studyPlannerCompletedCount,
      studyPlannerInProgressCount,
      codingSolvedCount: solvedCodingIds.size,
      codingAttemptedCount: attemptedCodingIds.size,
      codingSubmissionsCount: codingAttempts.length,
      assessmentAttemptCount: aptitudeAttempts.length,
      assessmentAccuracy:
        aptitudeAttempts.length > 0
          ? Math.round((correctAptitudeCount / aptitudeAttempts.length) * 100)
          : null,
      interviewReviewedCount: new Set(
        interviewAttempts
          .filter((a) => a.status === "reviewed" || a.status === "solved")
          .map((a) => a.question_id)
      ).size,
    },
  };
}

/**
 * Collects verified PlacementPilot evidence for a single skill across roadmaps,
 * coding practice, assessments, interview prep, and global skill progress.
 */
export function collectEvidenceForSkill(
  { skillName, canonicalSlug = null } = {},
  evidenceProfile
) {
  const canonicalEntry =
    (canonicalSlug &&
      CANONICAL_SKILL_TAXONOMY.find((c) => c.slug === canonicalSlug)) ||
    matchCanonicalSkill(skillName);

  const resolvedSlug = canonicalSlug || canonicalEntry?.slug || null;
  const globalRow = resolvedSlug
    ? evidenceProfile.globalSkillBySlug.get(resolvedSlug) || null
    : null;

  // Match roadmap items via canonical_skill_id first, then clean domain/category/topic mapping
  const canonicalRow = resolvedSlug
    ? evidenceProfile.canonicalBySlug?.get(resolvedSlug) || null
    : null;
  const canonicalId = canonicalRow?.id || null;

  const DSA_SUB_SLUGS = new Set([
    "arrays",
    "strings",
    "linked-lists",
    "stacks-queues",
    "trees",
    "graphs",
    "sorting-searching",
    "dynamic-programming",
  ]);
  const APTITUDE_SUB_SLUGS = new Set([
    "aptitude-reasoning",
    "quantitative-aptitude",
    "logical-reasoning",
    "verbal-ability",
  ]);

  const matchedRoadmaps = evidenceProfile.roadmapEntries.filter((entry) => {
    if (canonicalId && entry.canonicalSkillId === canonicalId) {
      return true;
    }
    if (
      resolvedSlug === "dsa" &&
      entry.category === "Data Structures and Algorithms"
    ) {
      return true;
    }
    if (
      resolvedSlug === "cpp" &&
      (entry.category === "Programming Fundamentals" ||
        entry.category === "Object-Oriented Programming")
    ) {
      return true;
    }
    if (
      resolvedSlug === "aptitude-reasoning" &&
      (entry.roadmapDomain === "aptitude" || entry.domain === "aptitude")
    ) {
      return true;
    }
    if (
      APTITUDE_SUB_SLUGS.has(resolvedSlug) &&
      entry.category &&
      canonicalEntry?.name &&
      entry.category.toLowerCase() === canonicalEntry.name.toLowerCase()
    ) {
      return true;
    }
    if (
      DSA_SUB_SLUGS.has(resolvedSlug) &&
      entry.category === "Data Structures and Algorithms" &&
      matchesSkillText(entry.title, skillName, canonicalEntry)
    ) {
      return true;
    }
    return (
      matchesSkillText(entry.title, skillName, canonicalEntry) ||
      matchesSkillText(entry.description, skillName, canonicalEntry)
    );
  });
  const completedRoadmaps = matchedRoadmaps.filter(
    (r) => r.status === "completed"
  );
  const inProgressRoadmaps = matchedRoadmaps.filter(
    (r) => r.status === "in_progress"
  );

  // Match coding problems
  const matchedCodingQuestions = evidenceProfile.codingQuestions.filter((q) => {
    if (canonicalId && q.canonical_skill_id === canonicalId) {
      return true;
    }
    if (resolvedSlug === "dsa") {
      return true;
    }
    const topics = extractQuestionTopicStrings(q).join(" ");
    return (
      matchesSkillText(topics, skillName, canonicalEntry) ||
      matchesSkillText(q.prompt, skillName, canonicalEntry)
    );
  });
  const solvedCoding = matchedCodingQuestions.filter((q) =>
    evidenceProfile.solvedCodingIds.has(q.id)
  );
  const attemptedOnlyCoding = matchedCodingQuestions.filter(
    (q) =>
      !evidenceProfile.solvedCodingIds.has(q.id) &&
      evidenceProfile.attemptedCodingIds.has(q.id)
  );

  // Match aptitude/assessment questions
  const matchedAptitudeQuestions = evidenceProfile.aptitudeQuestions.filter((q) => {
    const topics = extractQuestionTopicStrings(q).join(" ");
    return (
      matchesSkillText(topics, skillName, canonicalEntry) ||
      (resolvedSlug === "aptitude-reasoning" && q.domain === "aptitude")
    );
  });
  const matchedAptitudeQuestionIds = new Set(
    matchedAptitudeQuestions.map((q) => q.id)
  );
  const matchedAptitudeAttempts = evidenceProfile.aptitudeAttempts.filter((a) =>
    matchedAptitudeQuestionIds.has(a.question_id)
  );
  const correctAptitudeAttempts = matchedAptitudeAttempts.filter(
    isCorrectAptitudeAttempt
  );
  const incorrectAptitudeAttempts = matchedAptitudeAttempts.filter(
    (a) => !isCorrectAptitudeAttempt(a)
  );

  // Match interview / technical questions
  const matchedInterviewQuestions = evidenceProfile.interviewQuestions.filter((q) => {
    if (canonicalId && q.canonical_skill_id === canonicalId) {
      return true;
    }
    const topics = extractQuestionTopicStrings(q).join(" ");
    return matchesSkillText(topics, skillName, canonicalEntry);
  });
  const matchedInterviewIds = new Set(matchedInterviewQuestions.map((q) => q.id));
  const matchedInterviewAttempts = evidenceProfile.interviewAttempts.filter((a) =>
    matchedInterviewIds.has(a.question_id)
  );
  const reviewedInterviewIds = new Set(
    matchedInterviewAttempts
      .filter((a) => a.status === "reviewed" || a.status === "solved")
      .map((a) => a.question_id)
  );
  const attemptedOnlyInterviewIds = new Set(
    matchedInterviewAttempts
      .filter((a) => !reviewedInterviewIds.has(a.question_id))
      .map((a) => a.question_id)
  );

  const matchedStudyTasks = (evidenceProfile.studyTasks || []).filter(
    (t) =>
      (t.status === "completed" || t.status === "in_progress") &&
      (matchesSkillText(t.title, skillName, canonicalEntry) ||
        matchesSkillText(t.description, skillName, canonicalEntry))
  );
  const completedStudyTasks = matchedStudyTasks.filter(
    (t) => t.status === "completed"
  );
  const inProgressStudyTasks = matchedStudyTasks.filter(
    (t) => t.status === "in_progress"
  );

  const hasPlatformContentForSkill =
    matchedRoadmaps.length > 0 ||
    matchedCodingQuestions.length > 0 ||
    matchedAptitudeQuestions.length > 0 ||
    matchedInterviewQuestions.length > 0;

  return {
    canonicalEntry,
    canonicalSlug: resolvedSlug,
    globalRow,
    hasPlatformContentForSkill,
    matchedRoadmaps,
    completedRoadmaps,
    inProgressRoadmaps,
    matchedStudyTasks,
    completedStudyTasks,
    inProgressStudyTasks,
    matchedCodingQuestions,
    solvedCoding,
    attemptedOnlyCoding,
    matchedAptitudeQuestions,
    matchedAptitudeAttempts,
    correctAptitudeAttempts,
    incorrectAptitudeAttempts,
    matchedInterviewQuestions,
    reviewedInterviewCount: reviewedInterviewIds.size,
    attemptedInterviewCount: attemptedOnlyInterviewIds.size,
  };
}

/**
 * Fetches all real PlacementPilot student profile, roadmap, coding, aptitude,
 * interview, and global canonical skill records for the authenticated user.
 */
export async function fetchStudentEvidenceProfile(userId) {
  const supabase = getSupabase();

  const [
    profileRes,
    prefsRes,
    roadmapsRes,
    roadmapItemsRes,
    roadmapProgressRes,
    questionsRes,
    attemptsRes,
    dsaProgressRes,
    studyTasksRes,
    canonicalRes,
    globalSkillRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, branch, college_name, graduation_year")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("student_preferences")
      .select(
        "user_id, target_role, preferred_domains, daily_study_minutes, onboarding_completed"
      )
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("roadmaps")
      .select("id, slug, title, domain, difficulty, is_published")
      .eq("is_published", true),
    supabase
      .from("roadmap_items")
      .select(
        "id, roadmap_id, slug, category, title, description, domain, difficulty, sort_order, canonical_skill_id"
      ),
    supabase
      .from("student_roadmap_progress")
      .select("id, roadmap_id, roadmap_item_id, status, completed_at, updated_at")
      .eq("user_id", userId),
    supabase
      .from("questions")
      .select(
        "id, slug, title, prompt, domain, difficulty, company_tag, topic_pattern, collection_slug, options, is_published, roadmap_item_id, canonical_skill_id"
      )
      .eq("is_published", true),
    supabase
      .from("practice_attempts")
      .select(
        "id, question_id, status, score, is_correct, evaluated_at, time_spent_seconds, created_at, updated_at"
      )
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("dsa_problem_progress")
      .select("id, question_id, tracker_status, attempt_date, solved_at, updated_at")
      .eq("user_id", userId),
    supabase
      .from("study_tasks")
      .select(
        "id, title, description, category, status, actual_duration_minutes, completed_at, updated_at"
      )
      .eq("user_id", userId),
    supabase
      .from("canonical_skills")
      .select("id, slug, name, category, aliases, default_domain"),
    supabase
      .from("student_skill_progress")
      .select("id, canonical_skill_id, global_status, evidence_score, evidence_summary, last_synced_at")
      .eq("user_id", userId),
  ]);

  const firstError = [
    profileRes.error,
    prefsRes.error,
    roadmapsRes.error,
    roadmapItemsRes.error,
    roadmapProgressRes.error,
    questionsRes.error,
    attemptsRes.error,
    dsaProgressRes.error,
    studyTasksRes.error,
    canonicalRes.error,
    globalSkillRes.error,
  ].filter(Boolean)[0];

  if (firstError) {
    throw toAppError(firstError, "Unable to inspect student learning history.");
  }

  return buildStudentEvidenceProfile({
    profile: profileRes.data ?? null,
    preferences: prefsRes.data ?? null,
    roadmaps: roadmapsRes.data ?? [],
    roadmapItems: roadmapItemsRes.data ?? [],
    roadmapProgress: roadmapProgressRes.data ?? [],
    questions: questionsRes.data ?? [],
    attempts: attemptsRes.data ?? [],
    dsaProgress: dsaProgressRes.data ?? [],
    studyTasks: studyTasksRes.data ?? [],
    canonicalSkills: canonicalRes.data ?? [],
    globalSkillProgress: globalSkillRes.data ?? [],
  });
}
