import {
  DSA_COLLECTION_META,
  DSA_TRACKER_STATUSES,
  VALID_DSA_TRACKER_STATUS_SET,
  resolveExternalPlatform,
} from "../data/dsa100Problems.js";
import { DIFFICULTY_LABELS, DIFFICULTY_LEVELS } from "../shared/constants/difficulty.js";
import { AppError, toAppError } from "../shared/errors.js";
import { getSupabase } from "../shared/supabaseRegistry.js";

export const CODING_LANGUAGES = [
  {
    id: "python",
    label: "Python",
    starterCode: "# Write your Python solution here\n",
  },
  {
    id: "javascript",
    label: "JavaScript",
    starterCode: "// Write your JavaScript solution here\n",
  },
  {
    id: "cpp",
    label: "C++",
    starterCode: "// Write your C++ solution here\n",
  },
  {
    id: "java",
    label: "Java",
    starterCode: "// Write your Java solution here\n",
  },
];

export const VALID_LANGUAGE_IDS = new Set(CODING_LANGUAGES.map((l) => l.id));
export const MAX_SOURCE_CODE_LENGTH = 64000;

export const EXECUTION_UNAVAILABLE_MESSAGE =
  "Execution provider not configured. Live code execution and automated verdict grading require Phase 10B backend integration.";

const QUESTION_COLUMNS =
  "id, slug, title, prompt, domain, difficulty, company_tag, collection_slug, serial_number, topic_pattern, external_url, options, is_published, created_at, updated_at";
const ATTEMPT_COLUMNS =
  "id, user_id, question_id, status, score, time_spent_seconds, submitted_answer, created_at, updated_at";
const DSA_PROGRESS_COLUMNS =
  "id, user_id, question_id, tracker_status, attempt_date, personal_notes, opened_at, solved_at, created_at, updated_at";
const BOOKMARK_COLUMNS =
  "id, user_id, target_type, question_id, roadmap_item_id, created_at, updated_at";

const MAX_PERSONAL_NOTES_LENGTH = 5000;

export function getTrackerStatusLabel(status) {
  const match = DSA_TRACKER_STATUSES.find((item) => item.value === status);
  return match ? match.label : "Not Started";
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
    throw new AppError("Authentication required to access coding practice.", {
      code: "UNAUTHENTICATED",
      status: 401,
    });
  }

  return { supabase, user };
}

export function getLanguageMeta(languageId) {
  return (
    CODING_LANGUAGES.find((lang) => lang.id === languageId) || CODING_LANGUAGES[0]
  );
}

/**
 * Serializes editor draft language & source code into practice_attempts.submitted_answer TEXT.
 */
export function serializeCodingAttemptAnswer({ language, code }) {
  const normalizedLang = VALID_LANGUAGE_IDS.has(language) ? language : "python";
  return JSON.stringify({
    language: normalizedLang,
    code: typeof code === "string" ? code : "",
  });
}

/**
 * Safely parses stored practice_attempts.submitted_answer into { language, code }.
 */
export function parseCodingAttemptAnswer(rawAnswer) {
  if (typeof rawAnswer !== "string" || !rawAnswer) {
    return { language: null, code: "" };
  }

  const trimmed = rawAnswer.trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === "object" && "code" in parsed) {
        return {
          language: VALID_LANGUAGE_IDS.has(parsed.language)
            ? parsed.language
            : null,
          code: typeof parsed.code === "string" ? parsed.code : "",
        };
      }
    } catch {
      // Fall through to raw text if not valid JSON
    }
  }

  return { language: null, code: rawAnswer };
}

/**
 * Extracts strictly public schema-backed fields from a coding question row.
 * Explicitly strips/ignores any hidden test case keys if present.
 */
export function extractCodingProblemDetails(question) {
  if (!question || question.domain !== "coding" || question.is_published === false) {
    return null;
  }

  const meta =
    question.options &&
    typeof question.options === "object" &&
    !Array.isArray(question.options)
      ? question.options
      : {};

  const rawTopics = Array.isArray(meta.topic_tags)
    ? meta.topic_tags
    : Array.isArray(meta.topicTags)
      ? meta.topicTags
      : Array.isArray(meta.topics)
        ? meta.topics
        : [];

  const topicSet = new Set(
    rawTopics
      .filter((t) => typeof t === "string" && t.trim())
      .map((t) => t.trim())
  );
  if (typeof question.topic_pattern === "string" && question.topic_pattern.trim()) {
    topicSet.add(question.topic_pattern.trim());
  }

  const collectionSlug =
    (typeof question.collection_slug === "string" && question.collection_slug.trim()) ||
    (typeof meta.collection === "string" && meta.collection.trim()) ||
    null;

  if (
    !collectionSlug &&
    typeof question.company_tag === "string" &&
    question.company_tag.trim()
  ) {
    topicSet.add(question.company_tag.trim());
  }

  const serialNumber = Number.isInteger(question.serial_number)
    ? question.serial_number
    : Number.isInteger(meta.serialNumber)
      ? meta.serialNumber
      : null;

  const topicPattern =
    (typeof question.topic_pattern === "string" && question.topic_pattern.trim()) ||
    (Array.isArray(meta.topics) && typeof meta.topics[0] === "string"
      ? meta.topics[0].trim()
      : null);

  const externalUrl =
    (typeof question.external_url === "string" && question.external_url.trim()) ||
    (typeof meta.externalUrl === "string" && meta.externalUrl.trim()) ||
    null;

  const externalPlatform = externalUrl
    ? meta.externalPlatform || resolveExternalPlatform(externalUrl)
    : null;

  const isExternalTracker = Boolean(
    externalUrl && (collectionSlug || meta.isExternalTracker)
  );

  const rawExamples = Array.isArray(meta.examples)
    ? meta.examples
    : Array.isArray(meta.samples)
      ? meta.samples
      : [];

  const examples = rawExamples
    .filter((ex) => ex && typeof ex === "object" && !ex.hidden && !ex.is_hidden)
    .map((ex) => ({
      input: typeof ex.input === "string" ? ex.input : String(ex.input ?? ""),
      output:
        typeof ex.output === "string"
          ? ex.output
          : String(ex.expected_output ?? ex.output ?? ""),
      explanation:
        typeof ex.explanation === "string" ? ex.explanation : null,
    }));

  const rawConstraints = meta.constraints;
  let constraints = [];
  if (Array.isArray(rawConstraints)) {
    constraints = rawConstraints
      .filter((c) => typeof c === "string" && c.trim())
      .map((c) => c.trim());
  } else if (typeof rawConstraints === "string" && rawConstraints.trim()) {
    constraints = rawConstraints
      .split(/\r?\n/)
      .map((c) => c.trim())
      .filter(Boolean);
  }

  const starterMap = {};
  const rawStarter =
    meta.starter_code && typeof meta.starter_code === "object"
      ? meta.starter_code
      : meta.starterCode && typeof meta.starterCode === "object"
        ? meta.starterCode
        : {};

  for (const lang of CODING_LANGUAGES) {
    starterMap[lang.id] =
      typeof rawStarter[lang.id] === "string" && rawStarter[lang.id].length > 0
        ? rawStarter[lang.id]
        : lang.starterCode;
  }

  return {
    id: question.id,
    slug: question.slug,
    title: question.title,
    prompt: question.prompt,
    difficulty: question.difficulty,
    difficultyLabel:
      DIFFICULTY_LABELS[question.difficulty] || question.difficulty,
    companyTag: question.company_tag || null,
    collectionSlug,
    serialNumber,
    topicPattern,
    externalUrl,
    externalPlatform,
    isExternalTracker,
    topicTags: [...topicSet],
    inputFormat:
      typeof (meta.input_format ?? meta.inputFormat) === "string"
        ? meta.input_format ?? meta.inputFormat
        : null,
    outputFormat:
      typeof (meta.output_format ?? meta.outputFormat) === "string"
        ? meta.output_format ?? meta.outputFormat
        : null,
    constraints,
    examples,
    starterCode: starterMap,
  };
}

function mapAttemptVerdictLabel(status) {
  if (status === "solved") return "Solved (Verified)";
  if (status === "reviewed") return "Reviewed";
  return "Draft Saved (Not Executed)";
}

/**
 * Pure builder for /app/practice/coding statistics, topics, and problem discovery rows,
 * including the 100 DSA Problems – Placement Preparation collection analytics.
 */
export function buildCodingDashboard({
  questions = [],
  attempts = [],
  bookmarks = [],
  dsaProgress = [],
} = {}) {
  const codingQuestions = (Array.isArray(questions) ? questions : [])
    .map(extractCodingProblemDetails)
    .filter(Boolean);

  const questionById = new Map(codingQuestions.map((q) => [q.id, q]));
  const codingAttempts = (Array.isArray(attempts) ? attempts : []).filter((a) =>
    questionById.has(a.question_id)
  );
  const bookmarkedQuestionIds = new Set(
    (Array.isArray(bookmarks) ? bookmarks : [])
      .filter((b) => b.target_type === "question" && b.question_id)
      .map((b) => b.question_id)
  );
  const progressByQuestionId = new Map(
    (Array.isArray(dsaProgress) ? dsaProgress : [])
      .filter((row) => questionById.has(row.question_id))
      .map((row) => [row.question_id, row])
  );

  const solvedIds = new Set();
  const solvedByDifficulty = {
    easy: new Set(),
    medium: new Set(),
    hard: new Set(),
  };
  const attemptsByQuestionId = new Map();

  for (const attempt of codingAttempts) {
    const q = questionById.get(attempt.question_id);
    if (!attemptsByQuestionId.has(attempt.question_id)) {
      attemptsByQuestionId.set(attempt.question_id, []);
    }
    attemptsByQuestionId.get(attempt.question_id).push(attempt);

    if (attempt.status === "solved") {
      solvedIds.add(attempt.question_id);
      if (q && DIFFICULTY_LEVELS.includes(q.difficulty)) {
        solvedByDifficulty[q.difficulty].add(attempt.question_id);
      }
    }
  }

  for (const [questionId, prog] of progressByQuestionId.entries()) {
    if (prog.tracker_status === "solved") {
      const q = questionById.get(questionId);
      solvedIds.add(questionId);
      if (q && DIFFICULTY_LEVELS.includes(q.difficulty)) {
        solvedByDifficulty[q.difficulty].add(questionId);
      }
    }
  }

  const allTopics = new Set();
  let attemptedUnsolvedCount = 0;

  const problems = codingQuestions.map((q) => {
    for (const tag of q.topicTags) {
      allTopics.add(tag);
    }

    const qAttempts = attemptsByQuestionId.get(q.id) || [];
    const progress = progressByQuestionId.get(q.id) || null;
    const trackerStatus = VALID_DSA_TRACKER_STATUS_SET.has(progress?.tracker_status)
      ? progress.tracker_status
      : "not_started";
    const solved = solvedIds.has(q.id);
    const hasTrackerAttempt =
      trackerStatus === "in_progress" || trackerStatus === "review";
    const status = solved
      ? "solved"
      : qAttempts.length > 0 || hasTrackerAttempt
        ? "attempted"
        : "unsolved";

    if (status === "attempted") {
      attemptedUnsolvedCount += 1;
    }

    const latestAttempt = qAttempts[0] || null;
    const parsed = latestAttempt
      ? parseCodingAttemptAnswer(latestAttempt.submitted_answer)
      : { language: null };

    return {
      id: q.id,
      slug: q.slug,
      title: q.title,
      difficulty: q.difficulty,
      difficultyLabel: q.difficultyLabel,
      companyTag: q.companyTag,
      collectionSlug: q.collectionSlug,
      serialNumber: q.serialNumber,
      topicPattern: q.topicPattern,
      externalUrl: q.externalUrl,
      externalPlatform: q.externalPlatform,
      isExternalTracker: q.isExternalTracker,
      topicTags: q.topicTags,
      solved,
      status,
      trackerStatus,
      trackerStatusLabel: getTrackerStatusLabel(trackerStatus),
      attemptDate: progress?.attempt_date || null,
      personalNotes: progress?.personal_notes || "",
      openedAt: progress?.opened_at || null,
      solvedAt: progress?.solved_at || null,
      isBookmarked: bookmarkedQuestionIds.has(q.id),
      attemptCount: qAttempts.length,
      latestAttemptAt: latestAttempt
        ? latestAttempt.updated_at || latestAttempt.created_at
        : progress?.updated_at || null,
      latestLanguage: parsed.language,
      latestScore: latestAttempt?.score ?? null,
    };
  });

  const dsaProblems = problems
    .filter((p) => p.collectionSlug === DSA_COLLECTION_META.slug)
    .sort((a, b) => (a.serialNumber ?? 9999) - (b.serialNumber ?? 9999));

  const workspaceProblems = problems.filter(
    (p) => p.collectionSlug !== DSA_COLLECTION_META.slug
  );

  let dsaSolved = 0;
  let dsaInProgress = 0;
  let dsaReview = 0;
  let dsaNotStarted = 0;
  let dsaBookmarked = 0;

  const diffBuckets = {
    easy: { key: "easy", label: "Easy", total: 0, solved: 0, inProgress: 0, review: 0, notStarted: 0 },
    medium: { key: "medium", label: "Medium", total: 0, solved: 0, inProgress: 0, review: 0, notStarted: 0 },
    hard: { key: "hard", label: "Hard", total: 0, solved: 0, inProgress: 0, review: 0, notStarted: 0 },
  };
  const topicBucketsMap = new Map();

  for (const item of dsaProblems) {
    if (item.isBookmarked) dsaBookmarked += 1;

    if (item.trackerStatus === "solved") dsaSolved += 1;
    else if (item.trackerStatus === "in_progress") dsaInProgress += 1;
    else if (item.trackerStatus === "review") dsaReview += 1;
    else dsaNotStarted += 1;

    const diffKey = DIFFICULTY_LEVELS.includes(item.difficulty) ? item.difficulty : "easy";
    const diffBucket = diffBuckets[diffKey];
    diffBucket.total += 1;
    if (item.trackerStatus === "solved") diffBucket.solved += 1;
    else if (item.trackerStatus === "in_progress") diffBucket.inProgress += 1;
    else if (item.trackerStatus === "review") diffBucket.review += 1;
    else diffBucket.notStarted += 1;

    const patternLabel = item.topicPattern || "General";
    if (!topicBucketsMap.has(patternLabel)) {
      topicBucketsMap.set(patternLabel, {
        topicPattern: patternLabel,
        total: 0,
        solved: 0,
        inProgress: 0,
        review: 0,
        notStarted: 0,
      });
    }
    const topicBucket = topicBucketsMap.get(patternLabel);
    topicBucket.total += 1;
    if (item.trackerStatus === "solved") topicBucket.solved += 1;
    else if (item.trackerStatus === "in_progress") topicBucket.inProgress += 1;
    else if (item.trackerStatus === "review") topicBucket.review += 1;
    else topicBucket.notStarted += 1;
  }

  const dsaTotal = dsaProblems.length;
  const dsaAttempted = dsaSolved + dsaInProgress + dsaReview;
  const toPercentage = (num, den) => (den > 0 ? Math.round((num / den) * 100) : 0);

  const topicAnalytics = [...topicBucketsMap.values()].map((bucket) => ({
    ...bucket,
    completionPercentage: toPercentage(bucket.solved, bucket.total),
  }));

  const difficultyAnalytics = {
    easy: {
      ...diffBuckets.easy,
      completionPercentage: toPercentage(diffBuckets.easy.solved, diffBuckets.easy.total),
    },
    medium: {
      ...diffBuckets.medium,
      completionPercentage: toPercentage(diffBuckets.medium.solved, diffBuckets.medium.total),
    },
    hard: {
      ...diffBuckets.hard,
      completionPercentage: toPercentage(diffBuckets.hard.solved, diffBuckets.hard.total),
    },
  };

  return {
    stats: {
      publishedCount: codingQuestions.length,
      solvedCount: solvedIds.size,
      attemptedCount: attemptedUnsolvedCount,
      easySolved: solvedByDifficulty.easy.size,
      mediumSolved: solvedByDifficulty.medium.size,
      hardSolved: solvedByDifficulty.hard.size,
      totalSubmissions: codingAttempts.length,
    },
    availableTopics: [...allTopics].sort((a, b) => a.localeCompare(b)),
    problems,
    workspaceProblems,
    dsaCollection: {
      meta: DSA_COLLECTION_META,
      stats: {
        total: dsaTotal,
        solved: dsaSolved,
        inProgress: dsaInProgress,
        review: dsaReview,
        notStarted: dsaNotStarted,
        attempted: dsaAttempted,
        bookmarked: dsaBookmarked,
        completionPercentage: toPercentage(dsaSolved, dsaTotal),
      },
      difficultyAnalytics,
      topicAnalytics,
      availableTopics: topicAnalytics.map((t) => t.topicPattern),
      problems: dsaProblems,
    },
  };
}

/**
 * Pure builder for /app/practice/coding/:slug workspace details and attempt history.
 */
export function buildCodingProblemWorkspace({
  question,
  attempts = [],
  trackerProgress = null,
  isBookmarked = false,
  previousProblem = null,
  nextProblem = null,
} = {}) {
  const problem = extractCodingProblemDetails(question);
  if (!problem) {
    return null;
  }

  const safeAttempts = (Array.isArray(attempts) ? attempts : []).filter(
    (a) => a.question_id === problem.id
  );

  const submissionHistory = safeAttempts.map((attempt) => {
    const parsed = parseCodingAttemptAnswer(attempt.submitted_answer);
    return {
      id: attempt.id,
      questionId: attempt.question_id,
      questionTitle: problem.title,
      status: attempt.status,
      verdictLabel: mapAttemptVerdictLabel(attempt.status),
      score: attempt.score ?? null,
      language: parsed.language,
      languageLabel: parsed.language
        ? getLanguageMeta(parsed.language).label
        : "Not recorded",
      code: parsed.code,
      timeSpentSeconds: attempt.time_spent_seconds ?? 0,
      timestamp: attempt.updated_at || attempt.created_at,
    };
  });

  const trackerStatus = VALID_DSA_TRACKER_STATUS_SET.has(trackerProgress?.tracker_status)
    ? trackerProgress.tracker_status
    : "not_started";
  const latestWithCode = submissionHistory.find((item) => item.code) || null;
  const isSolved =
    trackerStatus === "solved" ||
    submissionHistory.some((item) => item.status === "solved");

  return {
    problem,
    isSolved,
    isBookmarked: Boolean(isBookmarked),
    trackerProgress: {
      trackerStatus,
      trackerStatusLabel: getTrackerStatusLabel(trackerStatus),
      attemptDate: trackerProgress?.attempt_date || null,
      personalNotes: trackerProgress?.personal_notes || "",
      openedAt: trackerProgress?.opened_at || null,
      solvedAt: trackerProgress?.solved_at || null,
      updatedAt: trackerProgress?.updated_at || null,
    },
    previousProblem: previousProblem
      ? {
          slug: previousProblem.slug,
          serialNumber: previousProblem.serial_number ?? previousProblem.serialNumber ?? null,
          title: previousProblem.title,
        }
      : null,
    nextProblem: nextProblem
      ? {
          slug: nextProblem.slug,
          serialNumber: nextProblem.serial_number ?? nextProblem.serialNumber ?? null,
          title: nextProblem.title,
        }
      : null,
    submissionHistory,
    latestDraft: latestWithCode
      ? {
          language: latestWithCode.language || CODING_LANGUAGES[0].id,
          code: latestWithCode.code,
        }
      : null,
    executionProvider: {
      isConfigured: false,
      message: EXECUTION_UNAVAILABLE_MESSAGE,
    },
  };
}

/**
 * Fetches published coding problems, student coding attempts, DSA tracker progress, and bookmarks.
 * @param {string} [expectedUserId]
 */
export async function fetchCodingDashboardData(expectedUserId) {
  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const [questionsRes, attemptsRes, progressRes, bookmarksRes] = await Promise.all([
    supabase
      .from("questions")
      .select(QUESTION_COLUMNS)
      .eq("domain", "coding")
      .eq("is_published", true)
      .order("serial_number", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),
    supabase
      .from("practice_attempts")
      .select(ATTEMPT_COLUMNS)
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("dsa_problem_progress")
      .select(DSA_PROGRESS_COLUMNS)
      .eq("user_id", userId),
    supabase
      .from("bookmarks")
      .select(BOOKMARK_COLUMNS)
      .eq("user_id", userId)
      .eq("target_type", "question"),
  ]);

  const firstError = [
    questionsRes.error,
    attemptsRes.error,
    progressRes.error,
    bookmarksRes.error,
  ].filter(Boolean)[0];
  if (firstError) {
    throw toAppError(firstError, "Unable to load coding practice problems.");
  }

  return buildCodingDashboard({
    questions: questionsRes.data ?? [],
    attempts: attemptsRes.data ?? [],
    dsaProgress: progressRes.data ?? [],
    bookmarks: bookmarksRes.data ?? [],
  });
}

/**
 * Fetches a single published coding question by slug, its tracker progress, bookmark state, and attempts.
 */
export async function fetchCodingProblemBySlug(expectedUserId, slug) {
  if (!slug || typeof slug !== "string") {
    return null;
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const { data: question, error: questionError } = await supabase
    .from("questions")
    .select(QUESTION_COLUMNS)
    .eq("slug", slug)
    .eq("domain", "coding")
    .eq("is_published", true)
    .maybeSingle();

  if (questionError) {
    throw toAppError(questionError, "Unable to load coding problem details.");
  }

  if (!question) {
    return null;
  }

  const queries = [
    supabase
      .from("practice_attempts")
      .select(ATTEMPT_COLUMNS)
      .eq("user_id", userId)
      .eq("question_id", question.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("dsa_problem_progress")
      .select(DSA_PROGRESS_COLUMNS)
      .eq("user_id", userId)
      .eq("question_id", question.id)
      .maybeSingle(),
    supabase
      .from("bookmarks")
      .select(BOOKMARK_COLUMNS)
      .eq("user_id", userId)
      .eq("target_type", "question")
      .eq("question_id", question.id)
      .maybeSingle(),
  ];

  const isCollectionItem = Boolean(
    question.collection_slug && Number.isInteger(question.serial_number)
  );

  if (isCollectionItem) {
    queries.push(
      supabase
        .from("questions")
        .select("slug, serial_number, title")
        .eq("collection_slug", question.collection_slug)
        .eq("serial_number", question.serial_number - 1)
        .eq("is_published", true)
        .maybeSingle(),
      supabase
        .from("questions")
        .select("slug, serial_number, title")
        .eq("collection_slug", question.collection_slug)
        .eq("serial_number", question.serial_number + 1)
        .eq("is_published", true)
        .maybeSingle()
    );
  }

  const [attemptsRes, progressRes, bookmarkRes, prevRes, nextRes] =
    await Promise.all(queries);

  const firstError = [
    attemptsRes?.error,
    progressRes?.error,
    bookmarkRes?.error,
    prevRes?.error,
    nextRes?.error,
  ].filter(Boolean)[0];

  if (firstError) {
    throw toAppError(firstError, "Unable to load your coding workspace state.");
  }

  return buildCodingProblemWorkspace({
    question,
    attempts: attemptsRes?.data ?? [],
    trackerProgress: progressRes?.data ?? null,
    isBookmarked: Boolean(bookmarkRes?.data?.id),
    previousProblem: prevRes?.data ?? null,
    nextProblem: nextRes?.data ?? null,
  });
}

/**
 * Persists tracker progress (status, attempt_date, personal_notes, opened_at) for a DSA problem.
 * Recording markOpened NEVER marks a problem solved automatically.
 */
export async function saveDsaTrackerProgress(
  expectedUserId,
  { questionId, trackerStatus, attemptDate, personalNotes, markOpened = false } = {}
) {
  if (!questionId) {
    throw new AppError("Missing coding problem identifier.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  if (trackerStatus !== undefined && !VALID_DSA_TRACKER_STATUS_SET.has(trackerStatus)) {
    throw new AppError("Please select a valid practice status.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);

  const { data: existing, error: fetchError } = await supabase
    .from("dsa_problem_progress")
    .select(DSA_PROGRESS_COLUMNS)
    .eq("user_id", user.id)
    .eq("question_id", questionId)
    .maybeSingle();

  if (fetchError) {
    throw toAppError(fetchError, "Unable to inspect existing problem progress.");
  }

  const nextStatus =
    trackerStatus !== undefined
      ? trackerStatus
      : existing?.tracker_status || "not_started";

  let nextAttemptDate = existing?.attempt_date || null;
  if (attemptDate !== undefined) {
    const trimmed = typeof attemptDate === "string" ? attemptDate.trim() : "";
    if (trimmed && !/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      throw new AppError("Attempt date must be formatted as YYYY-MM-DD.", {
        code: "VALIDATION_ERROR",
        status: 400,
      });
    }
    nextAttemptDate = trimmed || null;
  }

  const nextNotes =
    personalNotes !== undefined
      ? String(personalNotes ?? "").slice(0, MAX_PERSONAL_NOTES_LENGTH)
      : existing?.personal_notes || "";

  const nextOpenedAt = markOpened
    ? existing?.opened_at || new Date().toISOString()
    : existing?.opened_at || null;

  const { data, error } = await supabase
    .from("dsa_problem_progress")
    .upsert(
      {
        user_id: user.id,
        question_id: questionId,
        tracker_status: nextStatus,
        attempt_date: nextAttemptDate,
        personal_notes: nextNotes,
        opened_at: nextOpenedAt,
      },
      { onConflict: "user_id,question_id" }
    )
    .select(DSA_PROGRESS_COLUMNS)
    .single();

  if (error) {
    throw toAppError(error, "Unable to save problem tracker progress.");
  }

  return data;
}

/**
 * Toggles a question bookmark in public.bookmarks for the authenticated student.
 */
export async function toggleCodingBookmark(expectedUserId, { questionId } = {}) {
  if (!questionId) {
    throw new AppError("Missing coding problem identifier.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);

  const { data: existing, error: lookupError } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("user_id", user.id)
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
      .eq("user_id", user.id);

    if (deleteError) {
      throw toAppError(deleteError, "Unable to remove problem bookmark.");
    }
    return { isBookmarked: false };
  }

  const { error: insertError } = await supabase.from("bookmarks").insert({
    user_id: user.id,
    target_type: "question",
    question_id: questionId,
  });

  if (insertError) {
    throw toAppError(insertError, "Unable to bookmark problem.");
  }

  return { isBookmarked: true };
}

/**
 * Persists an unverified coding draft attempt in public.practice_attempts.
 * Strictly forces status = 'attempted' and score = null — never writes client-side
 * verified verdicts ('solved') without a real backend execution provider.
 */
export async function saveCodingAttemptDraft(
  expectedUserId,
  { questionId, language, code, timeSpentSeconds = 0 } = {}
) {
  if (!questionId) {
    throw new AppError("Missing coding problem identifier.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  if (!VALID_LANGUAGE_IDS.has(language)) {
    throw new AppError("Please choose a supported editor language.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  if (typeof code !== "string" || !code.trim()) {
    throw new AppError("Please write some code before saving a draft attempt.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  if (code.length > MAX_SOURCE_CODE_LENGTH) {
    throw new AppError(
      `Source code must be ${MAX_SOURCE_CODE_LENGTH} characters or fewer.`,
      { code: "VALIDATION_ERROR", status: 400 }
    );
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);

  const safeSeconds =
    Number.isFinite(Number(timeSpentSeconds)) && Number(timeSpentSeconds) >= 0
      ? Math.round(Number(timeSpentSeconds))
      : 0;

  const { data, error } = await supabase
    .from("practice_attempts")
    .insert({
      user_id: user.id,
      question_id: questionId,
      status: "attempted",
      score: null,
      time_spent_seconds: safeSeconds,
      submitted_answer: serializeCodingAttemptAnswer({ language, code }),
    })
    .select(ATTEMPT_COLUMNS)
    .single();

  if (error) {
    throw toAppError(error, "Unable to save your code draft.");
  }

  return data;
}

/**
 * Explicit guard against simulated execution in Phase 10A.
 * Rejects any execution/evaluation request cleanly until Phase 10B backend Judge0 is configured.
 */
export async function requestCodeExecution(expectedUserId) {
  await requireAuthenticatedSessionUser(expectedUserId);
  throw new AppError(EXECUTION_UNAVAILABLE_MESSAGE, {
    code: "EXECUTION_PROVIDER_NOT_CONFIGURED",
    status: 501,
  });
}
