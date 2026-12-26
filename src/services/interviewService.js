import { getTechnicalTopicCurriculum } from "../data/technicalResources.js";
import { DIFFICULTY_LABELS } from "../shared/constants/difficulty.js";
import {
  ALL_INTERVIEW_DOMAINS,
  HR_DOMAIN,
  TECHNICAL_CATEGORY_GROUPS,
  TECHNICAL_DOMAINS,
  resolveTechnicalCategoryGroup,
} from "../shared/constants/interviewTopics.js";
import { AppError, toAppError } from "../shared/errors.js";
import { getSupabase } from "../shared/supabaseRegistry.js";
import { calculateCompletionRate } from "../shared/utils/score.js";

export const MAX_INTERVIEW_RESPONSE_LENGTH = 12000;

const TECHNICAL_CATEGORY_SEQUENCE = [
  "Programming Fundamentals",
  "Object-Oriented Programming",
  "Data Structures and Algorithms",
  "Database Management Systems",
  "Operating Systems",
  "Computer Networks",
];

const TECHNICAL_MODULE_META = {
  "Programming Fundamentals": {
    moduleNumber: 1,
    description:
      "Core variables, operators, control flow, modular functions, and recursion patterns.",
  },
  "Object-Oriented Programming": {
    moduleNumber: 2,
    description:
      "Classes, inheritance, runtime polymorphism, encapsulation, and interface abstraction.",
  },
  "Data Structures and Algorithms": {
    moduleNumber: 3,
    description:
      "Linear & hierarchical data structures, sorting, searching, graph traversals, and DP.",
  },
  "Database Management Systems": {
    moduleNumber: 4,
    description:
      "Relational modeling, normal forms, keys, complex SQL joins, ACID transactions, and indexes.",
  },
  "Operating Systems": {
    moduleNumber: 5,
    description:
      "Processes and threads, CPU scheduling, deadlock handling, paging, and synchronization.",
  },
  "Computer Networks": {
    moduleNumber: 6,
    description:
      "OSI & TCP/IP models, HTTP/HTTPS mechanics, DNS resolution, and network protocols.",
  },
};

function deriveTechnicalTopicStatus({
  rawStatus = null,
  attemptedCount = 0,
  reviewedCount = 0,
} = {}) {
  if (rawStatus === "completed") return "completed";
  if (rawStatus === "in_progress" || attemptedCount > 0 || reviewedCount > 0) {
    return "in_progress";
  }
  return "not_started";
}

// Explicitly excludes answer_explanation (revoked in DB; reference answers live in interview_reference_answers).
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
const TOPIC_RESOURCE_COLUMNS =
  "id, topic_id, slug, title, provider, description, resource_type, category, external_url, estimated_duration, is_recommended, display_order";
const RESOURCE_PROGRESS_COLUMNS =
  "id, user_id, resource_id, topic_id, is_completed, is_bookmarked, opened_at, completed_at, last_accessed_at";

const VALID_INTERVIEW_DOMAIN_SET = new Set(ALL_INTERVIEW_DOMAINS);
const TECHNICAL_DOMAIN_SET = new Set(TECHNICAL_DOMAINS);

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
    throw new AppError("Authentication required to access interview preparation.", {
      code: "UNAUTHENTICATED",
      status: 401,
    });
  }

  return { supabase, user };
}

function normalizeStringArray(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => typeof item === "string" && item.trim())
    .map((item) => item.trim());
}

/**
 * Extracts strictly public metadata from a published interview question.
 * Never exposes or trusts reference-answer properties if present on raw objects.
 */
export function extractInterviewQuestion(question) {
  if (
    !question ||
    !VALID_INTERVIEW_DOMAIN_SET.has(question.domain) ||
    question.is_published === false
  ) {
    return null;
  }

  const meta =
    question.options &&
    typeof question.options === "object" &&
    !Array.isArray(question.options)
      ? question.options
      : {};

  const isHR = question.domain === HR_DOMAIN;
  const rawTopic =
    typeof meta.topic === "string" && meta.topic.trim()
      ? meta.topic.trim()
      : typeof meta.category === "string" && meta.category.trim()
        ? meta.category.trim()
        : typeof question.company_tag === "string" && question.company_tag.trim()
          ? question.company_tag.trim()
          : isHR
            ? "Situational and behavioral questions"
            : question.domain === "system-design"
              ? "System Design"
              : "Data Structures and Algorithms";

  const categoryGroup = isHR
    ? "HR & Behavioral"
    : typeof meta.category_group === "string" && meta.category_group.trim()
      ? meta.category_group.trim()
      : resolveTechnicalCategoryGroup(rawTopic);

  const questionType =
    typeof (meta.question_type ?? meta.questionType) === "string" &&
    (meta.question_type ?? meta.questionType).trim()
      ? (meta.question_type ?? meta.questionType).trim()
      : isHR
        ? meta.star_applicable
          ? "Behavioral (STAR)"
          : "HR & Situational"
        : question.domain === "system-design"
          ? "Architecture & Design"
          : "Conceptual";

  const rawMinutes = Number(meta.estimated_minutes ?? meta.estimatedMinutes);
  const estimatedMinutes =
    Number.isFinite(rawMinutes) && rawMinutes > 0
      ? Math.round(rawMinutes)
      : null;

  const concepts = normalizeStringArray(meta.concepts ?? meta.tags);

  const rawCodeExample = meta.code_example ?? meta.codeExample;
  const codeExample =
    rawCodeExample &&
    typeof rawCodeExample === "object" &&
    typeof rawCodeExample.code === "string" &&
    rawCodeExample.code.trim()
      ? {
          language:
            typeof rawCodeExample.language === "string" &&
            rawCodeExample.language.trim()
              ? rawCodeExample.language.trim()
              : "javascript",
          code: rawCodeExample.code,
        }
      : null;

  return {
    id: question.id,
    slug: question.slug,
    title: question.title,
    prompt: question.prompt,
    domain: question.domain,
    difficulty: question.difficulty,
    difficultyLabel:
      DIFFICULTY_LABELS[question.difficulty] || question.difficulty,
    companyTag: question.company_tag || null,
    roadmapItemId: question.roadmap_item_id || null,
    canonicalSkillId: question.canonical_skill_id || null,
    topic: rawTopic,
    categoryGroup,
    questionType,
    estimatedMinutes,
    concepts,
    codeExample,
    relatedSlugs: normalizeStringArray(meta.related_slugs ?? meta.relatedSlugs),
    // HR public guidance metadata (never contains sample/reference answers)
    purpose:
      typeof meta.purpose === "string" && meta.purpose.trim()
        ? meta.purpose.trim()
        : null,
    starApplicable: Boolean(meta.star_applicable ?? meta.starApplicable),
    suggestedStructure: normalizeStringArray(
      meta.suggested_structure ?? meta.suggestedStructure
    ),
    importantPoints: normalizeStringArray(
      meta.important_points ?? meta.importantPoints
    ),
    commonMistakes: normalizeStringArray(
      meta.common_mistakes ?? meta.commonMistakes
    ),
  };
}

/**
 * Serializes a student's personal response (free-form or STAR) for practice_attempts.submitted_answer.
 */
export function serializeInterviewResponse({
  mode = "text",
  answer = "",
  star = null,
} = {}) {
  if (mode === "star" && star && typeof star === "object") {
    return JSON.stringify({
      mode: "star",
      answer: typeof answer === "string" ? answer : "",
      star: {
        situation: typeof star.situation === "string" ? star.situation : "",
        task: typeof star.task === "string" ? star.task : "",
        action: typeof star.action === "string" ? star.action : "",
        result: typeof star.result === "string" ? star.result : "",
      },
    });
  }

  return JSON.stringify({
    mode: "text",
    answer: typeof answer === "string" ? answer : "",
  });
}

/**
 * Safely parses practice_attempts.submitted_answer into a normalized personal response object.
 */
export function parseInterviewResponse(rawAnswer) {
  if (typeof rawAnswer !== "string" || !rawAnswer) {
    return {
      mode: "text",
      answer: "",
      star: { situation: "", task: "", action: "", result: "" },
      previewText: "",
    };
  }

  const trimmed = rawAnswer.trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === "object") {
        const star =
          parsed.star && typeof parsed.star === "object"
            ? {
                situation:
                  typeof parsed.star.situation === "string"
                    ? parsed.star.situation
                    : "",
                task:
                  typeof parsed.star.task === "string" ? parsed.star.task : "",
                action:
                  typeof parsed.star.action === "string"
                    ? parsed.star.action
                    : "",
                result:
                  typeof parsed.star.result === "string"
                    ? parsed.star.result
                    : "",
              }
            : { situation: "", task: "", action: "", result: "" };

        const answer =
          typeof parsed.answer === "string" ? parsed.answer : "";
        const mode = parsed.mode === "star" ? "star" : "text";
        const previewParts =
          mode === "star"
            ? [star.situation, star.task, star.action, star.result, answer]
            : [answer];
        const previewText = previewParts
          .map((p) => (p || "").trim())
          .filter(Boolean)
          .join(" · ");

        return { mode, answer, star, previewText };
      }
    } catch {
      // Fall through to plain text
    }
  }

  return {
    mode: "text",
    answer: rawAnswer,
    star: { situation: "", task: "", action: "", result: "" },
    previewText: trimmed,
  };
}

function summarizeQuestionStatus(attemptsForQuestion = []) {
  if (!attemptsForQuestion.length) {
    return "not_started";
  }
  const hasReviewed = attemptsForQuestion.some((a) => a.status === "reviewed");
  return hasReviewed ? "reviewed" : "attempted";
}

/**
 * Pure builder for Technical Preparation Roadmap categories and ordered topics.
 */
export function buildTechnicalRoadmapSummary({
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
  const bookmarkedItemIds = new Set(
    (Array.isArray(bookmarks) ? bookmarks : [])
      .filter((bm) => bm.target_type === "roadmap_item" && bm.roadmap_item_id)
      .map((bm) => bm.roadmap_item_id)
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

  const categoryBuckets = new Map();
  for (const catName of TECHNICAL_CATEGORY_SEQUENCE) {
    categoryBuckets.set(catName, []);
  }

  let completedTopics = 0;
  let inProgressTopics = 0;
  let notStartedTopics = 0;

  const baseTopics = orderedItems.map((item, idx) => {
    const prog = progressByItemId.get(item.id) || null;
    const linkedQuestions = (questionsByTopicId.get(item.id) || []).length
      ? questionsByTopicId.get(item.id)
      : questionItems.filter(
          (q) =>
            !q.roadmapItemId &&
            q.topic &&
            q.topic.toLowerCase() === item.title.toLowerCase()
        );

    const attemptedCount = linkedQuestions.filter(
      (q) => q.practiceStatus !== "not_started"
    ).length;
    const reviewedCount = linkedQuestions.filter(
      (q) => q.practiceStatus === "reviewed"
    ).length;

    const status = deriveTechnicalTopicStatus({
      rawStatus: prog?.status || null,
      attemptedCount,
      reviewedCount,
    });
    if (status === "completed") completedTopics += 1;
    else if (status === "in_progress") inProgressTopics += 1;
    else notStartedTopics += 1;

    const categoryTitle = item.category || "Programming Fundamentals";
    const topicRecord = {
      id: item.id,
      roadmapId: item.roadmap_id,
      slug: item.slug || item.id,
      title: item.title,
      description: item.description || "",
      learningObjectives: normalizeStringArray(item.learning_objectives),
      category: categoryTitle,
      difficulty: item.difficulty || "easy",
      difficultyLabel:
        DIFFICULTY_LABELS[item.difficulty] || item.difficulty || "Easy",
      estimatedMinutes: item.estimated_minutes ?? 35,
      sortOrder: item.sort_order ?? idx + 1,
      stepNumber: idx + 1,
      canonicalSkillId: item.canonical_skill_id || null,
      status,
      completedAt: prog?.completed_at || null,
      isBookmarked: bookmarkedItemIds.has(item.id),
      questionCount: linkedQuestions.length,
      attemptedCount,
      reviewedCount,
      questions: linkedQuestions,
    };

    if (!categoryBuckets.has(categoryTitle)) {
      categoryBuckets.set(categoryTitle, []);
    }
    categoryBuckets.get(categoryTitle).push(topicRecord);

    return topicRecord;
  });

  const categories = [];
  const numberedTopicsById = new Map();
  let customModuleCounter = TECHNICAL_CATEGORY_SEQUENCE.length;

  for (const [catTitle, catTopics] of categoryBuckets.entries()) {
    if (catTopics.length === 0) continue;
    const meta = TECHNICAL_MODULE_META[catTitle];
    const moduleNumber = meta?.moduleNumber ?? ++customModuleCounter;

    const numberedTopics = catTopics.map((topic, topicIdx) => {
      const topicNumber = topicIdx + 1;
      const enriched = {
        ...topic,
        moduleNumber,
        topicNumber,
        topicCode: `${moduleNumber}.${topicNumber}`,
      };
      numberedTopicsById.set(topic.id, enriched);
      return enriched;
    });

    const catCompleted = numberedTopics.filter(
      (t) => t.status === "completed"
    ).length;
    const catInProgress = numberedTopics.filter(
      (t) => t.status === "in_progress"
    ).length;
    categories.push({
      title: catTitle,
      moduleNumber,
      description: meta?.description || "",
      totalTopics: numberedTopics.length,
      completedTopics: catCompleted,
      inProgressTopics: catInProgress,
      completionPercentage: calculateCompletionRate(
        catCompleted,
        numberedTopics.length
      ),
      topics: numberedTopics,
    });
  }

  categories.sort((a, b) => a.moduleNumber - b.moduleNumber);
  const topics = baseTopics.map((t) => numberedTopicsById.get(t.id) || t);

  const nextTopic =
    topics.find((t) => t.status === "in_progress") ||
    topics.find((t) => t.status === "not_started") ||
    topics[0] ||
    null;

  return {
    roadmapId: roadmap?.id || orderedItems[0]?.roadmap_id || null,
    title: roadmap?.title || "Technical Preparation Roadmap",
    description:
      roadmap?.description ||
      "Master Programming Fundamentals, OOP, DSA, DBMS, Operating Systems, and Computer Networks.",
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
 * Pure builder for /app/interview/technical discovery stats, topic groups, and question cards.
 */
export function buildTechnicalInterviewDashboard({
  questions = [],
  attempts = [],
  bookmarks = [],
  roadmap = null,
  roadmapItems = [],
  roadmapProgress = [],
} = {}) {
  const technicalQuestions = (Array.isArray(questions) ? questions : [])
    .map(extractInterviewQuestion)
    .filter((q) => q && TECHNICAL_DOMAIN_SET.has(q.domain));

  const questionById = new Map(technicalQuestions.map((q) => [q.id, q]));
  const techAttempts = (Array.isArray(attempts) ? attempts : []).filter((a) =>
    questionById.has(a.question_id)
  );
  const bookmarkedIds = new Set(
    (Array.isArray(bookmarks) ? bookmarks : [])
      .filter((bm) => bm.target_type === "question" && bm.question_id)
      .map((bm) => bm.question_id)
  );

  const attemptsByQuestionId = new Map();
  for (const attempt of techAttempts) {
    if (!attemptsByQuestionId.has(attempt.question_id)) {
      attemptsByQuestionId.set(attempt.question_id, []);
    }
    attemptsByQuestionId.get(attempt.question_id).push(attempt);
  }

  const attemptedQuestionIds = new Set();
  const reviewedQuestionIds = new Set();
  const topicCounter = new Map();

  const items = technicalQuestions.map((q) => {
    const qAttempts = attemptsByQuestionId.get(q.id) || [];
    const practiceStatus = summarizeQuestionStatus(qAttempts);

    if (practiceStatus !== "not_started") {
      attemptedQuestionIds.add(q.id);
    }
    if (practiceStatus === "reviewed") {
      reviewedQuestionIds.add(q.id);
    }

    if (!topicCounter.has(q.topic)) {
      topicCounter.set(q.topic, {
        topic: q.topic,
        categoryGroup: q.categoryGroup,
        totalCount: 0,
        attemptedCount: 0,
        reviewedCount: 0,
      });
    }
    const topicBucket = topicCounter.get(q.topic);
    topicBucket.totalCount += 1;
    if (practiceStatus !== "not_started") topicBucket.attemptedCount += 1;
    if (practiceStatus === "reviewed") topicBucket.reviewedCount += 1;

    const latestAttempt = qAttempts[0] || null;
    const isBookmarked = bookmarkedIds.has(q.id);

    return {
      ...q,
      isBookmarked,
      practiceStatus,
      attemptCount: qAttempts.length,
      latestUpdatedAt: latestAttempt
        ? latestAttempt.updated_at || latestAttempt.created_at
        : null,
    };
  });

  const bookmarkedTechnicalCount = items.filter((q) => q.isBookmarked).length;
  const availableCount = technicalQuestions.length;
  const reviewedCount = reviewedQuestionIds.size;

  // Build structured category groups backed by real DB question counts per topic
  const categoryGroups = TECHNICAL_CATEGORY_GROUPS.map((group) => {
    const topics = group.topics.map((topicName) => {
      const bucket = topicCounter.get(topicName);
      return (
        bucket || {
          topic: topicName,
          categoryGroup: group.title,
          totalCount: 0,
          attemptedCount: 0,
          reviewedCount: 0,
        }
      );
    });

    // Include any DB-published custom topic assigned to this group that isn't in the preset list
    for (const bucket of topicCounter.values()) {
      if (
        bucket.categoryGroup === group.title &&
        !group.topics.some(
          (t) => t.toLowerCase() === bucket.topic.toLowerCase()
        )
      ) {
        topics.push(bucket);
      }
    }

    const totalQuestions = topics.reduce((sum, t) => sum + t.totalCount, 0);
    const reviewedQuestions = topics.reduce((sum, t) => sum + t.reviewedCount, 0);

    return {
      ...group,
      topics,
      totalQuestions,
      reviewedQuestions,
    };
  });

  const availableTopics = [...topicCounter.keys()].sort((a, b) =>
    a.localeCompare(b)
  );

  const nextCandidate =
    items.find((q) => q.practiceStatus === "not_started") ||
    items.find((q) => q.practiceStatus === "attempted") ||
    items[0] ||
    null;

  const roadmapSummary = buildTechnicalRoadmapSummary({
    roadmap,
    roadmapItems,
    roadmapProgress,
    bookmarks,
    questionItems: items,
  });

  const bookmarkedTopicsCount = roadmapSummary
    ? roadmapSummary.topics.filter((t) => t.isBookmarked).length
    : 0;

  return {
    stats: {
      availableQuestions: availableCount,
      attemptedQuestions: attemptedQuestionIds.size,
      reviewedQuestions: reviewedCount,
      bookmarkedQuestions: bookmarkedTechnicalCount,
      bookmarkedTopics: bookmarkedTopicsCount,
      completionPercentage: calculateCompletionRate(reviewedCount, availableCount),
    },
    categoryGroups,
    availableTopics,
    nextQuestionSlug: nextCandidate?.slug || null,
    questions: items,
    roadmapSummary,
  };
}

/**
 * Pure builder for /app/interview/technical/topics/:topicSlug dedicated topic learning page.
 */
export function buildTechnicalTopicWorkspace({
  topic,
  allTopics = [],
  roadmap = null,
  questions = [],
  codingQuestions = [],
  attempts = [],
  bookmarks = [],
  progressRow = null,
  topicBookmark = null,
  topicResources = [],
  resourceProgress = [],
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

  const safeAttempts = Array.isArray(attempts) ? attempts : [];
  const bookmarkedIds = new Set(
    (Array.isArray(bookmarks) ? bookmarks : [])
      .filter((bm) => bm.target_type === "question" && bm.question_id)
      .map((bm) => bm.question_id)
  );

  const parsedQuestions = (Array.isArray(questions) ? questions : [])
    .map(extractInterviewQuestion)
    .filter(
      (q) =>
        q &&
        TECHNICAL_DOMAIN_SET.has(q.domain) &&
        (q.roadmapItemId === topic.id ||
          (!q.roadmapItemId &&
            q.topic.toLowerCase() === topic.title.toLowerCase()))
    );

  let attemptedQuestions = 0;
  let reviewedQuestions = 0;

  const topicQuestions = parsedQuestions.map((q) => {
    const qAttempts = safeAttempts
      .filter((a) => a.question_id === q.id)
      .slice()
      .sort((a, b) => {
        const ta = new Date(a.updated_at || a.created_at || 0).getTime();
        const tb = new Date(b.updated_at || b.created_at || 0).getTime();
        return tb - ta;
      });
    const practiceStatus = summarizeQuestionStatus(qAttempts);
    if (practiceStatus !== "not_started") attemptedQuestions += 1;
    if (practiceStatus === "reviewed") reviewedQuestions += 1;

    const latestRaw = qAttempts[0] || null;
    const parsedLatest = latestRaw
      ? parseInterviewResponse(latestRaw.submitted_answer)
      : null;

    return {
      ...q,
      isBookmarked: bookmarkedIds.has(q.id),
      practiceStatus,
      attemptCount: qAttempts.length,
      latestAttempt: latestRaw
        ? {
            id: latestRaw.id,
            status: latestRaw.status === "reviewed" ? "reviewed" : "attempted",
            answer: parsedLatest?.answer || "",
            updatedAt: latestRaw.updated_at || latestRaw.created_at,
          }
        : null,
    };
  });

  // Match related Coding Practice problems sharing canonical_skill_id or topic title
  const relatedCodingProblems = (Array.isArray(codingQuestions) ? codingQuestions : [])
    .filter((cq) => {
      if (topic.canonical_skill_id && cq.canonical_skill_id === topic.canonical_skill_id) {
        return true;
      }
      const tags = Array.isArray(cq.options?.topic_tags) ? cq.options.topic_tags : [];
      return tags.some(
        (t) =>
          typeof t === "string" &&
          t.trim().toLowerCase() === topic.title.trim().toLowerCase()
      );
    })
    .map((cq) => ({
      id: cq.id,
      slug: cq.slug,
      title: cq.title,
      difficulty: cq.difficulty,
      difficultyLabel: DIFFICULTY_LABELS[cq.difficulty] || cq.difficulty,
      isSolved: safeAttempts.some(
        (a) => a.question_id === cq.id && a.status === "solved"
      ),
    }));

  const categoryTitle = topic.category || "Programming Fundamentals";
  const categoryItems = orderedTopics.filter(
    (t) => (t.category || "Programming Fundamentals") === categoryTitle
  );
  const idxInModule = categoryItems.findIndex((t) => t.id === topic.id);
  const moduleMeta = TECHNICAL_MODULE_META[categoryTitle];
  const moduleNumber = moduleMeta?.moduleNumber ?? 1;
  const topicNumber = idxInModule >= 0 ? idxInModule + 1 : 1;
  const topicCode = `${moduleNumber}.${topicNumber}`;

  const effectiveStatus = deriveTechnicalTopicStatus({
    rawStatus: progressRow?.status || null,
    attemptedCount: attemptedQuestions,
    reviewedCount: reviewedQuestions,
  });

  const topicSlug = topic.slug || topic.id;
  const curriculum = getTechnicalTopicCurriculum(topicSlug);
  const progressByResourceId = new Map(
    (Array.isArray(resourceProgress) ? resourceProgress : []).map((row) => [
      row.resource_id,
      row,
    ])
  );

  const rawResources =
    Array.isArray(topicResources) && topicResources.length > 0
      ? topicResources.map((r, index) => ({
          id: r.id,
          topicId: r.topic_id || topic.id,
          slug: r.slug,
          title: r.title,
          provider: r.provider,
          description: r.description || "",
          resourceType: r.resource_type,
          category: r.category,
          externalUrl: r.external_url,
          estimatedDuration: r.estimated_duration || "",
          isRecommended: Boolean(r.is_recommended),
          displayOrder: r.display_order ?? index + 1,
          isPersisted: true,
        }))
      : (curriculum.resources || []).map((r, index) => ({
          id: r.slug,
          topicId: topic.id,
          slug: r.slug,
          title: r.title,
          provider: r.provider,
          description: r.description || "",
          resourceType: r.resource_type,
          category: r.category,
          externalUrl: r.external_url,
          estimatedDuration: r.estimated_duration || "",
          isRecommended: Boolean(r.is_recommended),
          displayOrder: r.display_order ?? index + 1,
          isPersisted: false,
        }));

  const resources = rawResources
    .slice()
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .map((res) => {
      const rp = progressByResourceId.get(res.id) || null;
      return {
        ...res,
        isCompleted: Boolean(rp?.is_completed),
        isBookmarked: Boolean(rp?.is_bookmarked),
        openedAt: rp?.opened_at || null,
        completedAt: rp?.completed_at || null,
        lastAccessedAt: rp?.last_accessed_at || null,
      };
    });

  const recommendedResource =
    resources.find((r) => r.isRecommended) ||
    resources.find((r) => r.category === "Start Learning") ||
    resources[0] ||
    null;

  const lastAccessedResource =
    resources
      .filter((r) => Boolean(r.lastAccessedAt))
      .slice()
      .sort(
        (a, b) =>
          new Date(b.lastAccessedAt).getTime() -
          new Date(a.lastAccessedAt).getTime()
      )[0] || null;

  const completedResources = resources.filter((r) => r.isCompleted).length;
  const openedResources = resources.filter((r) => Boolean(r.openedAt)).length;
  const bookmarkedResources = resources.filter((r) => r.isBookmarked).length;

  return {
    topic: {
      id: topic.id,
      roadmapId: topic.roadmap_id,
      slug: topicSlug,
      title: topic.title,
      description: topic.description || "",
      whyImportant: curriculum.whyImportant || "",
      prerequisites: curriculum.prerequisites || [],
      category: categoryTitle,
      moduleNumber,
      topicNumber,
      topicCode,
      difficulty: topic.difficulty || "easy",
      difficultyLabel:
        DIFFICULTY_LABELS[topic.difficulty] || topic.difficulty || "Easy",
      estimatedMinutes: topic.estimated_minutes ?? 35,
      sortOrder: topic.sort_order ?? currentIdx + 1,
      stepNumber: currentIdx >= 0 ? currentIdx + 1 : 1,
      totalSteps: orderedTopics.length || 1,
      learningObjectives: normalizeStringArray(topic.learning_objectives),
      learningContent: topic.learning_content || "",
      resourceUrl: topic.resource_url || null,
      status: effectiveStatus,
      completedAt: progressRow?.completed_at || null,
      notes: progressRow?.notes || "",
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
    resources,
    recommendedResource,
    lastAccessedResource,
    questions: topicQuestions,
    relatedCodingProblems,
    progressStats: {
      totalQuestions: topicQuestions.length,
      attemptedQuestions,
      reviewedQuestions,
      completionPercentage: calculateCompletionRate(
        reviewedQuestions,
        topicQuestions.length
      ),
      totalResources: resources.length,
      completedResources,
      openedResources,
      bookmarkedResources,
      resourceCompletionPercentage: calculateCompletionRate(
        completedResources,
        resources.length
      ),
    },
  };
}

/**
 * Pure builder for /app/interview/technical/:slug (and later /app/interview/hr/:slug) workspace.
 */
export function buildInterviewQuestionWorkspace({
  question,
  allQuestions = [],
  attempts = [],
  bookmarks = [],
  allowedDomains = TECHNICAL_DOMAINS,
} = {}) {
  const domainSet = new Set(allowedDomains);
  const parsedQuestion = extractInterviewQuestion(question);
  if (!parsedQuestion || !domainSet.has(parsedQuestion.domain)) {
    return null;
  }

  const sameGroupQuestions = (Array.isArray(allQuestions) ? allQuestions : [])
    .map(extractInterviewQuestion)
    .filter((q) => q && domainSet.has(q.domain));

  const currentIdx = sameGroupQuestions.findIndex(
    (q) => q.slug === parsedQuestion.slug
  );
  const previousSlug =
    currentIdx > 0 ? sameGroupQuestions[currentIdx - 1].slug : null;
  const nextSlug =
    currentIdx >= 0 && currentIdx < sameGroupQuestions.length - 1
      ? sameGroupQuestions[currentIdx + 1].slug
      : null;

  const explicitRelated = new Set(parsedQuestion.relatedSlugs);
  const relatedQuestions = sameGroupQuestions
    .filter((q) => q.id !== parsedQuestion.id)
    .filter(
      (q) =>
        explicitRelated.has(q.slug) ||
        q.topic.toLowerCase() === parsedQuestion.topic.toLowerCase() ||
        q.concepts.some((c) => parsedQuestion.concepts.includes(c))
    )
    .slice(0, 3);

  const safeAttempts = (Array.isArray(attempts) ? attempts : [])
    .filter((a) => a.question_id === parsedQuestion.id)
    .slice()
    .sort((a, b) => {
      const ta = new Date(a.updated_at || a.created_at || 0).getTime();
      const tb = new Date(b.updated_at || b.created_at || 0).getTime();
      return tb - ta;
    });

  const responseHistory = safeAttempts.map((attempt) => {
    const parsed = parseInterviewResponse(attempt.submitted_answer);
    return {
      id: attempt.id,
      status: attempt.status === "reviewed" ? "reviewed" : "attempted",
      mode: parsed.mode,
      answer: parsed.answer,
      star: parsed.star,
      previewText: parsed.previewText,
      timeSpentSeconds: attempt.time_spent_seconds ?? 0,
      createdAt: attempt.created_at,
      updatedAt: attempt.updated_at || attempt.created_at,
    };
  });

  const latestAttempt = responseHistory[0] || null;
  const practiceStatus = summarizeQuestionStatus(safeAttempts);
  const isBookmarked = (Array.isArray(bookmarks) ? bookmarks : []).some(
    (bm) =>
      bm.target_type === "question" && bm.question_id === parsedQuestion.id
  );

  return {
    question: parsedQuestion,
    practiceStatus,
    isBookmarked,
    latestAttempt,
    responseHistory,
    relatedQuestions,
    previousSlug,
    nextSlug,
  };
}

/**
 * Fetches published technical & system-design interview questions, student responses, and bookmarks.
 */
export async function fetchTechnicalInterviewData(expectedUserId) {
  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const [questionsRes, attemptsRes, bookmarksRes, roadmapsRes] = await Promise.all([
    supabase
      .from("questions")
      .select(QUESTION_COLUMNS)
      .in("domain", TECHNICAL_DOMAINS)
      .eq("is_published", true)
      .order("created_at", { ascending: true }),
    supabase
      .from("practice_attempts")
      .select(ATTEMPT_COLUMNS)
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("bookmarks")
      .select(BOOKMARK_COLUMNS)
      .eq("user_id", userId)
      .in("target_type", ["question", "roadmap_item"]),
    supabase
      .from("roadmaps")
      .select(ROADMAP_COLUMNS)
      .eq("domain", "technical")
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
    throw toAppError(
      firstError,
      "Unable to load technical preparation data."
    );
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
        "Unable to load technical roadmap topics."
      );
    }
    roadmapItems = itemsRes.data ?? [];
    roadmapProgress = progressRes.data ?? [];
  }

  return buildTechnicalInterviewDashboard({
    questions: questionsRes.data ?? [],
    attempts: attemptsRes.data ?? [],
    bookmarks: bookmarksRes.data ?? [],
    roadmap,
    roadmapItems,
    roadmapProgress,
  });
}

/**
 * Fetches one Technical Roadmap topic by slug along with its learning content,
 * linked technical practice questions, related coding problems, and progress.
 */
export async function fetchTechnicalTopicWorkspace(expectedUserId, topicSlug) {
  if (!topicSlug || typeof topicSlug !== "string") {
    return null;
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const { data: roadmaps, error: rmErr } = await supabase
    .from("roadmaps")
    .select(ROADMAP_COLUMNS)
    .eq("domain", "technical")
    .eq("is_published", true)
    .order("created_at", { ascending: true });

  if (rmErr) {
    throw toAppError(rmErr, "Unable to load technical preparation roadmap.");
  }

  const roadmap = (roadmaps ?? [])[0] || null;
  if (!roadmap) {
    return null;
  }

  const [
    itemsRes,
    progressRes,
    bookmarksRes,
    techQuestionsRes,
    codingQuestionsRes,
    attemptsRes,
  ] = await Promise.all([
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
      .in("domain", TECHNICAL_DOMAINS)
      .eq("is_published", true)
      .order("created_at", { ascending: true }),
    supabase
      .from("questions")
      .select("id, slug, title, difficulty, options, canonical_skill_id, is_published")
      .eq("domain", "coding")
      .eq("is_published", true)
      .order("created_at", { ascending: true }),
    supabase
      .from("practice_attempts")
      .select(ATTEMPT_COLUMNS)
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
  ]);

  const firstError = [
    itemsRes.error,
    progressRes.error,
    bookmarksRes.error,
    techQuestionsRes.error,
    codingQuestionsRes.error,
    attemptsRes.error,
  ].filter(Boolean)[0];

  if (firstError) {
    throw toAppError(firstError, "Unable to load technical topic workspace.");
  }

  const allTopics = itemsRes.data ?? [];
  const topic =
    allTopics.find((t) => t.slug === topicSlug || t.id === topicSlug) || null;
  if (!topic) {
    return null;
  }

  const progressRow =
    (progressRes.data ?? []).find((p) => p.roadmap_item_id === topic.id) || null;
  const topicBookmark =
    (bookmarksRes.data ?? []).find(
      (bm) => bm.target_type === "roadmap_item" && bm.roadmap_item_id === topic.id
    ) || null;

  const [resourcesRes, resourceProgressRes] = await Promise.all([
    supabase
      .from("topic_resources")
      .select(TOPIC_RESOURCE_COLUMNS)
      .eq("topic_id", topic.id)
      .order("display_order", { ascending: true }),
    supabase
      .from("student_resource_progress")
      .select(RESOURCE_PROGRESS_COLUMNS)
      .eq("user_id", userId)
      .eq("topic_id", topic.id),
  ]);

  if (resourcesRes.error) {
    throw toAppError(resourcesRes.error, "Unable to load topic learning resources.");
  }
  if (resourceProgressRes.error) {
    throw toAppError(
      resourceProgressRes.error,
      "Unable to load resource progress."
    );
  }

  return buildTechnicalTopicWorkspace({
    topic,
    allTopics,
    roadmap,
    questions: techQuestionsRes.data ?? [],
    codingQuestions: codingQuestionsRes.data ?? [],
    attempts: attemptsRes.data ?? [],
    bookmarks: bookmarksRes.data ?? [],
    progressRow,
    topicBookmark,
    topicResources: resourcesRes.data ?? [],
    resourceProgress: resourceProgressRes.data ?? [],
  });
}

/**
 * Fetches one published interview question by slug, neighbor navigation, related questions,
 * student response history, and bookmark status. Never queries reference answers upfront.
 */
export async function fetchInterviewQuestionWorkspace(
  expectedUserId,
  slug,
  { domains = TECHNICAL_DOMAINS } = {}
) {
  if (!slug || typeof slug !== "string") {
    return null;
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const [questionRes, allQuestionsRes] = await Promise.all([
    supabase
      .from("questions")
      .select(QUESTION_COLUMNS)
      .eq("slug", slug)
      .in("domain", domains)
      .eq("is_published", true)
      .maybeSingle(),
    supabase
      .from("questions")
      .select(QUESTION_COLUMNS)
      .in("domain", domains)
      .eq("is_published", true)
      .order("created_at", { ascending: true }),
  ]);

  if (questionRes.error) {
    throw toAppError(
      questionRes.error,
      "Unable to load interview question details."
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
      .order("updated_at", { ascending: false }),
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
      "Unable to load your responses or bookmark state."
    );
  }

  return buildInterviewQuestionWorkspace({
    question,
    allQuestions: allQuestionsRes.data ?? [],
    attempts: attemptsRes.data ?? [],
    bookmarks: bookmarksRes.data ?? [],
    allowedDomains: domains,
  });
}

/**
 * Fetches protected reference answer material strictly through the scoped PostgreSQL
 * get_interview_question_reference SECURITY DEFINER RPC.
 */
export async function fetchInterviewQuestionReference(expectedUserId, questionId) {
  if (!questionId) {
    throw new AppError("Missing interview question identifier.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase } = await requireAuthenticatedSessionUser(expectedUserId);

  const { data, error } = await supabase.rpc("get_interview_question_reference", {
    p_question_id: questionId,
  });

  if (error) {
    throw toAppError(
      error,
      "Unable to retrieve reference material for this question."
    );
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    return null;
  }

  return {
    questionId: row.question_id,
    domain: row.domain,
    referenceAnswer: row.reference_answer || "",
    keyPoints: normalizeStringArray(row.key_points),
    sampleCode:
      row.sample_code && typeof row.sample_code === "object"
        ? {
            language:
              typeof row.sample_code.language === "string"
                ? row.sample_code.language
                : "javascript",
            code:
              typeof row.sample_code.code === "string"
                ? row.sample_code.code
                : "",
          }
        : null,
    starSample:
      row.star_sample && typeof row.star_sample === "object"
        ? row.star_sample
        : null,
  };
}

/**
 * Saves or updates a student's subjective personal interview response in practice_attempts.
 * Strictly enforces status in ('attempted', 'reviewed') and score = null (never graded).
 */
export async function saveInterviewResponse(
  expectedUserId,
  {
    attemptId = null,
    questionId,
    mode = "text",
    answer = "",
    star = null,
    status = "attempted",
    timeSpentSeconds = 0,
    saveAsNewRevision = false,
  } = {}
) {
  if (!questionId) {
    throw new AppError("Missing interview question identifier.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const normalizedStatus = status === "reviewed" ? "reviewed" : "attempted";
  const serialized = serializeInterviewResponse({ mode, answer, star });
  const parsed = parseInterviewResponse(serialized);

  if (normalizedStatus === "attempted" && !parsed.previewText) {
    throw new AppError(
      "Please write your response notes before saving a draft.",
      {
        code: "VALIDATION_ERROR",
        status: 400,
      }
    );
  }

  if (serialized.length > MAX_INTERVIEW_RESPONSE_LENGTH) {
    throw new AppError(
      `Response must be ${MAX_INTERVIEW_RESPONSE_LENGTH} characters or fewer.`,
      {
        code: "VALIDATION_ERROR",
        status: 400,
      }
    );
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const safeSeconds =
    Number.isFinite(Number(timeSpentSeconds)) && Number(timeSpentSeconds) >= 0
      ? Math.round(Number(timeSpentSeconds))
      : 0;

  if (attemptId && !saveAsNewRevision) {
    const { data, error } = await supabase
      .from("practice_attempts")
      .update({
        status: normalizedStatus,
        score: null,
        time_spent_seconds: safeSeconds,
        submitted_answer: serialized,
      })
      .eq("id", attemptId)
      .eq("user_id", userId)
      .select(ATTEMPT_COLUMNS)
      .single();

    if (error) {
      throw toAppError(error, "Unable to update your saved interview response.");
    }

    return data;
  }

  const { data, error } = await supabase
    .from("practice_attempts")
    .insert({
      user_id: userId,
      question_id: questionId,
      status: normalizedStatus,
      score: null,
      time_spent_seconds: safeSeconds,
      submitted_answer: serialized,
    })
    .select(ATTEMPT_COLUMNS)
    .single();

  if (error) {
    throw toAppError(error, "Unable to save your interview response.");
  }

  return data;
}

/**
 * Toggles a student's bookmark on an interview question using target_type = 'question'.
 */
export async function toggleInterviewQuestionBookmark(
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
 * Persists a student's interaction with a Technical Preparation external resource
 * (opening a link, marking a resource complete, or bookmarking it) under strict user RLS.
 * Opening a resource updates `opened_at` and `last_accessed_at` only and never marks it completed.
 */
export async function trackTechnicalResourceInteraction(
  expectedUserId,
  { topicId, resourceId, markOpened = false, isCompleted, isBookmarked } = {}
) {
  if (!topicId || !resourceId) {
    throw new AppError("Missing topic or resource identifier.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;
  const nowIso = new Date().toISOString();

  const { data: existing, error: lookupError } = await supabase
    .from("student_resource_progress")
    .select(RESOURCE_PROGRESS_COLUMNS)
    .eq("user_id", userId)
    .eq("resource_id", resourceId)
    .maybeSingle();

  if (lookupError) {
    throw toAppError(lookupError, "Unable to inspect resource progress.");
  }

  const nextCompleted =
    typeof isCompleted === "boolean"
      ? isCompleted
      : Boolean(existing?.is_completed);
  const nextBookmarked =
    typeof isBookmarked === "boolean"
      ? isBookmarked
      : Boolean(existing?.is_bookmarked);
  const nextOpenedAt =
    existing?.opened_at || (markOpened ? nowIso : null);

  if (existing?.id) {
    const { data, error: updateError } = await supabase
      .from("student_resource_progress")
      .update({
        is_completed: nextCompleted,
        is_bookmarked: nextBookmarked,
        opened_at: nextOpenedAt,
        last_accessed_at: nowIso,
      })
      .eq("id", existing.id)
      .eq("user_id", userId)
      .select(RESOURCE_PROGRESS_COLUMNS)
      .single();

    if (updateError) {
      throw toAppError(updateError, "Unable to update resource progress.");
    }
    return data;
  }

  const { data, error: insertError } = await supabase
    .from("student_resource_progress")
    .insert({
      user_id: userId,
      topic_id: topicId,
      resource_id: resourceId,
      is_completed: nextCompleted,
      is_bookmarked: nextBookmarked,
      opened_at: nextOpenedAt,
      last_accessed_at: nowIso,
    })
    .select(RESOURCE_PROGRESS_COLUMNS)
    .single();

  if (insertError) {
    throw toAppError(insertError, "Unable to save resource progress.");
  }
  return data;
}
