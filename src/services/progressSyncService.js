import { CANONICAL_SKILL_TAXONOMY } from "../shared/constants/companyApplications.js";
import { toAppError } from "../shared/errors.js";
import { getSupabase } from "../shared/supabaseRegistry.js";
import { evaluateSkillGap } from "./skillGapService.js";
import {
  collectEvidenceForSkill,
  fetchStudentEvidenceProfile,
} from "./studentEvidenceService.js";

/**
 * Pure helper computing updated global skill progress rows from a StudentEvidenceProfile
 * plus any newly completed company roadmap topics.
 */
export function computeGlobalSkillUpserts({
  userId,
  evidenceProfile,
  completedTopicCanonicalIds = [],
}) {
  const completedCanonicalSet = new Set(completedTopicCanonicalIds);
  const upserts = [];
  const nowIso = new Date().toISOString();

  for (const [slug, canonicalRow] of evidenceProfile.canonicalBySlug.entries()) {
    const taxonomyEntry =
      CANONICAL_SKILL_TAXONOMY.find((t) => t.slug === slug) || null;
    const ev = collectEvidenceForSkill(
      {
        skillName: canonicalRow.name || taxonomyEntry?.name || slug,
        canonicalSlug: slug,
      },
      evidenceProfile
    );

    const existing = evidenceProfile.globalSkillBySlug.get(slug) || null;
    const totalMappedTopics = ev.matchedRoadmaps.length;
    const completedRoadmapCount = ev.completedRoadmaps.length;
    const inProgressRoadmapCount = ev.inProgressRoadmaps.length;
    const allTopicsCompleted =
      totalMappedTopics > 0 && completedRoadmapCount === totalMappedTopics;
    const solvedCodingCount = ev.solvedCoding.length;
    const attemptedCodingCount = ev.attemptedOnlyCoding.length;
    const aptAttempts = ev.matchedAptitudeAttempts.length;
    const aptCorrect = ev.correctAptitudeAttempts.length;
    const aptAccuracy =
      aptAttempts > 0 ? Math.round((aptCorrect / aptAttempts) * 100) : null;
    const reviewedInterview = ev.reviewedInterviewCount;
    const completedStudyCount = ev.completedStudyTasks?.length || 0;
    const inProgressStudyCount = ev.inProgressStudyTasks?.length || 0;
    const topicCompletedNow = completedCanonicalSet.has(canonicalRow.id);

    const hasAny =
      completedRoadmapCount > 0 ||
      inProgressRoadmapCount > 0 ||
      solvedCodingCount > 0 ||
      attemptedCodingCount > 0 ||
      aptAttempts > 0 ||
      reviewedInterview > 0 ||
      ev.attemptedInterviewCount > 0 ||
      completedStudyCount > 0 ||
      inProgressStudyCount > 0 ||
      topicCompletedNow;

    if (!hasAny && !existing) {
      continue;
    }

    let globalStatus = existing?.global_status || "not_started";
    if (aptAttempts > 0 && aptAccuracy < 60) {
      globalStatus = "needs_revision";
    } else if (
      allTopicsCompleted ||
      (totalMappedTopics === 0 && completedRoadmapCount > 0) ||
      solvedCodingCount >= 2 ||
      reviewedInterview >= 2 ||
      topicCompletedNow ||
      (aptAttempts >= 2 && aptAccuracy >= 70)
    ) {
      globalStatus = "covered";
    } else if (hasAny) {
      globalStatus = "in_progress";
    }

    let evidenceScore = existing?.evidence_score ?? null;
    if (aptAccuracy !== null) {
      evidenceScore = aptAccuracy;
    } else if (solvedCodingCount > 0 && ev.matchedCodingQuestions.length > 0) {
      evidenceScore = Math.min(
        100,
        Math.round(
          (solvedCodingCount / Math.min(ev.matchedCodingQuestions.length, 4)) * 100
        )
      );
    } else if (globalStatus === "covered" && evidenceScore === null) {
      evidenceScore = 80;
    }

    upserts.push({
      existingId: existing?.id || null,
      user_id: userId,
      canonical_skill_id: canonicalRow.id,
      global_status: globalStatus,
      evidence_score: evidenceScore,
      evidence_summary: {
        ...(existing?.evidence_summary?.selfDeclared
          ? {
              selfDeclared: true,
              proficiencyLabel:
                existing.evidence_summary.proficiencyLabel || "Familiar",
            }
          : {}),
        roadmapItemsCompleted: completedRoadmapCount,
        codingSolvedCount: solvedCodingCount,
        codingDraftCount: attemptedCodingCount,
        assessmentAttempts: aptAttempts,
        assessmentAccuracy: aptAccuracy,
        interviewReviewedCount: reviewedInterview,
        studyTasksCompleted: completedStudyCount,
        companyTopicsCompleted: topicCompletedNow,
      },
      last_synced_at: nowIso,
    });
  }

  return upserts;
}

/**
 * Records an idempotent roadmap progress event (ignoring duplicate event_key collisions).
 */
export async function recordRoadmapProgressEvent(
  supabase,
  {
    userId,
    applicationId = null,
    topicId = null,
    canonicalSkillId = null,
    eventType,
    eventKey = null,
    payload = {},
  }
) {
  if (!userId || !eventType) return null;

  const { data, error } = await supabase
    .from("roadmap_progress_events")
    .insert({
      user_id: userId,
      application_id: applicationId,
      topic_id: topicId,
      canonical_skill_id: canonicalSkillId,
      event_type: eventType,
      event_key: eventKey,
      payload,
    })
    .select("id, event_type, created_at")
    .single();

  if (error) {
    // 23505 = duplicate event_key, safely ignore idempotent duplicate
    if (error.code === "23505") {
      return null;
    }
    throw toAppError(error, "Unable to record preparation progress event.");
  }

  return data;
}

/**
 * Synchronizes global PlacementPilot learning records (roadmaps, coding, aptitude,
 * interview prep, and completed company topics) into `student_skill_progress` AND
 * re-evaluates all company applications' skill assessments and roadmap topic statuses
 * without overwriting company-specific priorities or existing student completion/notes.
 */
export async function syncGlobalProgressAcrossApplications(
  userId,
  { triggerSource = "manual", extraCompletedCanonicalIds = [] } = {}
) {
  if (!userId) return { updatedSkillsCount: 0, updatedTopicsCount: 0 };
  const supabase = getSupabase();

  const evidenceProfile = await fetchStudentEvidenceProfile(userId);
  const upserts = computeGlobalSkillUpserts({
    userId,
    evidenceProfile,
    completedTopicCanonicalIds: extraCompletedCanonicalIds,
  });

  // Persist global student_skill_progress updates respecting column-level UPDATE grants
  let updatedSkillsCount = 0;
  for (const row of upserts) {
    if (row.existingId) {
      const { error } = await supabase
        .from("student_skill_progress")
        .update({
          global_status: row.global_status,
          evidence_score: row.evidence_score,
          evidence_summary: row.evidence_summary,
          last_synced_at: row.last_synced_at,
        })
        .eq("id", row.existingId)
        .eq("user_id", userId);
      if (error) {
        throw toAppError(error, "Unable to sync global skill progress.");
      }
      updatedSkillsCount += 1;
    } else {
      const { error } = await supabase.from("student_skill_progress").insert({
        user_id: row.user_id,
        canonical_skill_id: row.canonical_skill_id,
        global_status: row.global_status,
        evidence_score: row.evidence_score,
        evidence_summary: row.evidence_summary,
        last_synced_at: row.last_synced_at,
      });
      if (error && error.code !== "23505") {
        throw toAppError(error, "Unable to initialize global skill progress.");
      }
      updatedSkillsCount += 1;
    }
  }

  // Re-fetch updated evidence profile so globalSkillBySlug reflects newly persisted rows
  const refreshedEvidence =
    upserts.length > 0 ? await fetchStudentEvidenceProfile(userId) : evidenceProfile;

  // Fetch student's applications, skills, assessments, and roadmap topics
  const { data: apps, error: appsError } = await supabase
    .from("company_applications")
    .select("id")
    .eq("user_id", userId);

  if (appsError) {
    throw toAppError(appsError, "Unable to load company applications for sync.");
  }

  if (!apps || apps.length === 0) {
    return { updatedSkillsCount, updatedTopicsCount: 0 };
  }

  const appIds = apps.map((a) => a.id);

  const [skillsRes, assessmentsRes, topicsRes] = await Promise.all([
    supabase
      .from("application_skills")
      .select("id, application_id, canonical_skill_id, skill_name, category, requirement_type, priority")
      .in("application_id", appIds),
    supabase
      .from("application_skill_assessments")
      .select("id, application_id, skill_id, learning_status, evidence_summary")
      .in("application_id", appIds),
    supabase
      .from("application_roadmap_topics")
      .select(
        "id, application_id, skill_id, canonical_skill_id, linked_module, linked_roadmap_item_id, linked_topic_slug, topic_name, learning_status, completion_status, is_completed"
      )
      .in("application_id", appIds),
  ]);

  const firstErr = [
    skillsRes.error,
    assessmentsRes.error,
    topicsRes.error,
  ].filter(Boolean)[0];

  if (firstErr) {
    throw toAppError(firstErr, "Unable to inspect company roadmap records for sync.");
  }

  const canonicalSlugById = new Map();
  for (const [slug, c] of refreshedEvidence.canonicalBySlug.entries()) {
    canonicalSlugById.set(c.id, slug);
  }

  const assessmentBySkillId = new Map(
    (assessmentsRes.data || []).map((a) => [a.skill_id, a])
  );

  const evaluatedBySkillId = new Map();
  let updatedTopicsCount = 0;

  for (const skill of skillsRes.data || []) {
    const canonicalSlug = skill.canonical_skill_id
      ? canonicalSlugById.get(skill.canonical_skill_id) || null
      : null;

    const evaluated = evaluateSkillGap(
      {
        ...skill,
        canonicalSlug,
      },
      refreshedEvidence
    );
    evaluatedBySkillId.set(skill.id, evaluated);

    const existingAssessment = assessmentBySkillId.get(skill.id);
    if (
      existingAssessment &&
      (existingAssessment.learning_status !== evaluated.learningStatus ||
        existingAssessment.evidence_summary !== evaluated.evidenceSummary)
    ) {
      await supabase
        .from("application_skill_assessments")
        .update({
          learning_status: evaluated.learningStatus,
          evidence_summary: evaluated.evidenceSummary,
          evidence_source: evaluated.evidenceSource,
          proficiency_score: evaluated.proficiencyScore,
          identified_gap: evaluated.identifiedGap,
          recommended_action: evaluated.recommendedAction,
          analyzed_at: new Date().toISOString(),
        })
        .eq("id", existingAssessment.id);
    } else if (!existingAssessment) {
      await supabase.from("application_skill_assessments").insert({
        application_id: skill.application_id,
        skill_id: skill.id,
        learning_status: evaluated.learningStatus,
        evidence_summary: evaluated.evidenceSummary,
        evidence_source: evaluated.evidenceSource,
        proficiency_score: evaluated.proficiencyScore,
        identified_gap: evaluated.identifiedGap,
        recommended_action: evaluated.recommendedAction,
        analyzed_at: new Date().toISOString(),
      });
    }
  }

  const roadmapEntryById = new Map(
    (refreshedEvidence.roadmapEntries || []).map((entry) => [entry.id, entry])
  );
  const roadmapEntryBySlug = new Map(
    (refreshedEvidence.roadmapEntries || [])
      .filter((entry) => entry.slug)
      .map((entry) => [entry.slug, entry])
  );
  const extraCompletedSet = new Set(extraCompletedCanonicalIds || []);

  for (const topic of topicsRes.data || []) {
    const linkedRoadmapEntry =
      (topic.linked_roadmap_item_id &&
        roadmapEntryById.get(topic.linked_roadmap_item_id)) ||
      (topic.linked_topic_slug &&
        roadmapEntryBySlug.get(topic.linked_topic_slug)) ||
      null;

    let nextLearningStatus = null;
    if (topic.skill_id && evaluatedBySkillId.has(topic.skill_id)) {
      nextLearningStatus = evaluatedBySkillId.get(topic.skill_id).learningStatus;
    } else if (topic.canonical_skill_id) {
      const slug = canonicalSlugById.get(topic.canonical_skill_id) || null;
      const evaluated = evaluateSkillGap(
        { skillName: topic.topic_name, canonicalSlug: slug, priority: "high" },
        refreshedEvidence
      );
      nextLearningStatus = evaluated.learningStatus;
    }

    const updatePayload = {};

    // Direct Technical / Aptitude topic completion propagates immediately to all linked roadmaps
    if (linkedRoadmapEntry?.status === "completed") {
      nextLearningStatus = "covered";
      if (!topic.is_completed || topic.completion_status !== "completed") {
        updatePayload.is_completed = true;
        updatePayload.completion_status = "completed";
      }
    } else if (linkedRoadmapEntry?.status === "in_progress") {
      if (!nextLearningStatus || nextLearningStatus === "new" || nextLearningStatus === "unknown") {
        nextLearningStatus = "partially_mastered";
      }
      if (!topic.is_completed && topic.completion_status === "pending") {
        updatePayload.completion_status = "in_progress";
      }
    } else if (
      nextLearningStatus === "covered" &&
      !topic.is_completed &&
      topic.completion_status === "pending"
    ) {
      const canonicalCompletedNow =
        topic.canonical_skill_id && extraCompletedSet.has(topic.canonical_skill_id);
      if (canonicalCompletedNow) {
        updatePayload.is_completed = true;
        updatePayload.completion_status = "completed";
      } else {
        updatePayload.completion_status = "optional_revision";
      }
    }

    if (nextLearningStatus && nextLearningStatus !== topic.learning_status) {
      updatePayload.learning_status = nextLearningStatus;
    }

    if (Object.keys(updatePayload).length > 0) {
      const { error: topicUpdateError } = await supabase
        .from("application_roadmap_topics")
        .update(updatePayload)
        .eq("id", topic.id);

      if (!topicUpdateError) {
        updatedTopicsCount += 1;
      }
    }
  }

  if (updatedTopicsCount > 0) {
    await recordRoadmapProgressEvent(supabase, {
      userId,
      eventType: "global_sync",
      eventKey: `sync:${triggerSource}:${new Date().toISOString().slice(0, 16)}`,
      payload: {
        triggerSource,
        updatedSkillsCount,
        updatedTopicsCount,
      },
    });
  }

  return { updatedSkillsCount, updatedTopicsCount };
}

/**
 * Non-blocking wrapper used by existing PlacementPilot module hooks to keep
 * company roadmaps synchronized after roadmap, coding, aptitude, interview,
 * or profile updates without disrupting primary flows when unconfigured.
 */
export async function safeSyncGlobalProgress(userId, triggerSource) {
  try {
    return await syncGlobalProgressAcrossApplications(userId, {
      triggerSource,
    });
  } catch {
    return { updatedSkillsCount: 0, updatedTopicsCount: 0 };
  }
}
