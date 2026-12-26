import { ROUTES } from "../app/routes.js";
import { DIFFICULTY_LEVELS } from "../shared/constants/difficulty.js";
import { DOMAIN_LABELS } from "../shared/constants/domains.js";
import { AppError, toAppError } from "../shared/errors.js";
import { getSupabase } from "../shared/supabaseRegistry.js";
import { calculateCompletionRate } from "../shared/utils/score.js";
import {
  isCorrectAptitudeAttempt,
  isEvaluatedAptitudeAttempt,
} from "./aptitudeService.js";

const CODING_DOMAIN = "coding";
const APTITUDE_DOMAIN = "aptitude";
const INTERVIEW_DOMAINS = new Set(["technical", "hr", "system-design"]);

const DOMAIN_ROUTES = {
  coding: ROUTES.CODING_LIST,
  aptitude: ROUTES.APTITUDE_HOME,
  technical: ROUTES.INTERVIEW_TECHNICAL,
  hr: ROUTES.INTERVIEW_TECHNICAL,
  "system-design": ROUTES.INTERVIEW_TECHNICAL,
};

const ACTIVE_APPLICATION_STATUSES = new Set([
  "interested",
  "applied",
  "assessment_scheduled",
  "interview_scheduled",
  "in_progress",
  // Legacy aliases retained for historical rows
  "planning",
  "assessment",
  "interviewing",
]);

function getRoadmapItemRoute(item, roadmap) {
  const domain = item?.domain || roadmap?.domain;
  if (domain === APTITUDE_DOMAIN) {
    return item?.slug
      ? `/app/practice/aptitude/topics/${item.slug}`
      : ROUTES.APTITUDE_HOME;
  }
  if (domain === "technical" || domain === "system-design") {
    return item?.slug
      ? `/app/interview/technical/topics/${item.slug}`
      : ROUTES.INTERVIEW_TECHNICAL;
  }
  return DOMAIN_ROUTES[domain] || ROUTES.COMPANY_APPLICATIONS;
}

/**
 * Pure aggregation helper transforming raw database rows into dashboard metrics.
 * Zero mock values: all metrics derive strictly from actual Supabase records.
 * @param {{
 *   user: object,
 *   profile: object | null,
 *   preferences: object | null,
 *   roadmaps: object[],
 *   roadmapItems: object[],
 *   progressRows: object[],
 *   questions: object[],
 *   attempts: object[],
 *   bookmarks: object[],
 *   companyApplications?: object[],
 *   applicationSkills?: object[],
 *   applicationAssessments?: object[],
 *   applicationRoadmapTopics?: object[],
 *   applicationRounds?: object[],
 *   dsaProgress?: object[]
 * }} raw
 */
export function buildDashboardSummary({
  user,
  profile = null,
  preferences = null,
  roadmaps = [],
  roadmapItems = [],
  progressRows = [],
  questions = [],
  attempts = [],
  bookmarks = [],
  companyApplications = [],
  applicationSkills = [],
  applicationAssessments = [],
  applicationRoadmapTopics = [],
  applicationRounds = [],
  dsaProgress = [],
}) {
  const safeRoadmaps = Array.isArray(roadmaps) ? roadmaps : [];
  const safeItems = Array.isArray(roadmapItems) ? roadmapItems : [];
  const safeProgress = Array.isArray(progressRows) ? progressRows : [];
  const safeQuestions = Array.isArray(questions) ? questions : [];
  const safeAttempts = Array.isArray(attempts) ? attempts : [];
  const safeBookmarks = Array.isArray(bookmarks) ? bookmarks : [];
  const safeCompanies = Array.isArray(companyApplications)
    ? companyApplications
    : [];
  const safeAppSkills = Array.isArray(applicationSkills)
    ? applicationSkills
    : [];
  const safeAppAssessments = Array.isArray(applicationAssessments)
    ? applicationAssessments
    : [];
  const safeAppTopics = Array.isArray(applicationRoadmapTopics)
    ? applicationRoadmapTopics
    : [];
  const safeAppRounds = Array.isArray(applicationRounds)
    ? applicationRounds
    : [];
  const safeDsaProgress = Array.isArray(dsaProgress) ? dsaProgress : [];

  const itemById = new Map(safeItems.map((item) => [item.id, item]));
  const roadmapById = new Map(safeRoadmaps.map((rm) => [rm.id, rm]));
  const questionById = new Map(safeQuestions.map((q) => [q.id, q]));
  const progressByItemId = new Map(
    safeProgress.map((row) => [row.roadmap_item_id, row])
  );

  // 1. Learning & Roadmap Progress
  let completedActivitiesCount = 0;
  let inProgressActivitiesCount = 0;
  let pendingActivitiesCount = 0;

  const roadmapBreakdown = safeRoadmaps.map((roadmap) => {
    const items = safeItems.filter((item) => item.roadmap_id === roadmap.id);
    const total = items.length || Number(roadmap.item_count) || 0;
    let completed = 0;
    let inProgress = 0;

    for (const item of items) {
      const prog = progressByItemId.get(item.id);
      if (prog?.status === "completed") {
        completed += 1;
      } else if (prog?.status === "in_progress") {
        inProgress += 1;
      }
    }

    const pending = Math.max(0, total - completed - inProgress);
    completedActivitiesCount += completed;
    inProgressActivitiesCount += inProgress;
    pendingActivitiesCount += pending;

    return {
      id: roadmap.id,
      slug: roadmap.slug,
      title: roadmap.title,
      domain: roadmap.domain,
      domainLabel: DOMAIN_LABELS[roadmap.domain] || roadmap.domain,
      difficulty: roadmap.difficulty,
      completed,
      inProgress,
      pending,
      total,
      percentage: calculateCompletionRate(completed, total),
    };
  });

  // Surface active (started) roadmaps first on StudentDashboard
  roadmapBreakdown.sort((a, b) => {
    const aActive = a.inProgress > 0 || a.completed > 0 ? 1 : 0;
    const bActive = b.inProgress > 0 || b.completed > 0 ? 1 : 0;
    return bActive - aActive;
  });

  const totalLearningActivities =
    completedActivitiesCount + inProgressActivitiesCount + pendingActivitiesCount;
  const overallCompletionPercentage = calculateCompletionRate(
    completedActivitiesCount,
    totalLearningActivities
  );

  // 2. Coding Practice Statistics (strictly from domain='coding' attempts + questions)
  const codingQuestions = safeQuestions.filter((q) => q.domain === CODING_DOMAIN);
  const codingAttempts = safeAttempts.filter((attempt) => {
    const q = questionById.get(attempt.question_id);
    return q?.domain === CODING_DOMAIN;
  });

  const solvedCodingIdsByDifficulty = {
    easy: new Set(),
    medium: new Set(),
    hard: new Set(),
  };
  const allSolvedCodingIds = new Set();

  for (const attempt of codingAttempts) {
    if (attempt.status === "solved") {
      const q = questionById.get(attempt.question_id);
      allSolvedCodingIds.add(attempt.question_id);
      if (q && DIFFICULTY_LEVELS.includes(q.difficulty)) {
        solvedCodingIdsByDifficulty[q.difficulty].add(attempt.question_id);
      }
    }
  }

  for (const prog of safeDsaProgress) {
    if (prog.tracker_status === "solved") {
      const q = questionById.get(prog.question_id);
      if (q?.domain === CODING_DOMAIN) {
        allSolvedCodingIds.add(prog.question_id);
        if (DIFFICULTY_LEVELS.includes(q.difficulty)) {
          solvedCodingIdsByDifficulty[q.difficulty].add(prog.question_id);
        }
      }
    }
  }

  const dsaAttemptedProgress = safeDsaProgress.filter((prog) => {
    const q = questionById.get(prog.question_id);
    return (
      q?.domain === CODING_DOMAIN &&
      prog.tracker_status &&
      prog.tracker_status !== "not_started"
    );
  });
  const latestDsaProgress = dsaAttemptedProgress[0] || null;
  const latestCodingAttempt = codingAttempts[0] || null;
  let latestCodingEvent = null;
  if (latestCodingAttempt && latestDsaProgress) {
    const attemptTs = new Date(
      latestCodingAttempt.updated_at || latestCodingAttempt.created_at || 0
    ).getTime();
    const dsaTs = new Date(
      latestDsaProgress.updated_at || latestDsaProgress.created_at || 0
    ).getTime();
    latestCodingEvent = dsaTs > attemptTs ? { type: "dsa", row: latestDsaProgress } : { type: "attempt", row: latestCodingAttempt };
  } else if (latestCodingAttempt) {
    latestCodingEvent = { type: "attempt", row: latestCodingAttempt };
  } else if (latestDsaProgress) {
    latestCodingEvent = { type: "dsa", row: latestDsaProgress };
  }

  const latestCodingQuestion = latestCodingEvent
    ? questionById.get(latestCodingEvent.row.question_id) || null
    : null;

  const codingStats = {
    availableQuestions: codingQuestions.length,
    totalSolved: allSolvedCodingIds.size,
    easySolved: solvedCodingIdsByDifficulty.easy.size,
    mediumSolved: solvedCodingIdsByDifficulty.medium.size,
    hardSolved: solvedCodingIdsByDifficulty.hard.size,
    totalSubmissions: codingAttempts.length + dsaAttemptedProgress.length,
    recentAttempt: latestCodingEvent
      ? latestCodingEvent.type === "attempt"
        ? {
            id: latestCodingEvent.row.id,
            questionTitle: latestCodingQuestion?.title || "Coding Problem",
            difficulty: latestCodingQuestion?.difficulty || "easy",
            status: latestCodingEvent.row.status,
            score: latestCodingEvent.row.score,
            timestamp:
              latestCodingEvent.row.updated_at ||
              latestCodingEvent.row.created_at,
          }
        : {
            id: latestCodingEvent.row.id,
            questionTitle: latestCodingQuestion?.title || "Coding Problem",
            difficulty: latestCodingQuestion?.difficulty || "easy",
            status: latestCodingEvent.row.tracker_status,
            score: null,
            timestamp:
              latestCodingEvent.row.updated_at ||
              latestCodingEvent.row.created_at,
          }
      : null,
  };

  // 2b. Aptitude Preparation Statistics (strictly domain='aptitude', isolated from coding & interview)
  const aptitudeQuestions = safeQuestions.filter(
    (q) => q.domain === APTITUDE_DOMAIN
  );
  const aptitudeAttempts = safeAttempts.filter((attempt) => {
    const q = questionById.get(attempt.question_id);
    return q?.domain === APTITUDE_DOMAIN && isEvaluatedAptitudeAttempt(attempt);
  });
  const attemptedAptitudeQuestionIds = new Set(
    aptitudeAttempts.map((a) => a.question_id)
  );
  const solvedAptitudeQuestionIds = new Set();
  const solvedAptitudeByDifficulty = {
    easy: new Set(),
    medium: new Set(),
    hard: new Set(),
  };
  const correctAptitudeAttempts = [];

  for (const attempt of aptitudeAttempts) {
    if (isCorrectAptitudeAttempt(attempt)) {
      correctAptitudeAttempts.push(attempt);
      solvedAptitudeQuestionIds.add(attempt.question_id);
      const q = questionById.get(attempt.question_id);
      if (q && DIFFICULTY_LEVELS.includes(q.difficulty)) {
        solvedAptitudeByDifficulty[q.difficulty].add(attempt.question_id);
      }
    }
  }

  const latestAptitudeAttempt = aptitudeAttempts[0] || null;
  const latestAptitudeQuestion = latestAptitudeAttempt
    ? questionById.get(latestAptitudeAttempt.question_id) || null
    : null;

  const aptitudeStats = {
    availableQuestions: aptitudeQuestions.length,
    attemptedQuestions: attemptedAptitudeQuestionIds.size,
    solvedQuestions: solvedAptitudeQuestionIds.size,
    easySolved: solvedAptitudeByDifficulty.easy.size,
    mediumSolved: solvedAptitudeByDifficulty.medium.size,
    hardSolved: solvedAptitudeByDifficulty.hard.size,
    totalAttempts: aptitudeAttempts.length,
    correctAnswers: correctAptitudeAttempts.length,
    accuracyPercentage: calculateCompletionRate(
      correctAptitudeAttempts.length,
      aptitudeAttempts.length
    ),
    recentAttempt: latestAptitudeAttempt
      ? {
          id: latestAptitudeAttempt.id,
          questionTitle:
            latestAptitudeQuestion?.title || "Aptitude Question",
          slug: latestAptitudeQuestion?.slug || null,
          status: latestAptitudeAttempt.status,
          isCorrect: isCorrectAptitudeAttempt(latestAptitudeAttempt),
          score: latestAptitudeAttempt.score,
          timestamp:
            latestAptitudeAttempt.evaluated_at ||
            latestAptitudeAttempt.updated_at ||
            latestAptitudeAttempt.created_at,
        }
      : null,
  };

  // 3. Interview Preparation Progress (technical, hr, system-design domains)
  const interviewRoadmapItems = safeItems.filter((item) =>
    INTERVIEW_DOMAINS.has(item.domain)
  );
  const interviewQuestions = safeQuestions.filter((q) =>
    INTERVIEW_DOMAINS.has(q.domain)
  );
  const interviewAttempts = safeAttempts.filter((attempt) => {
    const q = questionById.get(attempt.question_id);
    return q && INTERVIEW_DOMAINS.has(q.domain);
  });

  let completedInterviewItems = 0;
  let pendingInterviewItems = 0;

  for (const item of interviewRoadmapItems) {
    const prog = progressByItemId.get(item.id);
    if (prog?.status === "completed") {
      completedInterviewItems += 1;
    } else {
      pendingInterviewItems += 1;
    }
  }

  const completedInterviewQuestionIds = new Set(
    interviewAttempts
      .filter((a) => a.status === "solved" || a.status === "reviewed")
      .map((a) => a.question_id)
  );
  const pendingInterviewQuestions = Math.max(
    0,
    interviewQuestions.length - completedInterviewQuestionIds.size
  );

  const scoredAssessments = interviewAttempts.filter(
    (a) => typeof a.score === "number" && !Number.isNaN(a.score)
  );
  const averageAssessmentScore =
    scoredAssessments.length > 0
      ? Math.round(
          scoredAssessments.reduce((sum, a) => sum + a.score, 0) /
            scoredAssessments.length
        )
      : null;

  const totalInterviewUnits =
    interviewRoadmapItems.length + interviewQuestions.length;
  const completedInterviewUnits =
    completedInterviewItems + completedInterviewQuestionIds.size;

  const interviewProgress = {
    completedSessions:
      completedInterviewItems + completedInterviewQuestionIds.size,
    pendingActivities: pendingInterviewItems + pendingInterviewQuestions,
    totalActivities: totalInterviewUnits,
    completionPercentage: calculateCompletionRate(
      completedInterviewUnits,
      totalInterviewUnits
    ),
    assessmentCount: scoredAssessments.length,
    averageAssessmentScore,
    recentInterviewAttempt: interviewAttempts[0]
      ? {
          id: interviewAttempts[0].id,
          title:
            questionById.get(interviewAttempts[0].question_id)?.title ||
            "Interview Question",
          domain:
            questionById.get(interviewAttempts[0].question_id)?.domain ||
            "technical",
          status: interviewAttempts[0].status,
          score: interviewAttempts[0].score,
          timestamp:
            interviewAttempts[0].updated_at || interviewAttempts[0].created_at,
        }
      : null,
  };

  // 4. Activity Overview (completed, in-progress, pending)
  const completedActivities = [];
  const inProgressActivities = [];
  const pendingActivities = [];

  for (const item of safeItems) {
    const prog = progressByItemId.get(item.id);
    const roadmap = roadmapById.get(item.roadmap_id);
    const entry = {
      id: `item-${item.id}`,
      title: item.title,
      category: roadmap?.title || DOMAIN_LABELS[item.domain] || "Roadmap",
      domain: item.domain,
      difficulty: item.difficulty,
      status: prog?.status || "not_started",
      timestamp: prog?.completed_at || prog?.updated_at || null,
      to: getRoadmapItemRoute(item, roadmap),
    };

    if (entry.status === "completed") {
      completedActivities.push(entry);
    } else if (entry.status === "in_progress") {
      inProgressActivities.push(entry);
    } else {
      pendingActivities.push(entry);
    }
  }

  for (const attempt of safeAttempts) {
    const q = questionById.get(attempt.question_id);
    if (!q) continue;
    if (q.domain === APTITUDE_DOMAIN && !isEvaluatedAptitudeAttempt(attempt)) {
      continue;
    }
    const entry = {
      id: `attempt-${attempt.id}`,
      title: q.title,
      category: DOMAIN_LABELS[q.domain] || "Practice",
      domain: q.domain,
      difficulty: q.difficulty,
      status: attempt.status === "solved" || attempt.status === "reviewed"
        ? "completed"
        : "in_progress",
      rawStatus: attempt.status,
      score: attempt.score,
      timestamp:
        (q.domain === APTITUDE_DOMAIN ? attempt.evaluated_at : null) ||
        attempt.updated_at ||
        attempt.created_at,
      to:
        q.domain === CODING_DOMAIN && q.slug
          ? `/app/practice/coding/${q.slug}`
          : q.domain === APTITUDE_DOMAIN && q.slug
            ? `/app/practice/aptitude/${q.slug}`
            : q.domain === "technical" && q.slug
              ? `/app/interview/technical/${q.slug}`
              : DOMAIN_ROUTES[q.domain] || ROUTES.DASHBOARD,
    };

    if (entry.status === "completed") {
      completedActivities.push(entry);
    } else {
      inProgressActivities.push(entry);
    }
  }

  // 5. Recommended Next Activities (strictly existing modules)
  const recommendations = [];

  if (preferences && !preferences.onboarding_completed) {
    recommendations.push({
      id: "rec-onboarding",
      title: "Complete Your Study Profile & Preferences",
      description:
        "Set your target role, graduation timeline, and preferred preparation domains.",
      badge: "Setup",
      to: ROUTES.ONBOARDING,
    });
  }

  for (const activity of inProgressActivities.slice(0, 2)) {
    recommendations.push({
      id: `rec-resume-${activity.id}`,
      title: `Resume: ${activity.title}`,
      description: `Continue your in-progress ${activity.category} module.`,
      badge: "In Progress",
      to: activity.to,
    });
  }

  for (const activity of pendingActivities.slice(0, 2)) {
    if (recommendations.length >= 4) break;
    recommendations.push({
      id: `rec-next-${activity.id}`,
      title: activity.title,
      description: `Next topic in ${activity.category} (${activity.difficulty}).`,
      badge: DOMAIN_LABELS[activity.domain] || "Roadmap",
      to: activity.to,
    });
  }

  if (recommendations.length < 4) {
    const practicedQuestionIds = new Set(
      safeAttempts
        .filter((a) => {
          const q = questionById.get(a.question_id);
          return q?.domain !== APTITUDE_DOMAIN || isEvaluatedAptitudeAttempt(a);
        })
        .map((a) => a.question_id)
    );
    const unattemptedCoding = codingQuestions.find(
      (q) => !practicedQuestionIds.has(q.id)
    );
    const unattemptedAptitude = safeQuestions.find(
      (q) => q.domain === APTITUDE_DOMAIN && !practicedQuestionIds.has(q.id)
    );

    if (unattemptedCoding) {
      recommendations.push({
        id: `rec-coding-${unattemptedCoding.id}`,
        title: `Solve: ${unattemptedCoding.title}`,
        description: `Practice ${unattemptedCoding.difficulty} coding problem.`,
        badge: "Coding",
        to: unattemptedCoding.slug
          ? `/app/practice/coding/${unattemptedCoding.slug}`
          : ROUTES.CODING_LIST,
      });
    } else if (codingAttempts.length === 0) {
      recommendations.push({
        id: "rec-coding-hub",
        title: "Start Coding & DSA Practice",
        description:
          "Begin solving curated placement coding problems by difficulty.",
        badge: "Coding",
        to: ROUTES.CODING_LIST,
      });
    }

    if (recommendations.length < 4) {
      if (unattemptedAptitude) {
        recommendations.push({
          id: `rec-aptitude-${unattemptedAptitude.id}`,
          title: `Practice: ${unattemptedAptitude.title}`,
          description: "Sharpen quantitative and logical reasoning speed.",
          badge: "Aptitude",
          to: unattemptedAptitude.slug
            ? `/app/practice/aptitude/${unattemptedAptitude.slug}`
            : ROUTES.APTITUDE_HOME,
        });
      } else if (safeCompanies.length === 0) {
        recommendations.push({
          id: "rec-company-app",
          title: "Add Your Target Company Application",
          description:
            "Enter a target company and role to map your preparation topics.",
          badge: "Companies",
          to: ROUTES.COMPANY_APPLICATIONS,
        });
      }
    }
  }

  if (recommendations.length < 3) {
    recommendations.push({
      id: "rec-technical",
      title: "Study Technical Preparation Roadmap",
      description:
        "Work through Programming, OOP, DSA, DBMS, OS, and Networks topics.",
      badge: "Technical",
      to: ROUTES.INTERVIEW_TECHNICAL,
    });
  }

  // 6. Unified Recent Activity Timeline (real timestamps, sorted desc)
  const timeline = [];

  for (const prog of safeProgress) {
    const item = itemById.get(prog.roadmap_item_id);
    const roadmap = roadmapById.get(prog.roadmap_id);
    const ts = prog.completed_at || prog.updated_at || prog.created_at;
    timeline.push({
      id: `prog-${prog.id}`,
      kind: "roadmap",
      title: item?.title || "Preparation Topic",
      context:
        item?.category ||
        roadmap?.title ||
        DOMAIN_LABELS[item?.domain] ||
        "Preparation Roadmap",
      status: prog.status,
      timestamp: ts,
      to: getRoadmapItemRoute(item, roadmap),
    });
  }

  for (const attempt of safeAttempts) {
    const q = questionById.get(attempt.question_id);
    if (q?.domain === APTITUDE_DOMAIN && !isEvaluatedAptitudeAttempt(attempt)) {
      continue;
    }
    const ts =
      (q?.domain === APTITUDE_DOMAIN ? attempt.evaluated_at : null) ||
      attempt.updated_at ||
      attempt.created_at;
    timeline.push({
      id: `attempt-${attempt.id}`,
      kind: q?.domain || "practice",
      title: q?.title || "Practice Question",
      context: DOMAIN_LABELS[q?.domain] || "Practice",
      status: attempt.status,
      score: attempt.score,
      timestamp: ts,
      to:
        q?.domain === CODING_DOMAIN && q?.slug
          ? `/app/practice/coding/${q.slug}`
          : q?.domain === APTITUDE_DOMAIN && q?.slug
            ? `/app/practice/aptitude/${q.slug}`
            : q?.domain === "technical" && q?.slug
              ? `/app/interview/technical/${q.slug}`
              : DOMAIN_ROUTES[q?.domain] || ROUTES.DASHBOARD,
    });
  }

  for (const prog of safeDsaProgress) {
    if (!prog.tracker_status || prog.tracker_status === "not_started") continue;
    const q = questionById.get(prog.question_id);
    if (!q) continue;
    timeline.push({
      id: `dsa-${prog.id || prog.question_id}`,
      kind: "coding",
      title: q.title || "DSA Problem",
      context: "100 DSA Collection",
      status: prog.tracker_status,
      timestamp: prog.solved_at || prog.updated_at || prog.created_at,
      to: q.slug ? `/app/practice/coding/${q.slug}` : ROUTES.CODING_LIST,
    });
  }

  for (const bm of safeBookmarks) {
    const bookmarkedQuestion =
      bm.target_type === "question"
        ? questionById.get(bm.question_id) || null
        : null;
    const bookmarkedItem =
      bm.target_type === "roadmap_item"
        ? itemById.get(bm.roadmap_item_id) || null
        : null;
    const parentRoadmap = bookmarkedItem
      ? roadmapById.get(bookmarkedItem.roadmap_id) || null
      : null;
    const targetTitle =
      bm.target_type === "question"
        ? bookmarkedQuestion?.title
        : bookmarkedItem?.title;
    timeline.push({
      id: `bookmark-${bm.id}`,
      kind: "bookmark",
      title: targetTitle ? `Bookmarked: ${targetTitle}` : "Saved Bookmark",
      context: bm.target_type === "question" ? "Question" : "Roadmap Topic",
      status: "saved",
      timestamp: bm.updated_at || bm.created_at,
      to:
        bm.target_type === "question"
          ? bookmarkedQuestion?.domain === APTITUDE_DOMAIN &&
            bookmarkedQuestion?.slug
            ? `/app/practice/aptitude/${bookmarkedQuestion.slug}`
            : bookmarkedQuestion?.domain === CODING_DOMAIN &&
                bookmarkedQuestion?.slug
              ? `/app/practice/coding/${bookmarkedQuestion.slug}`
              : bookmarkedQuestion?.domain === "technical" &&
                  bookmarkedQuestion?.slug
                ? `/app/interview/technical/${bookmarkedQuestion.slug}`
                : DOMAIN_ROUTES[bookmarkedQuestion?.domain] || ROUTES.DASHBOARD
          : getRoadmapItemRoute(bookmarkedItem, parentRoadmap),
    });
  }

  timeline.sort((a, b) => {
    const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
    const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
    return timeB - timeA;
  });

  // 7. Company Applications & Topic Roadmaps Integration Metrics
  const skillsByAppId = new Map();
  for (const s of safeAppSkills) {
    const list = skillsByAppId.get(s.application_id) || [];
    list.push(s);
    skillsByAppId.set(s.application_id, list);
  }

  const assessmentsByAppId = new Map();
  for (const a of safeAppAssessments) {
    const list = assessmentsByAppId.get(a.application_id) || [];
    list.push(a);
    assessmentsByAppId.set(a.application_id, list);
  }

  const topicsByAppId = new Map();
  for (const t of safeAppTopics) {
    const list = topicsByAppId.get(t.application_id) || [];
    list.push(t);
    topicsByAppId.set(t.application_id, list);
  }

  const roundsByAppId = new Map();
  for (const r of safeAppRounds) {
    const list = roundsByAppId.get(r.application_id) || [];
    list.push(r);
    roundsByAppId.set(r.application_id, list);
  }

  const companySummaries = [...safeCompanies]
    .sort((a, b) => {
      const tA = a.updated_at ? new Date(a.updated_at).getTime() : 0;
      const tB = b.updated_at ? new Date(b.updated_at).getTime() : 0;
      return tB - tA;
    })
    .map((app) => {
      const appSkills = skillsByAppId.get(app.id) || [];
      const appAssessments = assessmentsByAppId.get(app.id) || [];
      const appTopics = topicsByAppId.get(app.id) || [];
      const appRounds = [...(roundsByAppId.get(app.id) || [])].sort(
        (a, b) => (a.round_order ?? 99) - (b.round_order ?? 99)
      );
      const coveredSkillsCount = appAssessments.filter(
        (a) => a.learning_status === "covered"
      ).length;
      const skillGapCount = Math.max(0, appSkills.length - coveredSkillsCount);
      const skillCoverage =
        appSkills.length > 0
          ? calculateCompletionRate(coveredSkillsCount, appSkills.length)
          : 0;
      const completedTopicsCount = appTopics.filter(
        (t) => Boolean(t.is_completed)
      ).length;
      const topicCompletion =
        appTopics.length > 0
          ? calculateCompletionRate(completedTopicsCount, appTopics.length)
          : 0;

      let preparationProgress;
      if (appTopics.length > 0 && appSkills.length > 0) {
        preparationProgress = Math.round((skillCoverage + topicCompletion) / 2);
      } else if (appTopics.length > 0) {
        preparationProgress = topicCompletion;
      } else {
        preparationProgress = skillCoverage;
      }

      const nowMs = Date.now();
      const upcomingDatedRound = appRounds.find(
        (r) => r.scheduled_at && new Date(r.scheduled_at).getTime() >= nowMs
      );
      const nextRoundRow = upcomingDatedRound || appRounds[0] || null;

      return {
        id: app.id,
        companyName: app.company_name,
        jobRole: app.job_role,
        applicationStatus: app.application_status || "interested",
        skillCount: appSkills.length,
        coveredSkillCount: coveredSkillsCount,
        skillGapCount,
        totalTopicsCount: appTopics.length,
        completedTopicsCount,
        roundsCount: appRounds.length,
        upcomingRound: nextRoundRow
          ? {
              name: nextRoundRow.round_name,
              type: nextRoundRow.round_type,
              order: nextRoundRow.round_order,
              scheduledAt: nextRoundRow.scheduled_at || null,
            }
          : null,
        preparationProgress,
        to: `/app/companies/${app.id}`,
      };
    });

  const activeApplicationsCount = companySummaries.filter((app) =>
    ACTIVE_APPLICATION_STATUSES.has(app.applicationStatus)
  ).length;
  const completedRoadmapsCount = companySummaries.filter(
    (app) =>
      app.totalTopicsCount > 0 &&
      app.completedTopicsCount === app.totalTopicsCount
  ).length;
  const averagePreparationCoverage =
    companySummaries.length > 0
      ? Math.round(
          companySummaries.reduce(
            (sum, app) => sum + app.preparationProgress,
            0
          ) / companySummaries.length
        )
      : 0;

  const companyOverview = {
    totalApplications: companySummaries.length,
    activeApplications: activeApplicationsCount,
    completedRoadmaps: completedRoadmapsCount,
    averagePreparationCoverage,
    applications: companySummaries.slice(0, 5),
  };

  function buildDomainTopicProgress(domainName) {
    const items = safeItems.filter((item) => item.domain === domainName);
    let completed = 0;
    let inProgress = 0;
    let nextTopic = null;

    for (const item of items) {
      const prog = progressByItemId.get(item.id);
      const status = prog?.status || "not_started";
      if (status === "completed") {
        completed += 1;
      } else {
        if (status === "in_progress") inProgress += 1;
        if (!nextTopic) {
          const rm = roadmapById.get(item.roadmap_id);
          nextTopic = {
            id: item.id,
            title: item.title,
            category: item.category || DOMAIN_LABELS[domainName] || domainName,
            to: getRoadmapItemRoute(item, rm),
          };
        }
      }
    }

    return {
      totalTopics: items.length,
      completedTopics: completed,
      inProgressTopics: inProgress,
      completionPercentage: calculateCompletionRate(completed, items.length),
      nextTopic,
    };
  }

  const aptitudeRoadmapProgress = buildDomainTopicProgress(APTITUDE_DOMAIN);
  const technicalTopicSummary = buildDomainTopicProgress("technical");
  const technicalRoadmapProgress = {
    ...technicalTopicSummary,
    reviewedQuestions: interviewProgress.reviewedCount,
    availableQuestions: interviewProgress.availableCount,
  };

  const recentTopics = safeProgress
    .map((prog) => {
      const item = itemById.get(prog.roadmap_item_id);
      if (!item) return null;
      const roadmap = roadmapById.get(prog.roadmap_id);
      return {
        id: prog.id,
        roadmapItemId: item.id,
        title: item.title,
        category: item.category || DOMAIN_LABELS[item.domain] || "Topic",
        domain: item.domain,
        status: prog.status,
        timestamp: prog.completed_at || prog.updated_at || prog.created_at,
        to: getRoadmapItemRoute(item, roadmap),
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      const tA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const tB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      return tB - tA;
    })
    .slice(0, 6);

  const hasAnyLearningActivity =
    safeCompanies.length > 0 ||
    safeProgress.length > 0 ||
    safeAttempts.length > 0 ||
    safeDsaProgress.some(
      (row) => row.tracker_status && row.tracker_status !== "not_started"
    ) ||
    safeBookmarks.length > 0;

  return {
    student: {
      id: profile?.id || user?.id || null,
      fullName:
        profile?.full_name ||
        user?.user_metadata?.full_name ||
        user?.email ||
        "Student",
      email: user?.email || "",
      collegeName: profile?.college_name || null,
      graduationYear: profile?.graduation_year || null,
      branch: profile?.branch || null,
      avatarUrl: profile?.avatar_url || null,
      role: profile?.role || "student",
      targetRole: preferences?.target_role || null,
      dailyStudyMinutes: preferences?.daily_study_minutes ?? null,
      onboardingCompleted: Boolean(preferences?.onboarding_completed),
    },
    learningProgress: {
      overallPercentage: overallCompletionPercentage,
      completedCount: completedActivitiesCount,
      inProgressCount: inProgressActivitiesCount,
      pendingCount: pendingActivitiesCount,
      totalCount: totalLearningActivities,
      roadmaps: roadmapBreakdown,
    },
    companyOverview,
    aptitudeRoadmapProgress,
    technicalRoadmapProgress,
    recentTopics,
    codingStats,
    aptitudeStats,
    interviewProgress,
    activities: {
      completed: completedActivities.slice(0, 8),
      inProgress: inProgressActivities.slice(0, 8),
      pending: pendingActivities.slice(0, 8),
      counts: {
        completed: completedActivities.length,
        inProgress: inProgressActivities.length,
        pending: pendingActivities.length,
      },
    },
    recommendations: recommendations.slice(0, 4),
    recentActivity: timeline.slice(0, 10),
    hasAnyLearningActivity,
  };
}

/**
 * Fetches all authenticated student dashboard data from Supabase using RLS + explicit user filters.
 * Never reads another student's records or uses service-role credentials.
 * @param {string} [expectedUserId]
 */
export async function fetchStudentDashboard(expectedUserId) {
  const supabase = getSupabase();

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    throw toAppError(sessionError, "Unable to verify authentication session.");
  }

  const user = session?.user;
  if (!user?.id || (expectedUserId && user.id !== expectedUserId)) {
    throw new AppError("Authentication required to load your dashboard.", {
      code: "UNAUTHENTICATED",
      status: 401,
    });
  }

  const userId = user.id;

  const [
    profileRes,
    prefsRes,
    roadmapsRes,
    roadmapItemsRes,
    progressRes,
    questionsRes,
    attemptsRes,
    bookmarksRes,
    companiesRes,
    dsaProgressRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, full_name, college_name, graduation_year, role, branch, avatar_url, is_active, created_at, updated_at"
      )
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("student_preferences")
      .select(
        "user_id, target_role, target_graduation_month, preferred_domains, daily_study_minutes, onboarding_completed, updated_at"
      )
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("roadmaps")
      .select(
        "id, slug, title, description, domain, target_role, difficulty, duration_weeks, item_count, is_published"
      )
      .eq("is_published", true)
      .order("created_at", { ascending: true }),
    supabase
      .from("roadmap_items")
      .select(
        "id, roadmap_id, slug, title, category, domain, difficulty, estimated_minutes, sort_order"
      )
      .order("sort_order", { ascending: true }),
    supabase
      .from("student_roadmap_progress")
      .select(
        "id, user_id, roadmap_id, roadmap_item_id, status, completed_at, created_at, updated_at"
      )
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("questions")
      .select("id, slug, title, domain, difficulty, company_tag, is_published")
      .eq("is_published", true),
    supabase
      .from("practice_attempts")
      .select(
        "id, user_id, question_id, status, score, is_correct, evaluated_at, time_spent_seconds, created_at, updated_at"
      )
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("bookmarks")
      .select(
        "id, user_id, target_type, question_id, roadmap_item_id, created_at, updated_at"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("company_applications")
      .select("id, company_name, job_role, application_status, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("dsa_problem_progress")
      .select("id, question_id, tracker_status, attempt_date, solved_at, created_at, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
  ]);

  const queryErrors = [
    profileRes?.error,
    prefsRes?.error,
    roadmapsRes?.error,
    roadmapItemsRes?.error,
    progressRes?.error,
    questionsRes?.error,
    attemptsRes?.error,
    bookmarksRes?.error,
    companiesRes?.error,
    dsaProgressRes?.error,
  ].filter(Boolean);

  if (queryErrors.length > 0) {
    throw toAppError(
      queryErrors[0],
      "Unable to load dashboard records from Supabase."
    );
  }

  const companyApplications = companiesRes?.data ?? [];
  let applicationSkills = [];
  let applicationAssessments = [];
  let applicationRoadmapTopics = [];
  let applicationRounds = [];

  if (companyApplications.length > 0) {
    const appIds = companyApplications.map((app) => app.id);
    const [appSkillsRes, appAssessRes, appTopicsRes, appRoundsRes] =
      await Promise.all([
        supabase
          .from("application_skills")
          .select("id, application_id")
          .in("application_id", appIds),
        supabase
          .from("application_skill_assessments")
          .select("id, application_id, skill_id, learning_status")
          .in("application_id", appIds),
        supabase
          .from("application_roadmap_topics")
          .select("id, application_id, is_completed")
          .in("application_id", appIds),
        supabase
          .from("application_rounds")
          .select("id, application_id, round_name, round_type, round_order, scheduled_at")
          .in("application_id", appIds),
      ]);

    if (!appSkillsRes?.error) applicationSkills = appSkillsRes?.data ?? [];
    if (!appAssessRes?.error) applicationAssessments = appAssessRes?.data ?? [];
    if (!appTopicsRes?.error) applicationRoadmapTopics = appTopicsRes?.data ?? [];
    if (!appRoundsRes?.error) applicationRounds = appRoundsRes?.data ?? [];
  }

  return buildDashboardSummary({
    user,
    profile: profileRes.data ?? null,
    preferences: prefsRes.data ?? null,
    roadmaps: roadmapsRes.data ?? [],
    roadmapItems: roadmapItemsRes.data ?? [],
    progressRows: progressRes.data ?? [],
    questions: questionsRes.data ?? [],
    attempts: attemptsRes.data ?? [],
    bookmarks: bookmarksRes.data ?? [],
    companyApplications,
    applicationSkills,
    applicationAssessments,
    applicationRoadmapTopics,
    applicationRounds,
    dsaProgress: dsaProgressRes?.data ?? [],
  });
}
