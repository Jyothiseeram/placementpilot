import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_MAP,
  EMPLOYMENT_TYPE_LABELS,
  LEARNING_STATUS_MAP,
  PREPARATION_STATUS_MAP,
  ROUND_TYPE_LABELS,
  SKILL_CATEGORIES,
  SKILL_CATEGORY_LABELS,
  TOPIC_PRIORITY_MAP,
  findDuplicateApplication,
  matchCanonicalSkill,
} from "../shared/constants/companyApplications.js";
import {
  ROADMAP_SKILL_CATEGORIES,
  buildModuleNavigationUrl,
  resolveRoadmapTopicMapping,
} from "../shared/constants/roadmapMappings.js";
import { DIFFICULTY_LABELS } from "../shared/constants/difficulty.js";
import { AppError, toAppError } from "../shared/errors.js";
import { isSessionExpired } from "../shared/services/authService.js";
import { getSupabase, hasSupabaseClient } from "../shared/supabaseRegistry.js";
import {
  ensureSupabaseConfigured,
  getSupabaseConfigError,
  isSupabaseConfigured,
} from "./supabase.js";
import { calculateCompletionRate } from "../shared/utils/score.js";
import {
  isValidHttpUrl,
  validateCompanyApplicationFields,
} from "../shared/utils/validators.js";
import {
  analyzeJobApplicationWithProvider,
  enrichApplicationPreparationWithProvider,
} from "./aiAnalysisProvider.js";
import {
  applyGeminiRoadmapEnrichment,
  computeRoadmapDiff,
  generatePersonalizedRoadmapPlan,
} from "./applicationRoadmapGenerator.js";
import {
  recordRoadmapProgressEvent,
  syncGlobalProgressAcrossApplications,
} from "./progressSyncService.js";
import { evaluateApplicationSkillGaps } from "./skillGapService.js";
import { fetchStudentEvidenceProfile } from "./studentEvidenceService.js";

const VALID_APP_STATUSES = new Set([
  ...APPLICATION_STATUSES.map((s) => s.id),
  "in_progress",
]);
const TERMINAL_APP_STATUSES = new Set(["rejected", "withdrawn"]);
const VALID_SKILL_CATEGORIES = new Set(SKILL_CATEGORIES.map((c) => c.id));

const APPLICATION_COLUMNS =
  "id, user_id, company_name, company_website, company_logo_url, job_role, job_location, employment_type, job_description, role_overview, responsibilities, required_qualifications, preferred_qualifications, application_url, application_date, application_deadline, application_status, analysis_status, analysis_ambiguities, analysis_metadata, last_analyzed_at, created_at, updated_at";

const IN_QUERY_CHUNK_SIZE = 50;
const inFlightListRequests = new Map();

function ensureRegisteredSupabaseClient() {
  if (!hasSupabaseClient()) {
    if (!isSupabaseConfigured) {
      throw (
        getSupabaseConfigError() ||
        new AppError(
          "Authentication service is not configured. Please check your Supabase environment variables.",
          { code: "SUPABASE_NOT_CONFIGURED" }
        )
      );
    }
    ensureSupabaseConfigured();
  }
  return getSupabase();
}

async function requireAuthenticatedSessionUser(expectedUserId) {
  const supabase = ensureRegisteredSupabaseClient();
  let sessionRes;
  try {
    sessionRes = await supabase.auth.getSession();
  } catch (err) {
    throw toAppError(err, "Unable to verify authentication session.");
  }

  const { data: sessionData, error } = sessionRes || {};
  if (error) {
    throw toAppError(error, "Unable to verify authentication session.");
  }

  let session = sessionData?.session ?? null;

  if (
    session &&
    isSessionExpired(session) &&
    typeof supabase.auth.refreshSession === "function"
  ) {
    let refreshRes;
    try {
      refreshRes = await supabase.auth.refreshSession();
    } catch (refreshErr) {
      throw toAppError(
        refreshErr,
        "Your session has expired. Please log in again."
      );
    }

    if (refreshRes?.error || !refreshRes?.data?.session?.user) {
      throw new AppError("Your session has expired. Please log in again.", {
        code: "SESSION_EXPIRED",
        status: 401,
        cause: refreshRes?.error,
      });
    }
    session = refreshRes.data.session;
  }

  const user = session?.user;
  if (!user?.id || (expectedUserId && user.id !== expectedUserId)) {
    throw new AppError(
      "Authentication required to access company applications.",
      {
        code: "UNAUTHENTICATED",
        status: 401,
      }
    );
  }

  return { supabase, user };
}

async function fetchRowsByApplicationIds(supabase, table, columns, appIds) {
  if (!Array.isArray(appIds) || appIds.length === 0) {
    return { data: [], error: null };
  }

  if (appIds.length <= IN_QUERY_CHUNK_SIZE) {
    return supabase
      .from(table)
      .select(columns)
      .in("application_id", appIds);
  }

  const chunks = [];
  for (let i = 0; i < appIds.length; i += IN_QUERY_CHUNK_SIZE) {
    chunks.push(appIds.slice(i, i + IN_QUERY_CHUNK_SIZE));
  }

  const responses = await Promise.all(
    chunks.map((chunk) =>
      supabase.from(table).select(columns).in("application_id", chunk)
    )
  );

  const firstErr = responses.map((r) => r?.error).find(Boolean) || null;
  if (firstErr) {
    return { data: null, error: firstErr };
  }

  return {
    data: responses.flatMap((r) => r?.data ?? []),
    error: null,
  };
}

function normalizeOptionalUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const trimmed = value.trim();
  return isValidHttpUrl(trimmed) ? trimmed : null;
}

function normalizeStringArray(value) {
  if (Array.isArray(value)) {
    return value
      .filter((item) => typeof item === "string" && item.trim())
      .map((item) => item.trim());
  }
  if (typeof value === "string" && value.trim()) {
    return value
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-*•\s]+/, "").trim())
      .filter(Boolean);
  }
  return [];
}

function mapApplicationRow(row) {
  const statusMeta =
    APPLICATION_STATUS_MAP[row.application_status] ||
    APPLICATION_STATUS_MAP.interested;
  return {
    id: row.id,
    userId: row.user_id,
    companyName: row.company_name,
    companyWebsite: row.company_website || null,
    companyLogoUrl: row.company_logo_url || null,
    jobRole: row.job_role,
    jobLocation: row.job_location || null,
    employmentType: row.employment_type || null,
    employmentTypeLabel: row.employment_type
      ? EMPLOYMENT_TYPE_LABELS[row.employment_type] || row.employment_type
      : null,
    jobDescription: row.job_description || "",
    roleOverview: row.role_overview || "",
    responsibilities: Array.isArray(row.responsibilities)
      ? row.responsibilities
      : [],
    requiredQualifications: Array.isArray(row.required_qualifications)
      ? row.required_qualifications
      : [],
    preferredQualifications: Array.isArray(row.preferred_qualifications)
      ? row.preferred_qualifications
      : [],
    applicationUrl: row.application_url || null,
    applicationDate: row.application_date || null,
    applicationDeadline: row.application_deadline || null,
    applicationStatus: row.application_status,
    applicationStatusLabel: statusMeta.label,
    applicationStatusVariant: statusMeta.variant,
    analysisStatus: row.analysis_status || "not_analyzed",
    analysisAmbiguities: Array.isArray(row.analysis_ambiguities)
      ? row.analysis_ambiguities
      : [],
    analysisMetadata:
      row.analysis_metadata && typeof row.analysis_metadata === "object"
        ? row.analysis_metadata
        : {},
    lastAnalyzedAt: row.last_analyzed_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Pure calculator for transparent, documented preparation analytics and readiness metrics.
 * Strictly separates:
 * 1. Learning coverage (skill coverage from verified evidence)
 * 2. Roadmap completion (topics checked off)
 * 3. Demonstrated proficiency (derived only from evaluated scores/solved metrics)
 * 4. Selection-round readiness (per round based on mapped skills)
 */
export function computeApplicationAnalytics({
  skills = [],
  assessments = [],
  rounds = [],
  roundSkills = [],
  roadmap = null,
  events = [],
} = {}) {
  const assessmentBySkillId = new Map(
    assessments.map((a) => [a.skillId || a.skill_id, a])
  );

  const statusCounts = {
    covered: 0,
    partially_mastered: 0,
    needs_revision: 0,
    new: 0,
    unknown: 0,
  };

  const categoryBuckets = new Map();
  const scoredProficiencies = [];

  for (const skill of skills) {
    const assessment = assessmentBySkillId.get(skill.id);
    const status = assessment?.learningStatus || "unknown";
    if (status in statusCounts) {
      statusCounts[status] += 1;
    } else {
      statusCounts.unknown += 1;
    }

    if (
      typeof assessment?.proficiencyScore === "number" &&
      !Number.isNaN(assessment.proficiencyScore)
    ) {
      scoredProficiencies.push(assessment.proficiencyScore);
    }

    const cat = skill.category || "cs_fundamentals";
    if (!categoryBuckets.has(cat)) {
      categoryBuckets.set(cat, {
        category: cat,
        label: SKILL_CATEGORY_LABELS[cat] || cat,
        total: 0,
        covered: 0,
        partiallyMastered: 0,
        needsRevision: 0,
        newSkills: 0,
        unknown: 0,
      });
    }
    const bucket = categoryBuckets.get(cat);
    bucket.total += 1;
    if (status === "covered") bucket.covered += 1;
    else if (status === "partially_mastered") bucket.partiallyMastered += 1;
    else if (status === "needs_revision") bucket.needsRevision += 1;
    else if (status === "new") bucket.newSkills += 1;
    else bucket.unknown += 1;
  }

  const totalSkills = skills.length;
  // Documented coverage formula: covered = 1.0, partially_mastered = 0.5, needs_revision = 0.35
  const weightedCoverage =
    statusCounts.covered +
    0.5 * statusCounts.partially_mastered +
    0.35 * statusCounts.needs_revision;
  const skillCoveragePercentage =
    totalSkills > 0
      ? Math.min(100, Math.round((weightedCoverage / totalSkills) * 100))
      : 0;

  const demonstratedProficiencyScore =
    scoredProficiencyAverage(scoredProficiencies);

  const modules = roadmap?.modules || [];
  let totalTopics = 0;
  let completedTopics = 0;
  let inProgressTopics = 0;
  let optionalRevisionTopics = 0;
  let completedModules = 0;
  let totalEstimatedMinutes = 0;
  let technicalTotal = 0;
  let technicalDone = 0;
  let aptitudeTotal = 0;
  let aptitudeDone = 0;
  let highPriorityTotal = 0;
  let highPriorityDone = 0;
  const catBucketsMap = new Map();

  for (const mod of modules) {
    const topics = mod.topics || [];
    totalTopics += topics.length;
    const modCompleted = topics.filter((t) => t.isCompleted).length;
    completedTopics += modCompleted;
    inProgressTopics += topics.filter(
      (t) => !t.isCompleted && t.completionStatus === "in_progress"
    ).length;
    optionalRevisionTopics += topics.filter(
      (t) => !t.isCompleted && t.completionStatus === "optional_revision"
    ).length;
    if (topics.length > 0 && modCompleted === topics.length) {
      completedModules += 1;
    }

    for (const t of topics) {
      totalEstimatedMinutes += Number(t.estimatedDurationMinutes) || 0;
      if (t.linkedModule === "technical") {
        technicalTotal += 1;
        if (t.isCompleted) technicalDone += 1;
      } else if (t.linkedModule === "aptitude") {
        aptitudeTotal += 1;
        if (t.isCompleted) aptitudeDone += 1;
      }
      if (t.priority === "critical" || t.priority === "high") {
        highPriorityTotal += 1;
        if (t.isCompleted) highPriorityDone += 1;
      }
      const catGroup = t.categoryGroup || "Company-Specific Preparation";
      if (!catBucketsMap.has(catGroup)) {
        catBucketsMap.set(catGroup, {
          category: catGroup,
          totalTopics: 0,
          completedTopics: 0,
          inProgressTopics: 0,
          pendingTopics: 0,
          estimatedMinutes: 0,
        });
      }
      const bucket = catBucketsMap.get(catGroup);
      bucket.totalTopics += 1;
      bucket.estimatedMinutes += Number(t.estimatedDurationMinutes) || 0;
      if (t.isCompleted) bucket.completedTopics += 1;
      else if (t.completionStatus === "in_progress") bucket.inProgressTopics += 1;
      else bucket.pendingTopics += 1;
    }
  }

  const orderedCategoryProgress = [];
  for (const catName of ROADMAP_SKILL_CATEGORIES) {
    if (catBucketsMap.has(catName)) {
      const b = catBucketsMap.get(catName);
      orderedCategoryProgress.push({
        ...b,
        completionPercentage: calculateCompletionRate(
          b.completedTopics,
          b.totalTopics
        ),
      });
      catBucketsMap.delete(catName);
    }
  }
  for (const b of catBucketsMap.values()) {
    orderedCategoryProgress.push({
      ...b,
      completionPercentage: calculateCompletionRate(
        b.completedTopics,
        b.totalTopics
      ),
    });
  }

  const roadmapCompletionPercentage = calculateCompletionRate(
    completedTopics,
    totalTopics
  );

  // Selection-round readiness per round
  const skillById = new Map(skills.map((s) => [s.id, s]));
  const roundReadiness = rounds.map((round) => {
    const linkedSkillIds = roundSkills
      .filter((rs) => (rs.roundId || rs.round_id) === round.id)
      .map((rs) => rs.skillId || rs.skill_id);
    const linkedSkills = linkedSkillIds
      .map((id) => skillById.get(id))
      .filter(Boolean);

    let roundCovered = 0;
    let roundPartial = 0;
    let roundGap = 0;

    for (const s of linkedSkills) {
      const st = assessmentBySkillId.get(s.id)?.learningStatus || "unknown";
      if (st === "covered") roundCovered += 1;
      else if (st === "partially_mastered") roundPartial += 1;
      else roundGap += 1;
    }

    const readinessScore =
      linkedSkills.length > 0
        ? Math.round(
            ((roundCovered + 0.5 * roundPartial) / linkedSkills.length) * 100
          )
        : null;

    return {
      roundId: round.id,
      roundName: round.roundName,
      roundType: round.roundType,
      roundTypeLabel: ROUND_TYPE_LABELS[round.roundType] || round.roundType,
      scheduledAt: round.scheduledAt || null,
      mappedSkillsCount: linkedSkills.length,
      coveredCount: roundCovered,
      partialCount: roundPartial,
      gapCount: roundGap,
      readinessPercentage: readinessScore,
    };
  });

  const categoryBreakdown = [...categoryBuckets.values()].map((b) => ({
    ...b,
    coveragePercentage: Math.round(
      ((b.covered + 0.5 * b.partiallyMastered + 0.35 * b.needsRevision) /
        b.total) *
        100
    ),
  }));

  return {
    skillCounts: {
      total: totalSkills,
      covered: statusCounts.covered,
      partiallyMastered: statusCounts.partially_mastered,
      needsRevision: statusCounts.needs_revision,
      newSkills: statusCounts.new,
      unknown: statusCounts.unknown,
      gapCount:
        statusCounts.partially_mastered +
        statusCounts.needs_revision +
        statusCounts.new,
    },
    roadmapCounts: {
      totalModules: modules.length,
      completedModules,
      totalTopics,
      completedTopics,
      inProgressTopics,
      optionalRevisionTopics,
      pendingTopics: Math.max(
        0,
        totalTopics - completedTopics - inProgressTopics
      ),
      totalEstimatedMinutes,
      technicalTotal,
      technicalDone,
      technicalCompletionPercentage: calculateCompletionRate(
        technicalDone,
        technicalTotal
      ),
      aptitudeTotal,
      aptitudeDone,
      aptitudeCompletionPercentage: calculateCompletionRate(
        aptitudeDone,
        aptitudeTotal
      ),
      highPriorityTotal,
      highPriorityDone,
      highPriorityCompletionPercentage: calculateCompletionRate(
        highPriorityDone,
        highPriorityTotal
      ),
    },
    categoryProgress: orderedCategoryProgress,
    metrics: {
      skillCoveragePercentage,
      roadmapCompletionPercentage,
      demonstratedProficiencyScore,
    },
    methodology: {
      coverageFormula:
        "Weighted skill coverage = (Covered × 1.0 + Partially Mastered × 0.5 + Needs Revision × 0.35) / Total Skills.",
      proficiencyFormula:
        "Demonstrated proficiency is averaged strictly from verified assessment accuracies and solved coding ratios (never estimated).",
      readinessDisclaimer:
        "Preparation metrics reflect verified PlacementPilot evidence and completed study milestones, not guaranteed interview outcomes.",
    },
    categoryBreakdown,
    roundReadiness,
    timeline: (events || []).slice(0, 12),
  };
}

function scoredProficiencyAverage(scores) {
  if (!Array.isArray(scores) || scores.length === 0) return null;
  const total = scores.reduce((sum, s) => sum + s, 0);
  return Math.round(total / scores.length);
}

/**
 * Computes independent preparation status strictly from verified coverage and roadmap completion.
 */
export function computePreparationStatus({
  preparationCoverage = 0,
  totalTopicsCount = 0,
  completedTopicsCount = 0,
  roadmapCompletionPercentage = 0,
} = {}) {
  if (preparationCoverage <= 0 && completedTopicsCount <= 0) {
    return PREPARATION_STATUS_MAP.not_started;
  }
  if (
    preparationCoverage >= 85 &&
    (totalTopicsCount === 0 || roadmapCompletionPercentage >= 85)
  ) {
    return PREPARATION_STATUS_MAP.ready;
  }
  if (preparationCoverage >= 50 || roadmapCompletionPercentage >= 50) {
    return PREPARATION_STATUS_MAP.nearly_ready;
  }
  return PREPARATION_STATUS_MAP.in_progress;
}

/**
 * Pure builder for the Company Applications dashboard cards and aggregate KPI overview.
 */
export function buildCompanyApplicationsDashboard({
  applications = [],
  skills = [],
  assessments = [],
  rounds = [],
  roadmaps = [],
  topics = [],
} = {}) {
  const skillsByApp = new Map();
  for (const s of skills) {
    if (!skillsByApp.has(s.application_id)) skillsByApp.set(s.application_id, []);
    skillsByApp.get(s.application_id).push(s);
  }

  const assessmentsByApp = new Map();
  for (const a of assessments) {
    if (!assessmentsByApp.has(a.application_id)) {
      assessmentsByApp.set(a.application_id, []);
    }
    assessmentsByApp.get(a.application_id).push(a);
  }

  const roundsByApp = new Map();
  for (const r of rounds) {
    if (!roundsByApp.has(r.application_id)) roundsByApp.set(r.application_id, []);
    roundsByApp.get(r.application_id).push(r);
  }

  const roadmapByApp = new Map(roadmaps.map((rm) => [rm.application_id, rm]));
  const topicsByApp = new Map();
  for (const t of topics) {
    if (!topicsByApp.has(t.application_id)) topicsByApp.set(t.application_id, []);
    topicsByApp.get(t.application_id).push(t);
  }

  const now = new Date();
  let preparingCount = 0;
  let upcomingRoundsCount = 0;
  let completedRoadmapsCount = 0;

  const cards = applications.map((row) => {
    const app = mapApplicationRow(row);
    const appSkills = skillsByApp.get(app.id) || [];
    const appAssessments = assessmentsByApp.get(app.id) || [];
    const appRounds = roundsByApp.get(app.id) || [];
    const appRoadmap = roadmapByApp.get(app.id) || null;
    const appTopics = (topicsByApp.get(app.id) || [])
      .slice()
      .sort((a, b) => (a.sequence_order ?? 1) - (b.sequence_order ?? 1));

    const coveredCount = appAssessments.filter(
      (a) => a.learning_status === "covered"
    ).length;
    const partialCount = appAssessments.filter(
      (a) => a.learning_status === "partially_mastered"
    ).length;
    const revisionCount = appAssessments.filter(
      (a) => a.learning_status === "needs_revision"
    ).length;
    const gapCount = appAssessments.filter((a) =>
      ["partially_mastered", "needs_revision", "new"].includes(a.learning_status)
    ).length;

    const totalTopics = appTopics.length;
    const completedTopics = appTopics.filter((t) => t.is_completed).length;
    const roadmapCompletionPercentage = calculateCompletionRate(
      completedTopics,
      totalTopics
    );

    const preparationCoverage =
      appSkills.length > 0 && appAssessments.length > 0
        ? Math.min(
            100,
            Math.round(
              ((coveredCount + 0.5 * partialCount + 0.35 * revisionCount) /
                appSkills.length) *
                100
            )
          )
        : roadmapCompletionPercentage;

    const prepStatusMeta = computePreparationStatus({
      preparationCoverage,
      totalTopicsCount: totalTopics,
      completedTopicsCount: completedTopics,
      roadmapCompletionPercentage,
    });

    const hasUpcomingRound = appRounds.some(
      (r) => r.scheduled_at && new Date(r.scheduled_at) >= now
    );
    if (
      hasUpcomingRound ||
      ["assessment_scheduled", "interview_scheduled"].includes(
        app.applicationStatus
      )
    ) {
      upcomingRoundsCount += 1;
    }

    const isRoadmapCompleted =
      totalTopics > 0 && completedTopics === totalTopics;
    if (isRoadmapCompleted) {
      completedRoadmapsCount += 1;
    }

    const isActivelyPreparing =
      !["selected", "rejected", "withdrawn"].includes(app.applicationStatus) &&
      !isRoadmapCompleted;
    if (isActivelyPreparing) {
      preparingCount += 1;
    }

    const nextTopic =
      appTopics.find((t) => !t.is_completed && t.completion_status === "in_progress") ||
      appTopics.find(
        (t) =>
          !t.is_completed &&
          t.completion_status !== "optional_revision"
      ) ||
      appTopics.find((t) => !t.is_completed) ||
      null;

    return {
      ...app,
      requiredSkillsCount: appSkills.length,
      skillGapsCount: gapCount,
      roundsCount: appRounds.length,
      hasUpcomingRound,
      hasRoadmap: Boolean(appRoadmap),
      totalTopicsCount: totalTopics,
      completedTopicsCount: completedTopics,
      roadmapCompletionPercentage,
      preparationCoverage,
      preparationStatus: prepStatusMeta.id,
      preparationStatusLabel: prepStatusMeta.label,
      preparationStatusVariant: prepStatusMeta.variant,
      isRoadmapCompleted,
      nextRecommendedActivity: nextTopic
        ? {
            id: nextTopic.id,
            title: nextTopic.topic_name,
            learningStatus: nextTopic.learning_status,
            priority: nextTopic.priority,
          }
        : null,
    };
  });

  // Consistent eligibility rule: all non-rejected & non-withdrawn applications (fallback to all if all are terminal)
  const nonTerminalApps = cards.filter(
    (card) => !TERMINAL_APP_STATUSES.has(card.applicationStatus)
  );
  const eligibleApps = nonTerminalApps.length > 0 ? nonTerminalApps : cards;
  const coverageEligibleCount = eligibleApps.length;
  const coverageSum = eligibleApps.reduce(
    (sum, card) => sum + (Number.isFinite(card.preparationCoverage) ? card.preparationCoverage : 0),
    0
  );
  const averagePreparationCoverage =
    coverageEligibleCount > 0
      ? Math.round((coverageSum / coverageEligibleCount) * 10) / 10
      : 0;

  return {
    overview: {
      totalApplications: cards.length,
      preparingCount,
      upcomingRoundsCount,
      completedRoadmapsCount,
      coverageEligibleCount,
      averagePreparationCoverage,
    },
    applications: cards,
  };
}

/**
 * Fetches all company applications and aggregate preparation metrics for the student.
 * Deduplicates concurrent requests per user and batches child-table `.in()` queries.
 */
export async function fetchCompanyApplicationsList(expectedUserId) {
  const dedupeKey = expectedUserId || "__current__";
  if (inFlightListRequests.has(dedupeKey)) {
    return inFlightListRequests.get(dedupeKey);
  }

  const runPromise = (async () => {
    try {
      const { supabase, user } =
        await requireAuthenticatedSessionUser(expectedUserId);
      const userId = user.id;

      const { data: applications, error: appsError } = await supabase
        .from("company_applications")
        .select(APPLICATION_COLUMNS)
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });

      if (appsError) {
        throw toAppError(appsError, "Unable to load company applications.");
      }

      const safeApps = applications ?? [];
      if (safeApps.length === 0) {
        return buildCompanyApplicationsDashboard({ applications: [] });
      }

      const appIds = safeApps.map((a) => a.id);

      const [skillsRes, assessmentsRes, roundsRes, roadmapsRes, topicsRes] =
        await Promise.all([
          fetchRowsByApplicationIds(
            supabase,
            "application_skills",
            "id, application_id, requirement_type",
            appIds
          ),
          fetchRowsByApplicationIds(
            supabase,
            "application_skill_assessments",
            "id, application_id, skill_id, learning_status",
            appIds
          ),
          fetchRowsByApplicationIds(
            supabase,
            "application_rounds",
            "id, application_id, round_name, scheduled_at",
            appIds
          ),
          fetchRowsByApplicationIds(
            supabase,
            "application_roadmaps",
            "id, application_id, generation_version, status",
            appIds
          ),
          fetchRowsByApplicationIds(
            supabase,
            "application_roadmap_topics",
            "id, application_id, topic_name, learning_status, completion_status, priority, is_completed, sequence_order",
            appIds
          ),
        ]);

      const firstError = [
        skillsRes.error,
        assessmentsRes.error,
        roundsRes.error,
        roadmapsRes.error,
        topicsRes.error,
      ].filter(Boolean)[0];

      if (firstError) {
        throw toAppError(
          firstError,
          "Unable to load application preparation details."
        );
      }

      return buildCompanyApplicationsDashboard({
        applications: safeApps,
        skills: skillsRes.data ?? [],
        assessments: assessmentsRes.data ?? [],
        rounds: roundsRes.data ?? [],
        roadmaps: roadmapsRes.data ?? [],
        topics: topicsRes.data ?? [],
      });
    } catch (err) {
      throw toAppError(err, "Unable to load company applications.");
    }
  })();

  inFlightListRequests.set(dedupeKey, runPromise);
  try {
    return await runPromise;
  } finally {
    inFlightListRequests.delete(dedupeKey);
  }
}

/**
 * Fetches full detail workspace for a single company application (or null if not found/unauthorized).
 */
export async function fetchCompanyApplicationDetail(
  expectedUserId,
  applicationId
) {
  if (!applicationId || typeof applicationId !== "string") {
    return null;
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const { data: appRow, error: appError } = await supabase
    .from("company_applications")
    .select(APPLICATION_COLUMNS)
    .eq("id", applicationId)
    .eq("user_id", userId)
    .maybeSingle();

  if (appError) {
    throw toAppError(appError, "Unable to load company application details.");
  }

  if (!appRow) {
    return null;
  }

  const [
    skillsRes,
    roundsRes,
    roundSkillsRes,
    assessmentsRes,
    roadmapRes,
    eventsRes,
    canonicalRes,
    evidenceProfile,
  ] = await Promise.all([
    supabase
      .from("application_skills")
      .select(
        "id, application_id, canonical_skill_id, skill_name, category, requirement_type, priority, description, technical_competencies, source, created_at, updated_at"
      )
      .eq("application_id", applicationId)
      .order("created_at", { ascending: true }),
    supabase
      .from("application_rounds")
      .select(
        "id, application_id, round_name, round_type, round_order, description, topics_tested, expected_difficulty, scheduled_at, created_at, updated_at"
      )
      .eq("application_id", applicationId)
      .order("round_order", { ascending: true }),
    supabase
      .from("application_round_skills")
      .select("id, application_id, round_id, skill_id")
      .eq("application_id", applicationId),
    supabase
      .from("application_skill_assessments")
      .select(
        "id, application_id, skill_id, learning_status, evidence_summary, evidence_source, proficiency_score, identified_gap, recommended_action, analyzed_at, updated_at"
      )
      .eq("application_id", applicationId),
    supabase
      .from("application_roadmaps")
      .select(
        "id, application_id, user_id, generation_version, status, summary, generated_at, updated_at"
      )
      .eq("application_id", applicationId)
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("roadmap_progress_events")
      .select("id, event_type, topic_id, canonical_skill_id, payload, created_at")
      .eq("application_id", applicationId)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(25),
    supabase.from("canonical_skills").select("id, slug"),
    fetchStudentEvidenceProfile(userId),
  ]);

  const firstErr = [
    skillsRes.error,
    roundsRes.error,
    roundSkillsRes.error,
    assessmentsRes.error,
    roadmapRes.error,
    eventsRes.error,
  ].filter(Boolean)[0];

  if (firstErr) {
    throw toAppError(
      firstErr,
      "Unable to load application requirements or roadmap."
    );
  }

  let roadmap = null;
  if (roadmapRes.data) {
    const rmRow = roadmapRes.data;
    const [modulesRes, topicsRes] = await Promise.all([
      supabase
        .from("application_roadmap_modules")
        .select(
          "id, roadmap_id, phase_key, title, description, sequence_order, priority"
        )
        .eq("roadmap_id", rmRow.id)
        .order("sequence_order", { ascending: true }),
      supabase
        .from("application_roadmap_topics")
        .select(
          "id, module_id, roadmap_id, application_id, canonical_skill_id, skill_id, topic_name, category_group, difficulty, linked_module, linked_roadmap_item_id, linked_topic_slug, description, subtopics, learning_status, completion_status, priority, estimated_duration_minutes, practice_questions, assessment_checkpoints, related_requirements, related_rounds, student_notes, is_completed, revision_completed_at, sequence_order, completed_at"
        )
        .eq("roadmap_id", rmRow.id)
        .order("sequence_order", { ascending: true }),
    ]);

    if (modulesRes.error || topicsRes.error) {
      throw toAppError(
        modulesRes.error || topicsRes.error,
        "Unable to load roadmap modules and topics."
      );
    }

    const topicRows = topicsRes.data ?? [];
    let resourcesByTopicId = new Map();
    if (topicRows.length > 0) {
      const topicIds = topicRows.map((t) => t.id);
      const resourcesRes = await supabase
        .from("application_roadmap_topic_resources")
        .select("id, topic_id, resource_title, resource_url, resource_type")
        .in("topic_id", topicIds);

      if (!resourcesRes.error && resourcesRes.data) {
        resourcesByTopicId = new Map();
        for (const r of resourcesRes.data) {
          if (!resourcesByTopicId.has(r.topic_id)) {
            resourcesByTopicId.set(r.topic_id, []);
          }
          resourcesByTopicId.get(r.topic_id).push({
            id: r.id,
            resourceTitle: r.resource_title,
            resourceUrl: r.resource_url,
            resourceType: r.resource_type,
          });
        }
      }
    }

    const canonicalSlugByIdTemp = new Map(
      (canonicalRes?.data ?? []).map((c) => [c.id, c.slug])
    );

    const topicsByModule = new Map();
    for (const t of topicRows) {
      if (!topicsByModule.has(t.module_id)) topicsByModule.set(t.module_id, []);
      const statusMeta =
        LEARNING_STATUS_MAP[t.learning_status] || LEARNING_STATUS_MAP.unknown;
      const prioMeta = TOPIC_PRIORITY_MAP[t.priority] || TOPIC_PRIORITY_MAP.medium;
      const fallbackMapping =
        !t.linked_roadmap_item_id || !t.category_group
          ? resolveRoadmapTopicMapping({
              topicName: t.topic_name,
              canonicalSkillId: t.canonical_skill_id,
              canonicalSlug: t.canonical_skill_id
                ? canonicalSlugByIdTemp.get(t.canonical_skill_id) || null
                : null,
            })
          : null;
      const resolvedLinkedModule =
        t.linked_module || fallbackMapping?.linkedModule || null;
      const resolvedLinkedSlug =
        t.linked_topic_slug || fallbackMapping?.linkedTopicSlug || null;
      const resolvedCategoryGroup =
        t.category_group || fallbackMapping?.categoryGroup || "Company-Specific Preparation";
      const resolvedDifficulty =
        t.difficulty || fallbackMapping?.difficulty || "medium";

      topicsByModule.get(t.module_id).push({
        id: t.id,
        moduleId: t.module_id,
        roadmapId: t.roadmap_id,
        applicationId: t.application_id,
        canonicalSkillId: t.canonical_skill_id,
        skillId: t.skill_id,
        topicName: t.topic_name,
        categoryGroup: resolvedCategoryGroup,
        difficulty: resolvedDifficulty,
        difficultyLabel: DIFFICULTY_LABELS[resolvedDifficulty] || "Medium",
        linkedModule: resolvedLinkedModule,
        linkedRoadmapItemId:
          t.linked_roadmap_item_id || fallbackMapping?.linkedRoadmapItemId || null,
        linkedTopicSlug: resolvedLinkedSlug,
        moduleUrl: buildModuleNavigationUrl(
          resolvedLinkedModule,
          resolvedLinkedSlug,
          applicationId
        ),
        description: t.description || "",
        subtopics: Array.isArray(t.subtopics) ? t.subtopics : [],
        learningStatus: t.learning_status,
        learningStatusLabel: statusMeta.label,
        learningStatusVariant: statusMeta.variant,
        completionStatus: t.completion_status,
        priority: t.priority,
        priorityLabel: prioMeta.label,
        priorityVariant: prioMeta.variant,
        estimatedDurationMinutes: t.estimated_duration_minutes,
        practiceQuestions: Array.isArray(t.practice_questions)
          ? t.practice_questions
          : [],
        assessmentCheckpoints: Array.isArray(t.assessment_checkpoints)
          ? t.assessment_checkpoints
          : [],
        relatedRequirements: Array.isArray(t.related_requirements)
          ? t.related_requirements
          : [],
        relatedRounds: Array.isArray(t.related_rounds) ? t.related_rounds : [],
        studentNotes: t.student_notes || "",
        isCompleted: Boolean(t.is_completed),
        revisionCompletedAt: t.revision_completed_at || null,
        sequenceOrder: t.sequence_order,
        completedAt: t.completed_at || null,
        resources: resourcesByTopicId.get(t.id) || [],
      });
    }

    const modules = (modulesRes.data ?? []).map((m) => {
      const mTopics = topicsByModule.get(m.id) || [];
      const done = mTopics.filter((t) => t.isCompleted).length;
      return {
        id: m.id,
        roadmapId: m.roadmap_id,
        phaseKey: m.phase_key,
        title: m.title,
        description: m.description || "",
        sequenceOrder: m.sequence_order,
        priority: m.priority,
        totalTopics: mTopics.length,
        completedTopics: done,
        completionPercentage: calculateCompletionRate(done, mTopics.length),
        coveredCount: mTopics.filter((t) => t.learningStatus === "covered")
          .length,
        newCount: mTopics.filter((t) => t.learningStatus === "new").length,
        revisionCount: mTopics.filter(
          (t) => t.learningStatus === "needs_revision"
        ).length,
        topics: mTopics,
      };
    });

    roadmap = {
      id: rmRow.id,
      applicationId: rmRow.application_id,
      generationVersion: rmRow.generation_version,
      status: rmRow.status,
      summary: rmRow.summary || {},
      generatedAt: rmRow.generated_at,
      updatedAt: rmRow.updated_at,
      modules,
    };
  }

  const roundSkills = (roundSkillsRes.data ?? []).map((rs) => ({
    id: rs.id,
    roundId: rs.round_id,
    skillId: rs.skill_id,
  }));

  const rawSkillNameById = new Map(
    (skillsRes.data ?? []).map((s) => [s.id, s.skill_name])
  );

  const rounds = (roundsRes.data ?? []).map((r) => ({
    id: r.id,
    applicationId: r.application_id,
    roundName: r.round_name,
    roundType: r.round_type,
    roundTypeLabel: ROUND_TYPE_LABELS[r.round_type] || r.round_type,
    roundOrder: r.round_order,
    description: r.description || "",
    topicsTested: Array.isArray(r.topics_tested) ? r.topics_tested : [],
    skillsEvaluated: roundSkills
      .filter((rs) => rs.roundId === r.id)
      .map((rs) => rawSkillNameById.get(rs.skillId))
      .filter(Boolean),
    expectedDifficulty: r.expected_difficulty || "medium",
    scheduledAt: r.scheduled_at || null,
  }));

  const roundById = new Map(rounds.map((r) => [r.id, r]));

  const canonicalSlugById = new Map(
    (canonicalRes?.data ?? []).map((c) => [c.id, c.slug])
  );

  const rawSkills = (skillsRes.data ?? []).map((s) => {
    const linkedRoundNames = roundSkills
      .filter((rs) => rs.skillId === s.id)
      .map((rs) => roundById.get(rs.roundId)?.roundName)
      .filter(Boolean);
    return {
      id: s.id,
      applicationId: s.application_id,
      canonicalSkillId: s.canonical_skill_id,
      canonicalSlug: s.canonical_skill_id
        ? canonicalSlugById.get(s.canonical_skill_id) || null
        : null,
      skillName: s.skill_name,
      category: s.category,
      categoryLabel: SKILL_CATEGORY_LABELS[s.category] || s.category,
      requirementType: s.requirement_type,
      priority: s.priority,
      description: s.description || "",
      technicalCompetencies: Array.isArray(s.technical_competencies)
        ? s.technical_competencies
        : [],
      source: s.source,
      relevantRounds: linkedRoundNames,
    };
  });

  const liveEvaluations = evaluateApplicationSkillGaps(
    rawSkills,
    evidenceProfile
  );
  const liveBySkillId = new Map(
    liveEvaluations.map((ev) => [ev.skillId, ev])
  );

  const skills = rawSkills.map((s) => {
    const live = liveBySkillId.get(s.id);
    return {
      ...s,
      isMapped: live ? live.isMapped : Boolean(s.canonicalSlug),
      mappedTopics: live?.matchedRoadmaps || [],
      matchedCodingQuestions: live?.matchedCodingQuestions || [],
      matchedInterviewQuestions: live?.matchedInterviewQuestions || [],
      matchedAptitudeQuestions: live?.matchedAptitudeQuestions || [],
    };
  });

  const storedAssessmentBySkillId = new Map(
    (assessmentsRes.data ?? []).map((a) => [a.skill_id, a])
  );

  const STATUS_RANK = {
    unknown: 0,
    new: 1,
    needs_revision: 2,
    partially_mastered: 3,
    covered: 4,
  };

  const assessments = skills.map((skill) => {
    const stored = storedAssessmentBySkillId.get(skill.id);
    const live = liveBySkillId.get(skill.id);

    if (!stored && live) {
      return {
        id: `live-${skill.id}`,
        applicationId,
        skillId: skill.id,
        learningStatus: live.learningStatus,
        learningStatusLabel:
          LEARNING_STATUS_MAP[live.learningStatus]?.label || live.learningStatus,
        learningStatusVariant:
          LEARNING_STATUS_MAP[live.learningStatus]?.variant || "neutral",
        evidenceSummary: live.evidenceSummary,
        evidenceSource: live.evidenceSource,
        proficiencyScore: live.proficiencyScore ?? null,
        identifiedGap: live.identifiedGap,
        recommendedAction: live.recommendedAction,
        analyzedAt: null,
        isMapped: live.isMapped,
        mappedTopics: live.matchedRoadmaps || [],
        matchedCodingQuestions: live.matchedCodingQuestions || [],
      };
    }

    const storedStatus = stored?.learning_status || "unknown";
    const liveStatus = live?.learningStatus || storedStatus;
    const useLive =
      live &&
      (!live.isMapped ||
        (STATUS_RANK[liveStatus] ?? 0) >= (STATUS_RANK[storedStatus] ?? 0));
    const effectiveStatus = useLive ? liveStatus : storedStatus;

    return {
      id: stored?.id || `live-${skill.id}`,
      applicationId: stored?.application_id || applicationId,
      skillId: skill.id,
      learningStatus: effectiveStatus,
      learningStatusLabel:
        LEARNING_STATUS_MAP[effectiveStatus]?.label || effectiveStatus,
      learningStatusVariant:
        LEARNING_STATUS_MAP[effectiveStatus]?.variant || "neutral",
      evidenceSummary: useLive
        ? live.evidenceSummary
        : stored?.evidence_summary || live?.evidenceSummary || "",
      evidenceSource: useLive
        ? live.evidenceSource
        : stored?.evidence_source || "none",
      proficiencyScore: useLive
        ? live.proficiencyScore ?? null
        : stored?.proficiency_score ?? null,
      identifiedGap: useLive
        ? live.identifiedGap
        : stored?.identified_gap || "",
      recommendedAction: useLive
        ? live.recommendedAction
        : stored?.recommended_action || "",
      analyzedAt: stored?.analyzed_at || null,
      isMapped: live ? live.isMapped : true,
      mappedTopics: live?.matchedRoadmaps || [],
      matchedCodingQuestions: live?.matchedCodingQuestions || [],
    };
  });

  // Build deduplicated Company Preparation Context across mapped Aptitude & Technical topics
  const uniqueTopicsMap = new Map();
  const unmappedSkills = [];
  for (const skill of skills) {
    if (!skill.isMapped) {
      unmappedSkills.push({
        id: skill.id,
        skillName: skill.skillName,
        requirementType: skill.requirementType,
        priority: skill.priority,
      });
      continue;
    }
    for (const topic of skill.mappedTopics || []) {
      const key = topic.id || topic.slug || topic.title;
      if (!uniqueTopicsMap.has(key)) {
        uniqueTopicsMap.set(key, {
          ...topic,
          matchedSkillNames: [skill.skillName],
        });
      } else {
        const existing = uniqueTopicsMap.get(key);
        if (!existing.matchedSkillNames.includes(skill.skillName)) {
          existing.matchedSkillNames.push(skill.skillName);
        }
      }
    }
  }

  const allMappedTopics = [...uniqueTopicsMap.values()];
  const coveredTopics = allMappedTopics.filter((t) => t.isCompleted);
  const missingTopics = allMappedTopics.filter((t) => !t.isCompleted);
  const topicMappingSummary = {
    totalMappedTopics: allMappedTopics.length,
    coveredTopicsCount: coveredTopics.length,
    missingTopicsCount: missingTopics.length,
    unmappedSkillsCount: unmappedSkills.length,
    mappedSkillsCount: skills.length - unmappedSkills.length,
    topicCompletionPercentage:
      allMappedTopics.length > 0
        ? Math.round((coveredTopics.length / allMappedTopics.length) * 100)
        : 0,
    coveredTopics,
    missingTopics,
    unmappedSkills,
  };

  const application = mapApplicationRow(appRow);
  const analytics = computeApplicationAnalytics({
    skills,
    assessments,
    rounds,
    roundSkills,
    roadmap,
    events: eventsRes.data ?? [],
  });

  return {
    application,
    skills,
    rounds,
    roundSkills,
    assessments,
    roadmap,
    events: eventsRes.data ?? [],
    studentEvidenceSummary: evidenceProfile.summary,
    topicMappingSummary,
    analytics,
  };
}

async function upsertApplicationSkillAssessments(
  supabase,
  applicationId,
  assessmentRows
) {
  if (!Array.isArray(assessmentRows) || assessmentRows.length === 0) return;

  const { data: existingRows, error: fetchErr } = await supabase
    .from("application_skill_assessments")
    .select("id, skill_id")
    .eq("application_id", applicationId);

  if (fetchErr) {
    throw toAppError(fetchErr, "Unable to inspect existing skill assessments.");
  }

  const existingBySkillId = new Map(
    (existingRows || []).map((row) => [row.skill_id, row.id])
  );

  const inserts = [];
  const updates = [];

  for (const row of assessmentRows) {
    const existingId = existingBySkillId.get(row.skill_id);
    if (existingId) {
      updates.push({ id: existingId, row });
    } else {
      inserts.push(row);
    }
  }

  if (inserts.length > 0) {
    const { error: insErr } = await supabase
      .from("application_skill_assessments")
      .insert(inserts);
    if (insErr) {
      throw toAppError(insErr, "Unable to save skill gap assessments.");
    }
  }

  for (const { id, row } of updates) {
    const { error: updErr } = await supabase
      .from("application_skill_assessments")
      .update({
        learning_status: row.learning_status,
        evidence_summary: row.evidence_summary,
        evidence_source: row.evidence_source,
        proficiency_score: row.proficiency_score,
        identified_gap: row.identified_gap,
        recommended_action: row.recommended_action,
        analyzed_at: row.analyzed_at,
      })
      .eq("id", id);
    if (updErr) {
      throw toAppError(updErr, "Unable to update skill gap assessments.");
    }
  }
}

async function insertRoundSkillLinks(supabase, applicationId, rawLinks) {
  if (!Array.isArray(rawLinks) || rawLinks.length === 0) return;

  const deduped = [];
  const seenPairs = new Set();
  for (const link of rawLinks) {
    const key = `${link.round_id}:${link.skill_id}`;
    if (seenPairs.has(key)) continue;
    seenPairs.add(key);
    deduped.push(link);
  }

  const { data: existingLinks, error: existingErr } = await supabase
    .from("application_round_skills")
    .select("round_id, skill_id")
    .eq("application_id", applicationId);

  if (existingErr) {
    throw toAppError(existingErr, "Unable to inspect round-skill mappings.");
  }

  const existingSet = new Set(
    (existingLinks || []).map((l) => `${l.round_id}:${l.skill_id}`)
  );
  const toInsert = deduped.filter(
    (l) => !existingSet.has(`${l.round_id}:${l.skill_id}`)
  );

  if (toInsert.length > 0) {
    const { error: insErr } = await supabase
      .from("application_round_skills")
      .insert(toInsert);
    if (insErr) {
      throw toAppError(insErr, "Unable to save round-skill mappings.");
    }
  }
}

function buildSkillsInsertRows(
  applicationId,
  skills = [],
  canonicalBySlug = new Map()
) {
  const seen = new Set();
  const rows = [];

  for (const s of Array.isArray(skills) ? skills : []) {
    const name = String(s?.skillName || s?.skill_name || "").trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const canonical = matchCanonicalSkill(name);
    const canonicalRow = canonical ? canonicalBySlug.get(canonical.slug) : null;

    rows.push({
      application_id: applicationId,
      canonical_skill_id:
        canonicalRow?.id ?? (s.source === "edited" ? null : s.canonicalSkillId || null),
      skill_name: name.slice(0, 120),
      category: VALID_SKILL_CATEGORIES.has(s.category)
        ? s.category
        : canonical?.category || "cs_fundamentals",
      requirement_type:
        s.requirementType === "preferred" ? "preferred" : "required",
      priority: ["critical", "high", "medium", "low"].includes(s.priority)
        ? s.priority
        : "high",
      description:
        typeof s.description === "string" ? s.description.trim().slice(0, 400) : "",
      technical_competencies: Array.isArray(s.technicalCompetencies)
        ? s.technicalCompetencies
        : canonical?.competencies || [],
      source: ["manual", "ai_extracted", "edited"].includes(s.source)
        ? s.source
        : "manual",
    });
  }

  return rows;
}

async function ensureNoDuplicateApplication(
  supabase,
  userId,
  candidateValues,
  excludeApplicationId = null
) {
  const { data: existingRows, error } = await supabase
    .from("company_applications")
    .select(
      "id, company_name, job_role, employment_type, job_location, application_status, updated_at"
    )
    .eq("user_id", userId);

  if (error || !Array.isArray(existingRows)) return;

  const duplicate = findDuplicateApplication(
    existingRows,
    candidateValues,
    excludeApplicationId
  );

  if (duplicate) {
    throw new AppError(
      `An application for ${duplicate.company_name} — ${duplicate.job_role} already exists. Edit the existing application instead of creating a duplicate.`,
      {
        code: "DUPLICATE_APPLICATION",
        status: 409,
        details: {
          existingApplication: {
            id: duplicate.id,
            companyName: duplicate.company_name,
            jobRole: duplicate.job_role,
            employmentType: duplicate.employment_type || null,
            jobLocation: duplicate.job_location || null,
            applicationStatus: duplicate.application_status,
          },
        },
      }
    );
  }
}

/**
 * Creates a new company application along with manually entered skills and selection rounds.
 * Enforces normalized duplicate checks before insert and handles DB 23505 race collisions.
 */
export async function createCompanyApplication(expectedUserId, formValues = {}) {
  const validationErrors = validateCompanyApplicationFields(formValues);
  const firstValidationErr = Object.values(validationErrors)[0];
  if (firstValidationErr) {
    throw new AppError(firstValidationErr, {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  await ensureNoDuplicateApplication(supabase, userId, formValues);

  const appStatus = VALID_APP_STATUSES.has(formValues.applicationStatus)
    ? formValues.applicationStatus
    : "interested";

  const { data: createdApp, error: insertError } = await supabase
    .from("company_applications")
    .insert({
      user_id: userId,
      company_name: formValues.companyName.trim().replace(/\s+/g, " "),
      company_website: normalizeOptionalUrl(formValues.companyWebsite),
      company_logo_url: normalizeOptionalUrl(formValues.companyLogoUrl),
      job_role: formValues.jobRole.trim().replace(/\s+/g, " "),
      job_location: formValues.jobLocation?.trim().replace(/\s+/g, " ") || null,
      employment_type: formValues.employmentType || null,
      job_description: String(formValues.jobDescription || "").trim(),
      role_overview: String(formValues.roleOverview || "").trim(),
      responsibilities: normalizeStringArray(formValues.responsibilities),
      required_qualifications: normalizeStringArray(
        formValues.requiredQualifications
      ),
      preferred_qualifications: normalizeStringArray(
        formValues.preferredQualifications
      ),
      application_url: normalizeOptionalUrl(formValues.applicationUrl),
      application_date:
        formValues.applicationDate || new Date().toISOString().slice(0, 10),
      application_deadline: formValues.applicationDeadline || null,
      application_status: appStatus,
    })
    .select(APPLICATION_COLUMNS)
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      throw new AppError(
        `An application for ${formValues.companyName.trim()} — ${formValues.jobRole.trim()} already exists. Edit the existing application instead.`,
        {
          code: "DUPLICATE_APPLICATION",
          status: 409,
        }
      );
    }
    throw toAppError(insertError, "Unable to save company application.");
  }

  const applicationId = createdApp.id;

  // Insert manual skills (if any)
  let insertedSkills = [];
  if (Array.isArray(formValues.skills) && formValues.skills.length > 0) {
    const { data: canonicalRows } = await supabase
      .from("canonical_skills")
      .select("id, slug");
    const canonicalBySlug = new Map(
      (canonicalRows || []).map((c) => [c.slug, c])
    );

    const skillRows = buildSkillsInsertRows(
      applicationId,
      formValues.skills,
      canonicalBySlug
    );

    if (skillRows.length > 0) {
      const { data: savedSkills, error: skillsErr } = await supabase
        .from("application_skills")
        .insert(skillRows)
        .select(
          "id, application_id, canonical_skill_id, skill_name, category, requirement_type, priority"
        );
      if (skillsErr) {
        throw toAppError(skillsErr, "Unable to save application skills.");
      }
      insertedSkills = savedSkills ?? [];

      // Evaluate initial skills immediately against global student topic & coding evidence
      const evidenceProfile = await fetchStudentEvidenceProfile(userId);
      const canonicalSlugById = new Map(
        (canonicalRows || []).map((c) => [c.id, c.slug])
      );
      const evaluatedAssessments = evaluateApplicationSkillGaps(
        insertedSkills.map((s) => ({
          ...s,
          skillName: s.skill_name,
          canonicalSlug: s.canonical_skill_id
            ? canonicalSlugById.get(s.canonical_skill_id) || null
            : null,
          requirementType: s.requirement_type,
        })),
        evidenceProfile
      );

      if (evaluatedAssessments.length > 0) {
        const assessmentRows = evaluatedAssessments.map((a) => ({
          application_id: applicationId,
          skill_id: a.skillId,
          learning_status: a.learningStatus,
          evidence_summary: a.evidenceSummary,
          evidence_source: a.evidenceSource,
          proficiency_score: a.proficiencyScore,
          identified_gap: a.identifiedGap,
          recommended_action: a.recommendedAction,
          analyzed_at: new Date().toISOString(),
        }));

        await upsertApplicationSkillAssessments(
          supabase,
          applicationId,
          assessmentRows
        );
      }
    }
  }

  // Insert selection rounds (if any)
  let insertedRounds = [];
  if (Array.isArray(formValues.rounds) && formValues.rounds.length > 0) {
    const roundRows = formValues.rounds
      .filter((r) => r && String(r.roundName || "").trim())
      .map((r, index) => ({
        application_id: applicationId,
        round_name: String(r.roundName).trim().slice(0, 140),
        round_type: r.roundType || "other",
        round_order: index + 1,
        description: String(r.description || "").trim(),
        topics_tested: normalizeStringArray(r.topicsTested),
        expected_difficulty: ["easy", "medium", "hard"].includes(
          r.expectedDifficulty
        )
          ? r.expectedDifficulty
          : "medium",
        scheduled_at: r.scheduledAt || null,
      }));

    if (roundRows.length > 0) {
      const { data: savedRounds, error: roundsErr } = await supabase
        .from("application_rounds")
        .insert(roundRows)
        .select("id, round_name");
      if (roundsErr) {
        throw toAppError(roundsErr, "Unable to save selection rounds.");
      }
      insertedRounds = savedRounds ?? [];
    }
  }

  // Link skills evaluated per round if specified
  if (insertedRounds.length > 0 && insertedSkills.length > 0) {
    const skillIdByLower = new Map(
      insertedSkills.map((s) => [s.skill_name.toLowerCase(), s.id])
    );
    const roundIdByLower = new Map(
      insertedRounds.map((r) => [r.round_name.toLowerCase(), r.id])
    );

    const roundSkillLinks = [];
    for (const r of formValues.rounds || []) {
      const roundId = roundIdByLower.get(String(r.roundName || "").trim().toLowerCase());
      if (!roundId) continue;
      for (const sName of normalizeStringArray(r.skillsEvaluated)) {
        const skillId = skillIdByLower.get(sName.toLowerCase());
        if (skillId) {
          roundSkillLinks.push({
            application_id: applicationId,
            round_id: roundId,
            skill_id: skillId,
          });
        }
      }
    }

    if (roundSkillLinks.length > 0) {
      await insertRoundSkillLinks(supabase, applicationId, roundSkillLinks);
    }
  }

  return mapApplicationRow(createdApp);
}

/**
 * Updates an existing company application, its skills, and selection rounds
 * WITHOUT automatically overwriting any existing preparation roadmap.
 */
export async function updateCompanyApplication(
  expectedUserId,
  applicationId,
  formValues = {}
) {
  if (!applicationId) {
    throw new AppError("Missing application identifier.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const validationErrors = validateCompanyApplicationFields(formValues);
  const firstValidationErr = Object.values(validationErrors)[0];
  if (firstValidationErr) {
    throw new AppError(firstValidationErr, {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  await ensureNoDuplicateApplication(supabase, userId, formValues, applicationId);

  const updatePayload = {
    company_name: formValues.companyName.trim().replace(/\s+/g, " "),
    company_website: normalizeOptionalUrl(formValues.companyWebsite),
    company_logo_url: normalizeOptionalUrl(formValues.companyLogoUrl),
    job_role: formValues.jobRole.trim().replace(/\s+/g, " "),
    job_location: formValues.jobLocation?.trim().replace(/\s+/g, " ") || null,
    employment_type: formValues.employmentType || null,
    job_description: String(formValues.jobDescription || "").trim(),
    role_overview: String(formValues.roleOverview || "").trim(),
    responsibilities: normalizeStringArray(formValues.responsibilities),
    required_qualifications: normalizeStringArray(
      formValues.requiredQualifications
    ),
    preferred_qualifications: normalizeStringArray(
      formValues.preferredQualifications
    ),
    application_url: normalizeOptionalUrl(formValues.applicationUrl),
    application_date:
      formValues.applicationDate || new Date().toISOString().slice(0, 10),
    application_deadline: formValues.applicationDeadline || null,
  };

  if (VALID_APP_STATUSES.has(formValues.applicationStatus)) {
    updatePayload.application_status = formValues.applicationStatus;
  }

  const { data: updatedApp, error: updateErr } = await supabase
    .from("company_applications")
    .update(updatePayload)
    .eq("id", applicationId)
    .eq("user_id", userId)
    .select(APPLICATION_COLUMNS)
    .single();

  if (updateErr) {
    if (updateErr.code === "23505") {
      throw new AppError(
        `Another application for ${formValues.companyName.trim()} — ${formValues.jobRole.trim()} already exists.`,
        {
          code: "DUPLICATE_APPLICATION",
          status: 409,
        }
      );
    }
    throw toAppError(updateErr, "Unable to update company application.");
  }

  // Sync skills if provided
  let savedSkills = [];
  if (Array.isArray(formValues.skills)) {
    const { data: canonicalRows } = await supabase
      .from("canonical_skills")
      .select("id, slug");
    const canonicalBySlug = new Map(
      (canonicalRows || []).map((c) => [c.slug, c])
    );

    const { error: delSkillsErr } = await supabase
      .from("application_skills")
      .delete()
      .eq("application_id", applicationId);
    if (delSkillsErr) {
      throw toAppError(delSkillsErr, "Unable to update application skills.");
    }

    const skillRows = buildSkillsInsertRows(
      applicationId,
      formValues.skills,
      canonicalBySlug
    );
    if (skillRows.length > 0) {
      const { data: insSkills, error: insSkillsErr } = await supabase
        .from("application_skills")
        .insert(skillRows)
        .select(
          "id, application_id, canonical_skill_id, skill_name, category, requirement_type, priority"
        );
      if (insSkillsErr) {
        throw toAppError(insSkillsErr, "Unable to save updated skills.");
      }
      savedSkills = insSkills ?? [];

      // Re-evaluate student evidence assessments so editing skills never wipes skill gap coverage
      const evidenceProfile = await fetchStudentEvidenceProfile(userId);
      const canonicalSlugById = new Map(
        (canonicalRows || []).map((c) => [c.id, c.slug])
      );
      const evaluatedAssessments = evaluateApplicationSkillGaps(
        savedSkills.map((s) => ({
          ...s,
          skillName: s.skill_name,
          canonicalSlug: s.canonical_skill_id
            ? canonicalSlugById.get(s.canonical_skill_id) || null
            : null,
          requirementType: s.requirement_type,
        })),
        evidenceProfile
      );

      if (evaluatedAssessments.length > 0) {
        const assessmentRows = evaluatedAssessments.map((a) => ({
          application_id: applicationId,
          skill_id: a.skillId,
          learning_status: a.learningStatus,
          evidence_summary: a.evidenceSummary,
          evidence_source: a.evidenceSource,
          proficiency_score: a.proficiencyScore,
          identified_gap: a.identifiedGap,
          recommended_action: a.recommendedAction,
          analyzed_at: new Date().toISOString(),
        }));
        await upsertApplicationSkillAssessments(
          supabase,
          applicationId,
          assessmentRows
        );
      }
    }
  }

  // Sync rounds if provided
  let savedRounds = [];
  if (Array.isArray(formValues.rounds)) {
    const { error: delRoundsErr } = await supabase
      .from("application_rounds")
      .delete()
      .eq("application_id", applicationId);
    if (delRoundsErr) {
      throw toAppError(delRoundsErr, "Unable to update selection rounds.");
    }

    const roundRows = formValues.rounds
      .filter((r) => r && String(r.roundName || "").trim())
      .map((r, index) => ({
        application_id: applicationId,
        round_name: String(r.roundName).trim().slice(0, 140),
        round_type: r.roundType || "other",
        round_order: index + 1,
        description: String(r.description || "").trim(),
        topics_tested: normalizeStringArray(r.topicsTested),
        expected_difficulty: ["easy", "medium", "hard"].includes(
          r.expectedDifficulty
        )
          ? r.expectedDifficulty
          : "medium",
        scheduled_at: r.scheduledAt || null,
      }));

    if (roundRows.length > 0) {
      const { data: insRounds, error: insRoundsErr } = await supabase
        .from("application_rounds")
        .insert(roundRows)
        .select("id, round_name");
      if (insRoundsErr) {
        throw toAppError(insRoundsErr, "Unable to save updated selection rounds.");
      }
      savedRounds = insRounds ?? [];
    }
  }

  // Re-create round-skill mappings when rounds and skills were supplied
  if (savedRounds.length > 0 && savedSkills.length > 0) {
    const skillIdByLower = new Map(
      savedSkills.map((s) => [s.skill_name.toLowerCase(), s.id])
    );
    const roundIdByLower = new Map(
      savedRounds.map((r) => [r.round_name.toLowerCase(), r.id])
    );
    const links = [];

    for (const r of formValues.rounds || []) {
      const rId = roundIdByLower.get(String(r.roundName || "").trim().toLowerCase());
      if (!rId) continue;
      for (const sName of normalizeStringArray(r.skillsEvaluated)) {
        const sId = skillIdByLower.get(sName.toLowerCase());
        if (sId) {
          links.push({
            application_id: applicationId,
            round_id: rId,
            skill_id: sId,
          });
        }
      }
    }

    if (links.length > 0) {
      await insertRoundSkillLinks(supabase, applicationId, links);
    }
  }

  return mapApplicationRow(updatedApp);
}

/**
 * Updates only the application_status independently of roadmap preparation progress.
 */
export async function updateApplicationStatus(
  expectedUserId,
  applicationId,
  nextStatus
) {
  if (!VALID_APP_STATUSES.has(nextStatus)) {
    throw new AppError("Unsupported application status.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);

  const { data, error } = await supabase
    .from("company_applications")
    .update({ application_status: nextStatus })
    .eq("id", applicationId)
    .eq("user_id", user.id)
    .select(APPLICATION_COLUMNS)
    .single();

  if (error) {
    throw toAppError(error, "Unable to update application status.");
  }

  await recordRoadmapProgressEvent(supabase, {
    userId: user.id,
    applicationId,
    eventType: "status_updated",
    payload: { applicationStatus: nextStatus },
  });

  return mapApplicationRow(data);
}

/**
 * Deletes a student's company application and all cascaded child records.
 */
export async function deleteCompanyApplication(expectedUserId, applicationId) {
  if (!applicationId) {
    throw new AppError("Missing application identifier.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);

  const { error } = await supabase
    .from("company_applications")
    .delete()
    .eq("id", applicationId)
    .eq("user_id", user.id);

  if (error) {
    throw toAppError(error, "Unable to delete company application.");
  }

  return { deleted: true, applicationId };
}

/**
 * Reorders selection rounds transactionally via the reorder_application_rounds RPC.
 */
export async function reorderApplicationRounds(
  expectedUserId,
  applicationId,
  orderedRoundIds
) {
  if (!applicationId || !Array.isArray(orderedRoundIds) || orderedRoundIds.length === 0) {
    throw new AppError("Invalid round ordering payload.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase } = await requireAuthenticatedSessionUser(expectedUserId);
  const { data, error } = await supabase.rpc("reorder_application_rounds", {
    p_application_id: applicationId,
    p_round_ids: orderedRoundIds,
  });

  if (error) {
    throw toAppError(error, "Unable to reorder selection rounds.");
  }

  return data ?? [];
}

/**
 * Runs AI / JD analysis + student evidence gap evaluation and persists the structured
 * requirements, skills, round mappings, and skill assessments.
 * Accepts optional user-reviewed overrides so students can review/edit extracted results.
 */
export async function runApplicationAnalysis(
  expectedUserId,
  applicationId,
  { reviewedAnalysis = null } = {}
) {
  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const detail = await fetchCompanyApplicationDetail(userId, applicationId);
  if (!detail) {
    throw new AppError("Company application not found.", {
      code: "NOT_FOUND",
      status: 404,
    });
  }

  const { application, skills, rounds } = detail;

  const manualOnlySkills = skills.filter(
    (s) => s.source === "manual" || s.source === "edited"
  );

  let analysisResult;
  try {
    analysisResult = reviewedAnalysis
      ? reviewedAnalysis
      : await analyzeJobApplicationWithProvider({
          applicationId,
          companyName: application.companyName,
          jobRole: application.jobRole,
          jobDescription: application.jobDescription,
          roleOverview: application.roleOverview,
          responsibilities: application.responsibilities,
          requiredQualifications: application.requiredQualifications,
          preferredQualifications: application.preferredQualifications,
          manualSkills: manualOnlySkills,
          rounds,
        });
  } catch (err) {
    const appErr = toAppError(
      err,
      "Unable to extract skills from job description."
    );
    await supabase
      .from("company_applications")
      .update({
        analysis_status: "failed",
        analysis_metadata: {
          ...application.analysisMetadata,
          error: appErr.message,
          failedAt: new Date().toISOString(),
        },
      })
      .eq("id", applicationId)
      .eq("user_id", userId);
    throw appErr;
  }

  // Persist updated extracted overview, responsibilities, qualifications, and metadata
  const { error: appUpdateErr } = await supabase
    .from("company_applications")
    .update({
      role_overview: analysisResult.roleOverview || application.roleOverview,
      responsibilities:
        analysisResult.responsibilities?.length > 0
          ? analysisResult.responsibilities
          : application.responsibilities,
      required_qualifications:
        analysisResult.requiredQualifications?.length > 0
          ? analysisResult.requiredQualifications
          : application.requiredQualifications,
      preferred_qualifications:
        analysisResult.preferredQualifications?.length > 0
          ? analysisResult.preferredQualifications
          : application.preferredQualifications,
      analysis_status: "analyzed",
      analysis_ambiguities: analysisResult.ambiguities || [],
      analysis_metadata: {
        analysisSource: analysisResult.analysisSource || "ai_provider",
        provider: analysisResult.provider || null,
        model: analysisResult.model || null,
        fallbackUsed: Boolean(analysisResult.fallbackUsed),
        fallbackReason: analysisResult.fallbackReason || null,
        notice: analysisResult.notice || null,
        error: null,
      },
      last_analyzed_at: new Date().toISOString(),
    })
    .eq("id", applicationId)
    .eq("user_id", userId);

  if (appUpdateErr) {
    throw toAppError(appUpdateErr, "Unable to save job analysis results.");
  }

  // Persist normalized application_skills while preserving existing skills if extraction returns empty
  const { data: canonicalRows } = await supabase
    .from("canonical_skills")
    .select("id, slug");
  const canonicalBySlug = new Map(
    (canonicalRows || []).map((c) => [c.slug, c])
  );

  const hasReviewedSkills = Boolean(
    reviewedAnalysis && Array.isArray(reviewedAnalysis.skills)
  );

  const normalizedExtractedSkills = (analysisResult.skills || []).map((s) => ({
    ...s,
    source: ["manual", "ai_extracted", "edited"].includes(s?.source)
      ? s.source
      : "ai_extracted",
  }));
  const mergedInputSkills = hasReviewedSkills
    ? normalizedExtractedSkills
    : normalizedExtractedSkills.length > 0
      ? [...manualOnlySkills, ...normalizedExtractedSkills]
      : skills;

  const skillRows = buildSkillsInsertRows(
    applicationId,
    mergedInputSkills,
    canonicalBySlug
  );

  let persistedSkills = [];
  if (hasReviewedSkills || skillRows.length > 0) {
    const { error: clearSkillsErr } = await supabase
      .from("application_skills")
      .delete()
      .eq("application_id", applicationId);
    if (clearSkillsErr) {
      throw toAppError(clearSkillsErr, "Unable to refresh analyzed skills.");
    }

    if (skillRows.length > 0) {
      const { data: insertedSkills, error: insErr } = await supabase
        .from("application_skills")
        .insert(skillRows)
        .select(
          "id, application_id, canonical_skill_id, skill_name, category, requirement_type, priority, description, technical_competencies, source"
        );
      if (insErr) {
        throw toAppError(insErr, "Unable to persist analyzed skills.");
      }
      persistedSkills = insertedSkills ?? [];
    }
  }

  // Map skills to supplied selection rounds (never inventing rounds)
  const roundIdByName = new Map(
    rounds.map((r) => [r.roundName.toLowerCase(), r.id])
  );
  const skillIdByName = new Map(
    persistedSkills.map((s) => [s.skill_name.toLowerCase(), s.id])
  );
  const roundSkillRows = [];

  for (const analyzedSkill of analysisResult.skills || []) {
    const sId = skillIdByName.get(
      String(analyzedSkill.skillName || "").trim().toLowerCase()
    );
    if (!sId) continue;
    for (const rName of analyzedSkill.relevantRounds || []) {
      const rId = roundIdByName.get(String(rName).trim().toLowerCase());
      if (rId) {
        roundSkillRows.push({
          application_id: applicationId,
          round_id: rId,
          skill_id: sId,
        });
      }
    }
  }

  if (roundSkillRows.length > 0) {
    await insertRoundSkillLinks(supabase, applicationId, roundSkillRows);
  }

  // Evaluate student profile evidence & skill gaps
  const evidenceProfile = await fetchStudentEvidenceProfile(userId);
  const canonicalSlugById = new Map(
    (canonicalRows || []).map((c) => [c.id, c.slug])
  );
  const evaluatedAssessments = evaluateApplicationSkillGaps(
    persistedSkills.map((s) => ({
      ...s,
      skillName: s.skill_name,
      canonicalSlug: s.canonical_skill_id
        ? canonicalSlugById.get(s.canonical_skill_id) || null
        : null,
      requirementType: s.requirement_type,
    })),
    evidenceProfile
  );

  if (evaluatedAssessments.length > 0) {
    const assessmentRows = evaluatedAssessments.map((a) => ({
      application_id: applicationId,
      skill_id: a.skillId,
      learning_status: a.learningStatus,
      evidence_summary: a.evidenceSummary,
      evidence_source: a.evidenceSource,
      proficiency_score: a.proficiencyScore,
      identified_gap: a.identifiedGap,
      recommended_action: a.recommendedAction,
      analyzed_at: new Date().toISOString(),
    }));

    await upsertApplicationSkillAssessments(
      supabase,
      applicationId,
      assessmentRows
    );
  }

  return {
    analysis: analysisResult,
    skills: persistedSkills,
    assessments: evaluatedAssessments,
  };
}

/**
 * Generates a preview diff for roadmap regeneration without mutating database state.
 */
export async function previewRoadmapRegeneration(expectedUserId, applicationId) {
  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const detail = await fetchCompanyApplicationDetail(user.id, applicationId);
  if (!detail) {
    throw new AppError("Company application not found.", {
      code: "NOT_FOUND",
      status: 404,
    });
  }

  const evidenceProfile = await fetchStudentEvidenceProfile(user.id);
  const freshAssessments = evaluateApplicationSkillGaps(
    detail.skills,
    evidenceProfile
  );

  const [mappingsRes, roadmapItemsRes] = await Promise.all([
    supabase
      .from("roadmap_topic_mappings")
      .select("canonical_skill_id, keyword_pattern, linked_module, roadmap_item_id, category_group, difficulty, priority_order"),
    supabase.from("roadmap_items").select("id, slug, domain"),
  ]);

  const nextPlan = generatePersonalizedRoadmapPlan({
    application: detail.application,
    skills: detail.skills,
    assessments: freshAssessments,
    rounds: detail.rounds,
    roundSkills: detail.roundSkills,
    existingRoadmap: detail.roadmap,
    dbMappings: mappingsRes?.error ? [] : mappingsRes?.data ?? [],
    roadmapItems: roadmapItemsRes?.error ? [] : roadmapItemsRes?.data ?? [],
  });

  const diff = computeRoadmapDiff(detail.roadmap, nextPlan);
  return {
    nextPlan,
    diff,
    assessments: freshAssessments,
  };
}

/**
 * Generates or regenerates the personalized preparation roadmap for a company application.
 * Preserves completed topics and student notes during regeneration when confirmed.
 */
export async function generateOrRegenerateApplicationRoadmap(
  expectedUserId,
  applicationId,
  { confirmRegenerate = false, useAiEnrichment = true } = {}
) {
  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const detail = await fetchCompanyApplicationDetail(userId, applicationId);
  if (!detail) {
    throw new AppError("Company application not found.", {
      code: "NOT_FOUND",
      status: 404,
    });
  }

  if (detail.roadmap && !confirmRegenerate) {
    throw new AppError(
      "Confirmation is required before regenerating an existing preparation roadmap.",
      {
        code: "CONFIRMATION_REQUIRED",
        status: 409,
      }
    );
  }

  const evidenceProfile = await fetchStudentEvidenceProfile(userId);
  const freshAssessments = evaluateApplicationSkillGaps(
    detail.skills,
    evidenceProfile
  );

  // Persist refreshed assessments
  if (freshAssessments.length > 0) {
    const assessmentRows = freshAssessments.map((a) => ({
      application_id: applicationId,
      skill_id: a.skillId,
      learning_status: a.learningStatus,
      evidence_summary: a.evidenceSummary,
      evidence_source: a.evidenceSource,
      proficiency_score: a.proficiencyScore,
      identified_gap: a.identifiedGap,
      recommended_action: a.recommendedAction,
      analyzed_at: new Date().toISOString(),
    }));

    await upsertApplicationSkillAssessments(
      supabase,
      applicationId,
      assessmentRows
    );
  }

  const [mappingsRes, roadmapItemsRes] = await Promise.all([
    supabase
      .from("roadmap_topic_mappings")
      .select("canonical_skill_id, keyword_pattern, linked_module, roadmap_item_id, category_group, difficulty, priority_order"),
    supabase.from("roadmap_items").select("id, slug, domain"),
  ]);

  const baselinePlan = generatePersonalizedRoadmapPlan({
    application: detail.application,
    skills: detail.skills,
    assessments: freshAssessments,
    rounds: detail.rounds,
    roundSkills: detail.roundSkills,
    existingRoadmap: detail.roadmap,
    dbMappings: mappingsRes?.error ? [] : mappingsRes?.data ?? [],
    roadmapItems: roadmapItemsRes?.error ? [] : roadmapItemsRes?.data ?? [],
  });

  const enrichment = useAiEnrichment
    ? await enrichApplicationPreparationWithProvider({
        applicationId,
        companyName: detail.application.companyName,
        jobRole: detail.application.jobRole,
        jobDescription: detail.application.jobDescription,
        skills: detail.skills,
        assessments: freshAssessments,
        rounds: detail.rounds,
        plan: baselinePlan,
      })
    : null;

  const plan = applyGeminiRoadmapEnrichment(baselinePlan, enrichment);

  // Merge AI-enriched skill-gap explanations/recommendations without altering verified learningStatus or evidence
  if (enrichment?.enriched && enrichment.skillGapInsights.length > 0 && freshAssessments.length > 0) {
    const insightBySkillName = new Map(
      enrichment.skillGapInsights
        .filter((i) => i?.skillName)
        .map((i) => [i.skillName.trim().toLowerCase(), i])
    );

    const enrichedAssessmentRows = [];
    for (const a of freshAssessments) {
      const insight = insightBySkillName.get(
        String(a.skillName || "").trim().toLowerCase()
      );
      if (!insight) continue;
      enrichedAssessmentRows.push({
        application_id: applicationId,
        skill_id: a.skillId,
        learning_status: a.learningStatus,
        evidence_summary: a.evidenceSummary,
        evidence_source: a.evidenceSource,
        proficiency_score: a.proficiencyScore,
        identified_gap: insight.identifiedGap || a.identifiedGap,
        recommended_action: insight.recommendedAction || a.recommendedAction,
        analyzed_at: new Date().toISOString(),
      });
    }

    if (enrichedAssessmentRows.length > 0) {
      await upsertApplicationSkillAssessments(
        supabase,
        applicationId,
        enrichedAssessmentRows
      );
    }
  }

  let roadmapId = detail.roadmap?.id || null;
  let nextVersion = 1;

  if (roadmapId) {
    nextVersion = (detail.roadmap.generationVersion || 1) + 1;
    const { error: rmUpdateErr } = await supabase
      .from("application_roadmaps")
      .update({
        generation_version: nextVersion,
        summary: plan.summary,
        generated_at: new Date().toISOString(),
      })
      .eq("id", roadmapId)
      .eq("user_id", userId);

    if (rmUpdateErr) {
      throw toAppError(rmUpdateErr, "Unable to update application roadmap.");
    }

    // Clear old modules (cascades topics + resources) and insert regenerated modules preserving completed state
    const { error: delModsErr } = await supabase
      .from("application_roadmap_modules")
      .delete()
      .eq("roadmap_id", roadmapId);
    if (delModsErr) {
      throw toAppError(delModsErr, "Unable to replace roadmap modules.");
    }
  } else {
    const { data: createdRm, error: rmCreateErr } = await supabase
      .from("application_roadmaps")
      .insert({
        application_id: applicationId,
        user_id: userId,
        generation_version: 1,
        status: "active",
        summary: plan.summary,
      })
      .select("id")
      .single();

    if (rmCreateErr) {
      throw toAppError(rmCreateErr, "Unable to create application roadmap.");
    }
    roadmapId = createdRm.id;
  }

  for (const mod of plan.modules) {
    const { data: insertedMod, error: modErr } = await supabase
      .from("application_roadmap_modules")
      .insert({
        roadmap_id: roadmapId,
        phase_key: mod.phaseKey,
        title: mod.title,
        description: mod.description,
        sequence_order: mod.sequenceOrder,
        priority: mod.priority,
      })
      .select("id")
      .single();

    if (modErr) {
      throw toAppError(modErr, "Unable to create roadmap learning module.");
    }

    for (const topic of mod.topics) {
      const { data: insertedTopic, error: topicErr } = await supabase
        .from("application_roadmap_topics")
        .insert({
          module_id: insertedMod.id,
          roadmap_id: roadmapId,
          application_id: applicationId,
          canonical_skill_id: topic.canonicalSkillId || null,
          skill_id: topic.skillId || null,
          topic_name: topic.topicName,
          category_group: topic.categoryGroup || "Company-Specific Preparation",
          difficulty: topic.difficulty || "medium",
          linked_module: topic.linkedModule || null,
          linked_roadmap_item_id: topic.linkedRoadmapItemId || null,
          linked_topic_slug: topic.linkedTopicSlug || null,
          description: topic.description,
          subtopics: topic.subtopics || [],
          learning_status: topic.learningStatus,
          completion_status: topic.completionStatus,
          priority: topic.priority,
          estimated_duration_minutes: topic.estimatedDurationMinutes,
          practice_questions: topic.practiceQuestions || [],
          assessment_checkpoints: topic.assessmentCheckpoints || [],
          related_requirements: topic.relatedRequirements || [],
          related_rounds: topic.relatedRounds || [],
          student_notes: topic.studentNotes || "",
          is_completed: Boolean(topic.isCompleted),
          completed_at: topic.isCompleted ? topic.completedAt || null : null,
          revision_completed_at: topic.revisionCompletedAt || null,
          sequence_order: topic.sequenceOrder,
        })
        .select("id")
        .single();

      if (topicErr) {
        throw toAppError(topicErr, "Unable to save roadmap learning topic.");
      }

      if (Array.isArray(topic.resources) && topic.resources.length > 0) {
        const resourceRows = topic.resources.map((res) => ({
          topic_id: insertedTopic.id,
          resource_title: res.resourceTitle,
          resource_url: res.resourceUrl,
          resource_type: res.resourceType || "internal_module",
        }));

        await supabase
          .from("application_roadmap_topic_resources")
          .insert(resourceRows);
      }
    }
  }

  await recordRoadmapProgressEvent(supabase, {
    userId,
    applicationId,
    eventType: detail.roadmap ? "roadmap_regenerated" : "roadmap_generated",
    eventKey: `gen:${applicationId}:v${nextVersion}`,
    payload: {
      generationVersion: nextVersion,
      totalTopics: plan.summary.totalTopics,
    },
  });

  return fetchCompanyApplicationDetail(userId, applicationId);
}

/**
 * Updates completion, optional revision, or student notes for a roadmap topic,
 * logs an idempotent progress event, and synchronizes global canonical progress
 * across other company applications.
 */
export async function updateApplicationTopicProgress(
  expectedUserId,
  {
    applicationId,
    topicId,
    isCompleted,
    completionStatus,
    studentNotes,
    markRevised = false,
  } = {}
) {
  if (!applicationId || !topicId) {
    throw new AppError("Missing roadmap topic identifier.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const updateFields = {};
  if (typeof isCompleted === "boolean") {
    updateFields.is_completed = isCompleted;
    updateFields.completion_status = isCompleted
      ? "completed"
      : completionStatus || "pending";
  } else if (completionStatus) {
    updateFields.completion_status = completionStatus;
  }

  if (typeof studentNotes === "string") {
    updateFields.student_notes = studentNotes.slice(0, 4000);
  }

  if (markRevised) {
    updateFields.revision_completed_at = new Date().toISOString();
    updateFields.is_completed = true;
    updateFields.completion_status = "completed";
  }

  const { data: updatedTopic, error } = await supabase
    .from("application_roadmap_topics")
    .update(updateFields)
    .eq("id", topicId)
    .eq("application_id", applicationId)
    .select(
      "id, canonical_skill_id, linked_module, linked_roadmap_item_id, linked_topic_slug, topic_name, is_completed, completion_status, completed_at, revision_completed_at, student_notes"
    )
    .single();

  if (error) {
    throw toAppError(error, "Unable to update topic progress.");
  }

  // Bidirectional sync: if linked to a Technical or Aptitude roadmap_item, sync shared student_roadmap_progress
  if (
    updatedTopic.linked_roadmap_item_id &&
    (markRevised || typeof isCompleted === "boolean" || completionStatus)
  ) {
    try {
      const nextSharedStatus =
        updatedTopic.is_completed || updatedTopic.completion_status === "completed"
          ? "completed"
          : updatedTopic.completion_status === "in_progress"
            ? "in_progress"
            : "not_started";
      const { data: itemRow } = await supabase
        .from("roadmap_items")
        .select("id, roadmap_id")
        .eq("id", updatedTopic.linked_roadmap_item_id)
        .maybeSingle();
      if (itemRow?.roadmap_id) {
        const { data: existingProg } = await supabase
          .from("student_roadmap_progress")
          .select("id, status")
          .eq("user_id", userId)
          .eq("roadmap_item_id", itemRow.id)
          .maybeSingle();
        if (existingProg?.id) {
          await supabase
            .from("student_roadmap_progress")
            .update({ status: nextSharedStatus })
            .eq("id", existingProg.id)
            .eq("user_id", userId);
        } else if (nextSharedStatus !== "not_started") {
          await supabase.from("student_roadmap_progress").insert({
            user_id: userId,
            roadmap_id: itemRow.roadmap_id,
            roadmap_item_id: itemRow.id,
            status: nextSharedStatus,
          });
        }
      }
    } catch {
      // Preserve primary application topic update even if shared sync fails in mocked/offline context
    }
  }

  if (markRevised || typeof isCompleted === "boolean" || completionStatus) {
    const eventType = markRevised
      ? "topic_revised"
      : isCompleted
        ? "topic_completed"
        : completionStatus === "in_progress"
          ? "topic_in_progress"
          : "topic_reopened";

    await recordRoadmapProgressEvent(supabase, {
      userId,
      applicationId,
      topicId,
      canonicalSkillId: updatedTopic.canonical_skill_id || null,
      eventType,
      payload: { topicName: updatedTopic.topic_name },
    });

    if (updatedTopic.canonical_skill_id || updatedTopic.linked_roadmap_item_id) {
      await syncGlobalProgressAcrossApplications(userId, {
        triggerSource: eventType,
        extraCompletedCanonicalIds:
          (isCompleted || markRevised) && updatedTopic.canonical_skill_id
            ? [updatedTopic.canonical_skill_id]
            : [],
      });
    }
  }

  return updatedTopic;
}
