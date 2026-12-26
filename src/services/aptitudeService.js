import {
  APTITUDE_MODULES,
  getAptitudeTopicCurriculum,
} from "../data/aptitudeResources.js";
import {
  APTITUDE_COMPLETION_THRESHOLDS,
  evaluateAptitudeThreshold,
} from "../shared/constants/roadmapMappings.js";
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_LEVELS,
} from "../shared/constants/difficulty.js";
import { AppError, toAppError } from "../shared/errors.js";
import { getSupabase } from "../shared/supabaseRegistry.js";
import { calculateCompletionRate } from "../shared/utils/score.js";
import { updateRoadmapItemProgress } from "./roadmapService.js";

export const APTITUDE_CATEGORIES = [
  "Quantitative Aptitude",
  "Logical Reasoning",
  "Verbal Ability",
  "Data Interpretation",
  "Analytical Reasoning",
];

const APTITUDE_CATEGORY_SEQUENCE = [
  "Quantitative Aptitude",
  "Logical Reasoning",
  "Verbal Ability",
];

// Explicitly excludes answer_explanation (which is revoked in DB and stored in aptitude_answer_keys).
const QUESTION_COLUMNS =
  "id, slug, title, prompt, domain, difficulty, company_tag, options, is_published, roadmap_item_id, canonical_skill_id, created_at, updated_at";
const ATTEMPT_COLUMNS =
  "id, user_id, question_id, status, score, is_correct, evaluated_at, time_spent_seconds, submitted_answer, created_at, updated_at";
const BOOKMARK_COLUMNS =
  "id, user_id, target_type, question_id, roadmap_item_id, private_note, created_at, updated_at";
const ROADMAP_COLUMNS =
  "id, slug, title, description, domain, difficulty, duration_weeks, is_published";
const ROADMAP_ITEM_COLUMNS =
  "id, roadmap_id, slug, category, title, description, learning_objectives, learning_content, domain, difficulty, estimated_minutes, sort_order, resource_url, canonical_skill_id";

/**
 * Returns true only when an aptitude attempt represents a genuine server-evaluated submission
 * rather than an unverified draft record.
 */
export function isEvaluatedAptitudeAttempt(attempt) {
  if (!attempt || typeof attempt !== "object") return false;
  if (typeof attempt.is_correct === "boolean") return true;
  if (attempt.evaluated_at) return true;
  return (
    (attempt.status === "solved" && attempt.score === 100) ||
    (attempt.status === "attempted" && attempt.score === 0)
  );
}

/**
 * Returns true only when an evaluated aptitude attempt is verified as correct.
 */
export function isCorrectAptitudeAttempt(attempt) {
  if (!isEvaluatedAptitudeAttempt(attempt)) return false;
  if (typeof attempt.is_correct === "boolean") return attempt.is_correct;
  return attempt.status === "solved" || attempt.score === 100;
}

async function requireAuthenticatedSessionUser(expectedUserId) {
  const supabase = getSupabase();
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    throw toAppError(error, "Unable to verify authentication session.");
  }

  const user = session?.user;
  if (!user?.id || (expectedUserId && user.id !== expectedUserId)) {
    throw new AppError("Authentication required to access aptitude practice.", {
      code: "UNAUTHENTICATED",
      status: 401,
    });
  }

  return { supabase, user };
}

/**
 * Extracts strictly public MCQ prompt and choice options from a published aptitude question.
 * Never extracts or trusts any answer-key metadata if present on raw objects.
 */
export function extractAptitudeQuestion(question) {
  if (
    !question ||
    question.domain !== "aptitude" ||
    question.is_published === false
  ) {
    return null;
  }

  const rawOptions = question.options;
  let rawChoices = [];
  let category = null;

  if (Array.isArray(rawOptions)) {
    rawChoices = rawOptions;
  } else if (rawOptions && typeof rawOptions === "object") {
    if (Array.isArray(rawOptions.choices)) {
      rawChoices = rawOptions.choices;
    }
    if (typeof rawOptions.category === "string" && rawOptions.category.trim()) {
      category = rawOptions.category.trim();
    }
  }

  if (!category && typeof question.company_tag === "string" && question.company_tag.trim()) {
    category = question.company_tag.trim();
  }

  const choices = rawChoices
    .filter((c) => c && typeof c === "object")
    .map((c, index) => ({
      id:
        typeof c.id === "string" && c.id.trim()
          ? c.id.trim()
          : String.fromCharCode(97 + index),
      text: typeof c.text === "string" ? c.text : String(c.label ?? ""),
    }))
    .filter((c) => c.id && c.text);

  return {
    id: question.id,
    slug: question.slug,
    title: question.title,
    prompt: question.prompt,
    difficulty: question.difficulty,
    difficultyLabel:
      DIFFICULTY_LABELS[question.difficulty] || question.difficulty,
    category: category || "General Aptitude",
    topic:
      rawOptions &&
      typeof rawOptions === "object" &&
      !Array.isArray(rawOptions) &&
      typeof rawOptions.topic === "string" &&
      rawOptions.topic.trim()
        ? rawOptions.topic.trim()
        : null,
    roadmapItemId: question.roadmap_item_id || null,
    canonicalSkillId: question.canonical_skill_id || null,
    choices,
  };
}

function normalizeStringList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => typeof item === "string" && item.trim())
    .map((item) => item.trim());
}

const LEGACY_TOPIC_SLUG_ALIASES = {
  "pipes-and-cisterns": "hcf-and-lcm",
  puzzles: "alphabet-series",
  grammar: "synonyms-and-antonyms",
  vocabulary: "error-spotting",
};

/**
 * Safely parses serialized checklist/learning metadata stored in `student_roadmap_progress.notes`
 * while preserving backward compatibility with legacy plain-text notes.
 */
export function parseAptitudeTopicProgressNotes(rawNotes) {
  const empty = {
    learningCompleted: false,
    completedChecklist: [],
    note: "",
  };
  if (typeof rawNotes !== "string" || !rawNotes.trim()) {
    return empty;
  }

  const trimmed = rawNotes.trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === "object") {
        return {
          learningCompleted: Boolean(parsed.learningCompleted),
          completedChecklist: Array.isArray(parsed.completedChecklist)
            ? [
                ...new Set(
                  parsed.completedChecklist.filter(
                    (id) => typeof id === "string" && id
                  )
                ),
              ]
            : [],
          note: typeof parsed.note === "string" ? parsed.note : "",
        };
      }
    } catch {
      // Fall through to plain-text fallback below.
    }
  }

  return {
    learningCompleted: false,
    completedChecklist: [],
    note: rawNotes,
  };
}

/**
 * Serializes topic checklist & learning completion state into `student_roadmap_progress.notes`.
 */
export function serializeAptitudeTopicProgressNotes({
  learningCompleted = false,
  completedChecklist = [],
  note = "",
} = {}) {
  const uniqueIds = Array.isArray(completedChecklist)
    ? [
        ...new Set(
          completedChecklist.filter((id) => typeof id === "string" && id)
        ),
      ]
    : [];

  return JSON.stringify({
    version: 1,
    learningCompleted: Boolean(learningCompleted),
    completedChecklist: uniqueIds,
    note: typeof note === "string" ? note : "",
  });
}

/**
 * Synchronizes topic completion status consistently from BOTH student roadmap progress
 * (checklist / explicit status) AND actual question-attempt records.
 *
 * Ensures global statistics and topic cards never drift out of sync, while never marking a
 * topic Completed solely from opening it or clicking external URLs.
 */
export function resolveAptitudeTopicStatus({
  rawStatus = null,
  learningCompleted = false,
  completedChecklistCount = 0,
  attemptedCount = 0,
  solvedCount = 0,
  correctCount = null,
  questionCount = 0,
} = {}) {
  if (rawStatus === "completed") {
    return "completed";
  }

  const threshold = evaluateAptitudeThreshold({
    attemptedCount,
    solvedCount,
    correctCount,
    questionCount,
    learningCompleted,
  });

  if (threshold.thresholdMet) {
    return "completed";
  }

  if (
    rawStatus === "in_progress" ||
    learningCompleted ||
    completedChecklistCount > 0 ||
    attemptedCount > 0 ||
    solvedCount > 0
  ) {
    return "in_progress";
  }

  return "not_started";
}

/**
 * Builds structured Aptitude Roadmap categories & ordered topics from DB roadmap_items,
 * student_roadmap_progress, bookmarks, and linked questions.
 */
export function buildAptitudeRoadmapSummary({
  roadmap = null,
  roadmapItems = [],
  roadmapProgress = [],
  bookmarks = [],
  questionItems = [],
} = {}) {
  const orderedItems = (Array.isArray(roadmapItems) ? roadmapItems : [])
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  if (orderedItems.length === 0) {
    return null;
  }

  const progressByItemId = new Map(
    (Array.isArray(roadmapProgress) ? roadmapProgress : []).map((p) => [
      p.roadmap_item_id,
      p,
    ])
  );
  const bookmarkByItemId = new Map(
    (Array.isArray(bookmarks) ? bookmarks : [])
      .filter((bm) => bm.target_type === "roadmap_item" && bm.roadmap_item_id)
      .map((bm) => [bm.roadmap_item_id, bm])
  );

  const questionsByTopicId = new Map();
  for (const q of questionItems) {
    if (q.roadmapItemId) {
      if (!questionsByTopicId.has(q.roadmapItemId)) {
        questionsByTopicId.set(q.roadmapItemId, []);
      }
      questionsByTopicId.get(q.roadmapItemId).push(q);
    }
  }

  let completedTopics = 0;
  let inProgressTopics = 0;
  let notStartedTopics = 0;

  const topics = orderedItems.map((item, idx) => {
    const prog = progressByItemId.get(item.id) || null;
    const topicSlug = item.slug || item.id;
    const curriculum = getAptitudeTopicCurriculum(topicSlug);
    const validChecklistIds = new Set(
      curriculum.checklistItems.map((entry) => entry.id)
    );
    const progressMeta = parseAptitudeTopicProgressNotes(prog?.notes);
    const completedChecklist = progressMeta.completedChecklist.filter((id) =>
      validChecklistIds.has(id)
    );

    const linkedQuestions = (questionsByTopicId.get(item.id) || []).length
      ? questionsByTopicId.get(item.id)
      : questionItems.filter(
          (q) =>
            !q.roadmapItemId &&
            q.topic &&
            q.topic.toLowerCase() === item.title.toLowerCase()
        );

    const attemptedCount = linkedQuestions.filter((q) => q.hasAttempted).length;
    const solvedCount = linkedQuestions.filter((q) => q.isCompleted).length;
    const evaluatedAttemptsForTopic = linkedQuestions.flatMap(
      (q) => q.attempts || []
    );
    const totalAttemptsCount = evaluatedAttemptsForTopic.length;
    const correctAttemptsCount = evaluatedAttemptsForTopic.filter((a) =>
      isCorrectAptitudeAttempt(a)
    ).length;

    const threshold = evaluateAptitudeThreshold({
      attemptedCount: totalAttemptsCount || attemptedCount,
      solvedCount,
      correctCount: totalAttemptsCount > 0 ? correctAttemptsCount : solvedCount,
      questionCount: linkedQuestions.length,
      learningCompleted: progressMeta.learningCompleted,
    });

    const status = resolveAptitudeTopicStatus({
      rawStatus: prog?.status || null,
      learningCompleted: progressMeta.learningCompleted,
      completedChecklistCount: completedChecklist.length,
      attemptedCount: totalAttemptsCount || attemptedCount,
      solvedCount,
      correctCount: totalAttemptsCount > 0 ? correctAttemptsCount : solvedCount,
      questionCount: linkedQuestions.length,
    });

    if (status === "completed") completedTopics += 1;
    else if (status === "in_progress") inProgressTopics += 1;
    else notStartedTopics += 1;

    const checklistTotal = curriculum.checklistItems.length;
    const checklistDoneCount = completedChecklist.length;
    const totalMilestones = checklistTotal + linkedQuestions.length;
    const doneMilestones = checklistDoneCount + solvedCount;
    const progressPercentage =
      status === "completed"
        ? 100
        : totalMilestones > 0
          ? calculateCompletionRate(doneMilestones, totalMilestones)
          : progressMeta.learningCompleted
            ? 50
            : 0;

    return {
      id: item.id,
      roadmapId: item.roadmap_id,
      slug: topicSlug,
      title: item.title,
      description: item.description || "",
      category: item.category || "Quantitative Aptitude",
      difficulty: item.difficulty || "easy",
      difficultyLabel:
        DIFFICULTY_LABELS[item.difficulty] || item.difficulty || "Easy",
      estimatedMinutes: item.estimated_minutes ?? 30,
      sortOrder: item.sort_order ?? idx + 1,
      stepNumber: idx + 1,
      canonicalSkillId: item.canonical_skill_id || null,
      status,
      completedAt: prog?.completed_at || null,
      isBookmarked: bookmarkByItemId.has(item.id),
      questionCount: linkedQuestions.length,
      attemptedCount,
      solvedCount,
      threshold,
      checklistTotal,
      checklistDoneCount,
      learningCompleted: progressMeta.learningCompleted,
      resourceCount: curriculum.resources.length,
      progressPercentage,
      questions: linkedQuestions,
    };
  });

  const moduleMetaByTitle = new Map(
    APTITUDE_MODULES.map((mod) => [mod.key, mod])
  );
  const categoryBuckets = new Map();
  for (const catName of APTITUDE_CATEGORY_SEQUENCE) {
    categoryBuckets.set(catName, []);
  }
  for (const topic of topics) {
    if (!categoryBuckets.has(topic.category)) {
      categoryBuckets.set(topic.category, []);
    }
    categoryBuckets.get(topic.category).push(topic);
  }

  const categories = [];
  let modIndex = 0;
  for (const [catTitle, catTopics] of categoryBuckets.entries()) {
    if (catTopics.length === 0) continue;
    modIndex += 1;
    const meta = moduleMetaByTitle.get(catTitle);
    const catCompleted = catTopics.filter((t) => t.status === "completed").length;
    const catInProgress = catTopics.filter(
      (t) => t.status === "in_progress"
    ).length;
    const totalQuestions = catTopics.reduce((acc, t) => acc + t.questionCount, 0);
    const attemptedQuestions = catTopics.reduce(
      (acc, t) => acc + t.attemptedCount,
      0
    );
    const solvedQuestions = catTopics.reduce((acc, t) => acc + t.solvedCount, 0);
    categories.push({
      title: catTitle,
      moduleNumber: meta?.number ?? modIndex,
      moduleTitle: meta?.title || `Module ${modIndex} — ${catTitle}`,
      description: meta?.description || "",
      totalTopics: catTopics.length,
      completedTopics: catCompleted,
      inProgressTopics: catInProgress,
      totalQuestions,
      attemptedQuestions,
      solvedQuestions,
      completionPercentage: calculateCompletionRate(
        catCompleted,
        catTopics.length
      ),
      topics: catTopics,
    });
  }

  const nextTopic =
    topics.find((t) => t.status === "in_progress") ||
    topics.find((t) => t.status === "not_started") ||
    topics[0] ||
    null;

  return {
    roadmapId: roadmap?.id || orderedItems[0]?.roadmap_id || null,
    title: roadmap?.title || "Aptitude Preparation Roadmap",
    description:
      roadmap?.description ||
      "Master quantitative aptitude, logical reasoning, and verbal ability in sequence.",
    totalTopics: topics.length,
    completedTopics,
    inProgressTopics,
    notStartedTopics,
    completionPercentage: calculateCompletionRate(completedTopics, topics.length),
    nextTopicSlug: nextTopic?.slug || null,
    nextTopicTitle: nextTopic?.title || null,
    topics,
    categories,
  };
}

/**
 * Pure builder for /app/practice/aptitude discovery statistics, filters, and question cards.
 */
export function buildAptitudeDashboard({
  questions = [],
  attempts = [],
  bookmarks = [],
  roadmap = null,
  roadmapItems = [],
  roadmapProgress = [],
} = {}) {
  const aptitudeQuestions = (Array.isArray(questions) ? questions : [])
    .map(extractAptitudeQuestion)
    .filter(Boolean);

  const questionById = new Map(aptitudeQuestions.map((q) => [q.id, q]));
  const aptitudeAttempts = (Array.isArray(attempts) ? attempts : []).filter(
    (a) => questionById.has(a.question_id) && isEvaluatedAptitudeAttempt(a)
  );
  const bookmarkedIds = new Set(
    (Array.isArray(bookmarks) ? bookmarks : [])
      .filter((bm) => bm.target_type === "question" && bm.question_id)
      .map((bm) => bm.question_id)
  );

  const attemptsByQuestionId = new Map();
  const attemptedQuestionIds = new Set();
  const completedQuestionIds = new Set();
  const completedByDifficulty = {
    easy: new Set(),
    medium: new Set(),
    hard: new Set(),
  };

  let correctAttemptsCount = 0;

  for (const attempt of aptitudeAttempts) {
    attemptedQuestionIds.add(attempt.question_id);
    if (!attemptsByQuestionId.has(attempt.question_id)) {
      attemptsByQuestionId.set(attempt.question_id, []);
    }
    attemptsByQuestionId.get(attempt.question_id).push(attempt);

    const isCorrect = isCorrectAptitudeAttempt(attempt);
    if (isCorrect) {
      correctAttemptsCount += 1;
      completedQuestionIds.add(attempt.question_id);
      const q = questionById.get(attempt.question_id);
      if (q && DIFFICULTY_LEVELS.includes(q.difficulty)) {
        completedByDifficulty[q.difficulty].add(attempt.question_id);
      }
    }
  }

  const totalAttemptsCount = aptitudeAttempts.length;
  const accuracyPercentage = calculateCompletionRate(
    correctAttemptsCount,
    totalAttemptsCount
  );

  const categorySet = new Set();

  const items = aptitudeQuestions.map((q, index) => {
    categorySet.add(q.category);
    const qAttempts = attemptsByQuestionId.get(q.id) || [];
    const latestAttempt = qAttempts[0] || null;
    const isCompleted = completedQuestionIds.has(q.id);
    const hasAttempted = qAttempts.length > 0;
    const latestIsCorrect = latestAttempt
      ? isCorrectAptitudeAttempt(latestAttempt)
      : null;

    let attemptStatus = "unattempted";
    if (isCompleted) {
      attemptStatus = "correct";
    } else if (hasAttempted) {
      attemptStatus = "incorrect";
    }

    return {
      ...q,
      orderIndex: index,
      isBookmarked: bookmarkedIds.has(q.id),
      attemptCount: qAttempts.length,
      hasAttempted,
      isCompleted,
      attemptStatus,
      latestIsCorrect,
      latestScore: latestAttempt?.score ?? null,
      latestTimeSpentSeconds: latestAttempt?.time_spent_seconds ?? null,
      latestAttemptAt: latestAttempt
        ? latestAttempt.updated_at || latestAttempt.created_at
        : null,
    };
  });

  const nextCandidate =
    items.find((q) => !q.hasAttempted) ||
    items.find((q) => !q.isCompleted) ||
    items[0] ||
    null;

  const roadmapSummary = buildAptitudeRoadmapSummary({
    roadmap,
    roadmapItems,
    roadmapProgress,
    bookmarks,
    questionItems: items,
  });

  return {
    stats: {
      availableQuestions: aptitudeQuestions.length,
      questionsAttempted: attemptedQuestionIds.size,
      questionsSolved: completedQuestionIds.size,
      totalAttempts: totalAttemptsCount,
      correctAnswers: correctAttemptsCount,
      accuracyPercentage,
      easyCompleted: completedByDifficulty.easy.size,
      mediumCompleted: completedByDifficulty.medium.size,
      hardCompleted: completedByDifficulty.hard.size,
    },
    availableCategories: [...categorySet].sort((a, b) => a.localeCompare(b)),
    nextQuestionSlug: nextCandidate?.slug || null,
    questions: items,
    roadmapSummary,
  };
}

/**
 * Pure builder for /app/practice/aptitude/topics/:topicSlug dedicated topic learning & practice page.
 */
export function buildAptitudeTopicWorkspace({
  topic,
  allTopics = [],
  roadmap = null,
  questions = [],
  attempts = [],
  bookmarks = [],
  progressRow = null,
  topicBookmark = null,
  feedbackByQuestionId = {},
} = {}) {
  if (!topic || roadmap?.is_published === false) {
    return null;
  }

  const orderedTopics = (Array.isArray(allTopics) ? allTopics : [])
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  const currentIdx = orderedTopics.findIndex((t) => t.id === topic.id);
  const prevRow = currentIdx > 0 ? orderedTopics[currentIdx - 1] : null;
  const nextRow =
    currentIdx >= 0 && currentIdx < orderedTopics.length - 1
      ? orderedTopics[currentIdx + 1]
      : null;

  const parsedQuestions = (Array.isArray(questions) ? questions : [])
    .map(extractAptitudeQuestion)
    .filter(
      (q) =>
        q &&
        (q.roadmapItemId === topic.id ||
          (!q.roadmapItemId &&
            q.topic &&
            q.topic.toLowerCase() === topic.title.toLowerCase()))
    );

  const safeAttempts = Array.isArray(attempts) ? attempts : [];
  const bookmarkedQuestionIds = new Set(
    (Array.isArray(bookmarks) ? bookmarks : [])
      .filter((bm) => bm.target_type === "question" && bm.question_id)
      .map((bm) => bm.question_id)
  );

  let attemptedQuestions = 0;
  let solvedQuestions = 0;

  const topicQuestions = parsedQuestions.map((q) => {
    const choiceTextById = new Map(q.choices.map((c) => [c.id, c.text]));
    const qAttempts = safeAttempts.filter(
      (a) => a.question_id === q.id && isEvaluatedAptitudeAttempt(a)
    );
    const submissionHistory = qAttempts.map((attempt) => {
      const isCorrect = isCorrectAptitudeAttempt(attempt);
      const selectedId = attempt.submitted_answer || "";
      return {
        id: attempt.id,
        selectedOption: selectedId,
        selectedOptionText: choiceTextById.get(selectedId) || selectedId,
        isCorrect,
        status: attempt.status,
        score: attempt.score ?? null,
        timeSpentSeconds: attempt.time_spent_seconds ?? 0,
        timestamp: attempt.evaluated_at || attempt.updated_at || attempt.created_at,
      };
    });

    const hasAttempted = submissionHistory.length > 0;
    const isCompleted = submissionHistory.some((a) => a.isCorrect);
    if (hasAttempted) attemptedQuestions += 1;
    if (isCompleted) solvedQuestions += 1;

    const fb = feedbackByQuestionId?.[q.id] || null;
    const verifiedFeedback =
      hasAttempted && fb?.correct_option_id
        ? {
            correctOptionId: fb.correct_option_id,
            correctOptionText:
              choiceTextById.get(fb.correct_option_id) || fb.correct_option_id,
            explanation: fb.explanation || "",
          }
        : null;

    return {
      ...q,
      isBookmarked: bookmarkedQuestionIds.has(q.id),
      hasAttempted,
      isCompleted,
      attemptStatus: isCompleted
        ? "correct"
        : hasAttempted
          ? "incorrect"
          : "unattempted",
      latestAttempt: submissionHistory[0] || null,
      submissionHistory,
      verifiedFeedback,
    };
  });

  const topicSlug = topic.slug || topic.id;
  const curriculum = getAptitudeTopicCurriculum(topicSlug);
  const validChecklistIds = new Set(
    curriculum.checklistItems.map((entry) => entry.id)
  );
  const progressMeta = parseAptitudeTopicProgressNotes(progressRow?.notes);
  const completedChecklist = progressMeta.completedChecklist.filter((id) =>
    validChecklistIds.has(id)
  );
  const threshold = {
    ...evaluateAptitudeThreshold({
      attemptedCount: attemptedQuestions,
      solvedCount: solvedQuestions,
      questionCount: topicQuestions.length,
      learningCompleted: progressMeta.learningCompleted,
    }),
    minAccuracyPercentage: APTITUDE_COMPLETION_THRESHOLDS.minAccuracyPercentage,
  };
  const status = resolveAptitudeTopicStatus({
    rawStatus: progressRow?.status || null,
    learningCompleted: progressMeta.learningCompleted,
    completedChecklistCount: completedChecklist.length,
    attemptedCount: attemptedQuestions,
    solvedCount: solvedQuestions,
    questionCount: topicQuestions.length,
  });

  const checklistTotal = curriculum.checklistItems.length;
  const checklistDoneCount = completedChecklist.length;
  const totalMilestones = checklistTotal + topicQuestions.length;
  const doneMilestones = checklistDoneCount + solvedQuestions;
  const topicCompletionPercentage =
    status === "completed"
      ? 100
      : totalMilestones > 0
        ? calculateCompletionRate(doneMilestones, totalMilestones)
        : progressMeta.learningCompleted
          ? 50
          : 0;

  return {
    topic: {
      id: topic.id,
      roadmapId: topic.roadmap_id,
      slug: topicSlug,
      title: topic.title,
      description: topic.description || "",
      category: topic.category || "Quantitative Aptitude",
      difficulty: topic.difficulty || "easy",
      difficultyLabel:
        DIFFICULTY_LABELS[topic.difficulty] || topic.difficulty || "Easy",
      estimatedMinutes: topic.estimated_minutes ?? 30,
      sortOrder: topic.sort_order ?? currentIdx + 1,
      stepNumber: currentIdx >= 0 ? currentIdx + 1 : 1,
      totalSteps: orderedTopics.length || 1,
      learningObjectives: normalizeStringList(topic.learning_objectives),
      learningContent: topic.learning_content || "",
      resourceUrl: topic.resource_url || null,
      status,
      threshold,
      completedAt: progressRow?.completed_at || null,
      notes: progressMeta.note,
      learningCompleted: progressMeta.learningCompleted,
      completedChecklist,
      checklistItems: curriculum.checklistItems,
      formulasAndShortcuts: curriculum.formulasAndShortcuts,
      resources: curriculum.resources,
      isBookmarked: Boolean(topicBookmark),
    },
    previousTopic: prevRow
      ? {
          slug: prevRow.slug || prevRow.id,
          title: prevRow.title,
          category: prevRow.category || "",
        }
      : null,
    nextTopic: nextRow
      ? {
          slug: nextRow.slug || nextRow.id,
          title: nextRow.title,
          category: nextRow.category || "",
        }
      : null,
    questions: topicQuestions,
    progressStats: {
      totalQuestions: topicQuestions.length,
      attemptedQuestions,
      solvedQuestions,
      checklistTotal,
      checklistDoneCount,
      learningCompleted: progressMeta.learningCompleted,
      totalResources: curriculum.resources.length,
      completionPercentage: topicCompletionPercentage,
    },
  };
}

/**
 * Pure builder for /app/practice/aptitude/:slug workspace state.
 */
export function buildAptitudeQuestionWorkspace({
  question,
  allQuestions = [],
  attempts = [],
  bookmarks = [],
  feedback = null,
} = {}) {
  const parsedQuestion = extractAptitudeQuestion(question);
  if (!parsedQuestion) {
    return null;
  }

  const choiceTextById = new Map(
    parsedQuestion.choices.map((c) => [c.id, c.text])
  );

  const safeAttempts = (Array.isArray(attempts) ? attempts : []).filter(
    (a) => a.question_id === parsedQuestion.id && isEvaluatedAptitudeAttempt(a)
  );

  const submissionHistory = safeAttempts.map((attempt) => {
    const isCorrect = isCorrectAptitudeAttempt(attempt);
    const selectedId = attempt.submitted_answer || "";
    return {
      id: attempt.id,
      selectedOption: selectedId,
      selectedOptionText: choiceTextById.get(selectedId) || selectedId,
      isCorrect,
      status: attempt.status,
      score: attempt.score ?? null,
      timeSpentSeconds: attempt.time_spent_seconds ?? 0,
      timestamp: attempt.evaluated_at || attempt.updated_at || attempt.created_at,
    };
  });

  const isBookmarked = (Array.isArray(bookmarks) ? bookmarks : []).some(
    (bm) =>
      bm.target_type === "question" && bm.question_id === parsedQuestion.id
  );

  const orderedSlugs = (Array.isArray(allQuestions) ? allQuestions : [])
    .filter((q) => q.domain === "aptitude" && q.is_published !== false)
    .map((q) => q.slug);
  const currentIdx = orderedSlugs.indexOf(parsedQuestion.slug);
  const previousSlug = currentIdx > 0 ? orderedSlugs[currentIdx - 1] : null;
  const nextSlug =
    currentIdx >= 0 && currentIdx < orderedSlugs.length - 1
      ? orderedSlugs[currentIdx + 1]
      : null;

  const hasAttempts = submissionHistory.length > 0;
  const verifiedFeedback =
    hasAttempts && feedback?.correct_option_id
      ? {
          correctOptionId: feedback.correct_option_id,
          correctOptionText:
            choiceTextById.get(feedback.correct_option_id) ||
            feedback.correct_option_id,
          explanation: feedback.explanation || "",
        }
      : null;

  return {
    question: parsedQuestion,
    isBookmarked,
    submissionHistory,
    latestAttempt: submissionHistory[0] || null,
    verifiedFeedback,
    previousSlug,
    nextSlug,
  };
}

/**
 * Fetches published aptitude questions along with authenticated student attempts and bookmarks.
 */
export async function fetchAptitudeDashboardData(expectedUserId) {
  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const [questionsRes, attemptsRes, bookmarksRes, roadmapsRes] = await Promise.all([
    supabase
      .from("questions")
      .select(QUESTION_COLUMNS)
      .eq("domain", "aptitude")
      .eq("is_published", true)
      .order("created_at", { ascending: true }),
    supabase
      .from("practice_attempts")
      .select(ATTEMPT_COLUMNS)
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("bookmarks")
      .select(BOOKMARK_COLUMNS)
      .eq("user_id", userId)
      .in("target_type", ["question", "roadmap_item"]),
    supabase
      .from("roadmaps")
      .select(ROADMAP_COLUMNS)
      .eq("domain", "aptitude")
      .eq("is_published", true)
      .order("created_at", { ascending: true }),
  ]);

  const firstError = [
    questionsRes.error,
    attemptsRes.error,
    bookmarksRes.error,
    roadmapsRes.error,
  ].filter(Boolean)[0];

  if (firstError) {
    throw toAppError(firstError, "Unable to load aptitude preparation data.");
  }

  const roadmap = (roadmapsRes.data ?? [])[0] || null;
  let roadmapItems = [];
  let roadmapProgress = [];

  if (roadmap) {
    const [itemsRes, progressRes] = await Promise.all([
      supabase
        .from("roadmap_items")
        .select(ROADMAP_ITEM_COLUMNS)
        .eq("roadmap_id", roadmap.id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("student_roadmap_progress")
        .select("id, user_id, roadmap_id, roadmap_item_id, status, notes, completed_at, updated_at")
        .eq("user_id", userId)
        .eq("roadmap_id", roadmap.id),
    ]);

    if (itemsRes.error || progressRes.error) {
      throw toAppError(
        itemsRes.error || progressRes.error,
        "Unable to load aptitude roadmap topics."
      );
    }
    roadmapItems = itemsRes.data ?? [];
    roadmapProgress = progressRes.data ?? [];
  }

  return buildAptitudeDashboard({
    questions: questionsRes.data ?? [],
    attempts: attemptsRes.data ?? [],
    bookmarks: bookmarksRes.data ?? [],
    roadmap,
    roadmapItems,
    roadmapProgress,
  });
}

/**
 * Fetches one Aptitude Roadmap topic by slug along with its learning material,
 * linked practice questions, student attempts, progress, and neighbor navigation.
 */
export async function fetchAptitudeTopicWorkspace(expectedUserId, topicSlug) {
  if (!topicSlug || typeof topicSlug !== "string") {
    return null;
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const { data: roadmaps, error: rmErr } = await supabase
    .from("roadmaps")
    .select(ROADMAP_COLUMNS)
    .eq("domain", "aptitude")
    .eq("is_published", true)
    .order("created_at", { ascending: true });

  if (rmErr) {
    throw toAppError(rmErr, "Unable to load aptitude roadmap.");
  }

  const roadmap = (roadmaps ?? [])[0] || null;
  if (!roadmap) {
    return null;
  }

  const [itemsRes, progressRes, bookmarksRes, questionsRes, attemptsRes] =
    await Promise.all([
      supabase
        .from("roadmap_items")
        .select(ROADMAP_ITEM_COLUMNS)
        .eq("roadmap_id", roadmap.id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("student_roadmap_progress")
        .select("id, user_id, roadmap_id, roadmap_item_id, status, notes, completed_at, updated_at")
        .eq("user_id", userId)
        .eq("roadmap_id", roadmap.id),
      supabase
        .from("bookmarks")
        .select(BOOKMARK_COLUMNS)
        .eq("user_id", userId)
        .in("target_type", ["question", "roadmap_item"]),
      supabase
        .from("questions")
        .select(QUESTION_COLUMNS)
        .eq("domain", "aptitude")
        .eq("is_published", true)
        .order("created_at", { ascending: true }),
      supabase
        .from("practice_attempts")
        .select(ATTEMPT_COLUMNS)
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
    ]);

  const firstError = [
    itemsRes.error,
    progressRes.error,
    bookmarksRes.error,
    questionsRes.error,
    attemptsRes.error,
  ].filter(Boolean)[0];

  if (firstError) {
    throw toAppError(firstError, "Unable to load aptitude topic workspace.");
  }

  const allTopics = itemsRes.data ?? [];
  const normalizedTargetSlug =
    LEGACY_TOPIC_SLUG_ALIASES[topicSlug] || topicSlug;
  const topic =
    allTopics.find(
      (t) =>
        t.slug === topicSlug ||
        t.slug === normalizedTargetSlug ||
        t.id === topicSlug
    ) || null;
  if (!topic) {
    return null;
  }

  const progressRow =
    (progressRes.data ?? []).find((p) => p.roadmap_item_id === topic.id) || null;
  const topicBookmark =
    (bookmarksRes.data ?? []).find(
      (bm) => bm.target_type === "roadmap_item" && bm.roadmap_item_id === topic.id
    ) || null;

  const attempts = attemptsRes.data ?? [];
  const topicQuestions = (questionsRes.data ?? []).filter(
    (q) => q.roadmap_item_id === topic.id
  );

  // Fetch authorized feedback ONLY for topic questions that already have evaluated attempts
  const feedbackByQuestionId = {};
  const evaluatedTopicQuestionIds = topicQuestions
    .filter((q) =>
      attempts.some(
        (a) => a.question_id === q.id && isEvaluatedAptitudeAttempt(a)
      )
    )
    .map((q) => q.id);

  if (evaluatedTopicQuestionIds.length > 0) {
    const feedbackResults = await Promise.all(
      evaluatedTopicQuestionIds.map(async (qId) => {
        const res = await supabase.rpc("get_aptitude_question_feedback", {
          p_question_id: qId,
        });
        return {
          qId,
          row: !res.error && Array.isArray(res.data) ? res.data[0] || null : null,
        };
      })
    );
    for (const item of feedbackResults) {
      if (item.row) {
        feedbackByQuestionId[item.qId] = item.row;
      }
    }
  }

  return buildAptitudeTopicWorkspace({
    topic,
    allTopics,
    roadmap,
    questions: questionsRes.data ?? [],
    attempts,
    bookmarks: bookmarksRes.data ?? [],
    progressRow,
    topicBookmark,
    feedbackByQuestionId,
  });
}

/**
 * Fetches one published aptitude question by slug, its neighbor navigation slugs,
 * student attempt history, bookmark status, and feedback ONLY when previously attempted.
 */
export async function fetchAptitudeQuestionWorkspace(expectedUserId, slug) {
  if (!slug || typeof slug !== "string") {
    return null;
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const [questionRes, allSlugsRes] = await Promise.all([
    supabase
      .from("questions")
      .select(QUESTION_COLUMNS)
      .eq("slug", slug)
      .eq("domain", "aptitude")
      .eq("is_published", true)
      .maybeSingle(),
    supabase
      .from("questions")
      .select("id, slug, domain, is_published")
      .eq("domain", "aptitude")
      .eq("is_published", true)
      .order("created_at", { ascending: true }),
  ]);

  if (questionRes.error) {
    throw toAppError(
      questionRes.error,
      "Unable to load aptitude question details."
    );
  }

  if (!questionRes.data) {
    return null;
  }

  const question = questionRes.data;

  const [attemptsRes, bookmarksRes] = await Promise.all([
    supabase
      .from("practice_attempts")
      .select(ATTEMPT_COLUMNS)
      .eq("user_id", userId)
      .eq("question_id", question.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("bookmarks")
      .select(BOOKMARK_COLUMNS)
      .eq("user_id", userId)
      .eq("target_type", "question")
      .eq("question_id", question.id),
  ]);

  const firstError = [attemptsRes.error, bookmarksRes.error].filter(Boolean)[0];
  if (firstError) {
    throw toAppError(
      firstError,
      "Unable to load your attempts or bookmarks for this question."
    );
  }

  const attempts = attemptsRes.data ?? [];
  let feedback = null;

  if (attempts.some(isEvaluatedAptitudeAttempt)) {
    const feedbackRes = await supabase.rpc("get_aptitude_question_feedback", {
      p_question_id: question.id,
    });
    if (!feedbackRes.error && Array.isArray(feedbackRes.data)) {
      feedback = feedbackRes.data[0] || null;
    }
  }

  return buildAptitudeQuestionWorkspace({
    question,
    allQuestions: allSlugsRes.data ?? [],
    attempts,
    bookmarks: bookmarksRes.data ?? [],
    feedback,
  });
}

/**
 * Submits a student's selected option to the PostgreSQL SECURITY DEFINER RPC for
 * atomic server-side grading and verified practice_attempts insertion.
 */
export async function submitAptitudeAnswer(
  expectedUserId,
  { questionId, selectedOption, timeSpentSeconds = 0 } = {}
) {
  if (!questionId) {
    throw new AppError("Missing aptitude question identifier.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  if (typeof selectedOption !== "string" || !selectedOption.trim()) {
    throw new AppError("Please select an answer option before submitting.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase } = await requireAuthenticatedSessionUser(expectedUserId);

  const safeSeconds =
    Number.isFinite(Number(timeSpentSeconds)) && Number(timeSpentSeconds) >= 0
      ? Math.round(Number(timeSpentSeconds))
      : 0;

  const { data, error } = await supabase.rpc("submit_aptitude_answer", {
    p_question_id: questionId,
    p_selected_option: selectedOption.trim(),
    p_time_spent_seconds: safeSeconds,
  });

  if (error) {
    throw toAppError(error, "Unable to evaluate your answer right now.");
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    throw new AppError("Server evaluation returned an empty response.", {
      code: "EVALUATION_FAILED",
      status: 500,
    });
  }

  // Dynamically sync Aptitude Topic progress against practice completion & accuracy thresholds
  try {
    const {
      data: { session: activeSession },
    } = await supabase.auth.getSession();
    const activeUserId = activeSession?.user?.id;
    if (activeUserId) {
      const qRes = await supabase
        .from("questions")
        .select("id, roadmap_item_id")
        .eq("id", questionId)
        .maybeSingle();
      const roadmapItemId = qRes?.data?.roadmap_item_id;
      if (roadmapItemId) {
        const [topicRes, topicQsRes, userAttemptsRes, progRes] = await Promise.all([
          supabase
            .from("roadmap_items")
            .select("id, roadmap_id")
            .eq("id", roadmapItemId)
            .maybeSingle(),
          supabase
            .from("questions")
            .select("id")
            .eq("domain", "aptitude")
            .eq("roadmap_item_id", roadmapItemId)
            .eq("is_published", true),
          supabase
            .from("practice_attempts")
            .select("id, question_id, status, score, is_correct, evaluated_at")
            .eq("user_id", activeUserId),
          supabase
            .from("student_roadmap_progress")
            .select("id, status, notes")
            .eq("user_id", activeUserId)
            .eq("roadmap_item_id", roadmapItemId)
            .maybeSingle(),
        ]);

        const topicItem = topicRes?.data;
        const topicQuestionIds = new Set(
          (topicQsRes?.data ?? []).map((q) => q.id)
        );
        if (topicItem?.roadmap_id && topicQuestionIds.size > 0) {
          const relevantAttempts = (userAttemptsRes?.data ?? []).filter(
            (a) =>
              topicQuestionIds.has(a.question_id) &&
              isEvaluatedAptitudeAttempt(a)
          );
          const uniqueSolved = new Set(
            relevantAttempts
              .filter(isCorrectAptitudeAttempt)
              .map((a) => a.question_id)
          );
          const totalCorrect = relevantAttempts.filter(
            isCorrectAptitudeAttempt
          ).length;
          const existingMeta = parseAptitudeTopicProgressNotes(
            progRes?.data?.notes
          );
          const derivedStatus = resolveAptitudeTopicStatus({
            rawStatus: progRes?.data?.status || null,
            learningCompleted: existingMeta.learningCompleted,
            completedChecklistCount: existingMeta.completedChecklist.length,
            attemptedCount: relevantAttempts.length,
            solvedCount: uniqueSolved.size,
            correctCount: totalCorrect,
            questionCount: topicQuestionIds.size,
          });
          if (
            derivedStatus !== (progRes?.data?.status || "not_started") &&
            derivedStatus !== "not_started"
          ) {
            await updateRoadmapItemProgress(expectedUserId, {
              roadmapId: topicItem.roadmap_id,
              roadmapItemId: topicItem.id,
              status: derivedStatus,
              notes: serializeAptitudeTopicProgressNotes(existingMeta),
            });
          }
        }
      }
    }
  } catch {
    // Non-blocking sync; evaluated submission response stays intact
  }

  return {
    attemptId: row.attempt_id,
    questionId: row.question_id,
    selectedOption: row.selected_option,
    isCorrect: Boolean(row.is_correct),
    correctOptionId: row.correct_option_id,
    explanation: row.explanation || "",
    status: row.status,
    score: row.score,
    timeSpentSeconds: row.time_spent_seconds ?? safeSeconds,
    submittedAt: row.submitted_at,
  };
}

/**
 * Retrieves authorized answer feedback and explanation through the PostgreSQL
 * get_aptitude_question_feedback SECURITY DEFINER RPC (requires prior evaluated attempt).
 */
export async function fetchAptitudeQuestionFeedback(expectedUserId, questionId) {
  if (!questionId) {
    throw new AppError("Missing aptitude question identifier.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase } = await requireAuthenticatedSessionUser(expectedUserId);

  const { data, error } = await supabase.rpc("get_aptitude_question_feedback", {
    p_question_id: questionId,
  });

  if (error) {
    throw toAppError(
      error,
      "Unable to retrieve feedback. Submit an evaluated attempt first."
    );
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    return null;
  }

  return {
    questionId: row.question_id,
    correctOptionId: row.correct_option_id,
    explanation: row.explanation || "",
  };
}

/**
 * Toggles a student's bookmark on an aptitude question using target_type = 'question'.
 */
export async function toggleAptitudeQuestionBookmark(
  expectedUserId,
  { questionId } = {}
) {
  if (!questionId) {
    throw new AppError("Missing question ID for bookmark.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const { data: existing, error: lookupError } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("user_id", userId)
    .eq("target_type", "question")
    .eq("question_id", questionId)
    .maybeSingle();

  if (lookupError) {
    throw toAppError(lookupError, "Unable to inspect bookmark status.");
  }

  if (existing?.id) {
    const { error: deleteError } = await supabase
      .from("bookmarks")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", userId);

    if (deleteError) {
      throw toAppError(deleteError, "Unable to remove question bookmark.");
    }

    return { bookmarked: false, bookmark: null };
  }

  const { data, error: insertError } = await supabase
    .from("bookmarks")
    .insert({
      user_id: userId,
      target_type: "question",
      question_id: questionId,
    })
    .select(BOOKMARK_COLUMNS)
    .single();

  if (insertError) {
    throw toAppError(insertError, "Unable to save question bookmark.");
  }

  return { bookmarked: true, bookmark: data };
}

/**
 * Persists structured Aptitude Topic learning checklist completion and derived
 * preparation status to `student_roadmap_progress` via `updateRoadmapItemProgress`.
 */
export async function saveAptitudeTopicChecklistProgress(
  expectedUserId,
  {
    roadmapId,
    roadmapItemId,
    learningCompleted = false,
    completedChecklist = [],
    note = "",
    explicitStatus = null,
    attemptedCount = 0,
    solvedCount = 0,
    questionCount = 0,
  } = {}
) {
  const nextStatus =
    explicitStatus === "completed" ||
    explicitStatus === "in_progress" ||
    explicitStatus === "not_started"
      ? explicitStatus
      : resolveAptitudeTopicStatus({
          rawStatus: null,
          learningCompleted,
          completedChecklistCount: Array.isArray(completedChecklist)
            ? completedChecklist.length
            : 0,
          attemptedCount,
          solvedCount,
          questionCount,
        });

  const serializedNotes = serializeAptitudeTopicProgressNotes({
    learningCompleted:
      explicitStatus === "completed" ? true : Boolean(learningCompleted),
    completedChecklist,
    note,
  });

  return updateRoadmapItemProgress(expectedUserId, {
    roadmapId,
    roadmapItemId,
    status: nextStatus,
    notes: serializedNotes,
  });
}
