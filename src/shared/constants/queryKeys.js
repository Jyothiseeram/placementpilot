/**
 * Centralized TanStack Query key factories.
 */
export const queryKeys = {
  auth: {
    session: ["auth", "session"],
    profile: (userId) => ["auth", "profile", userId],
    preferences: (userId) => ["auth", "preferences", userId],
    skills: (userId) => ["auth", "skills", userId],
  },
  dashboard: {
    summary: (userId) => ["dashboard", "summary", userId],
  },
  roadmaps: {
    all: ["roadmaps"],
    publicList: () => ["roadmaps", "public"],
    detail: (slug) => ["roadmaps", "detail", slug],
    studentList: (userId) => ["roadmaps", "student", userId],
    studentDetail: (userId, slug) => ["roadmaps", "student-detail", userId, slug],
  },
  practice: {
    all: ["practice"],
    codingList: (filters) => ["practice", "coding", filters],
    codingDetail: (slug) => ["practice", "coding", "detail", slug],
    codingDashboard: (userId) => ["practice", "coding", "dashboard", userId],
    codingProblem: (userId, slug) => ["practice", "coding", "problem", userId, slug],
    aptitudeList: (filters) => ["practice", "aptitude", filters],
    aptitudeDashboard: (userId) => ["practice", "aptitude", "dashboard", userId],
    aptitudeQuestion: (userId, slug) => ["practice", "aptitude", "question", userId, slug],
    aptitudeFeedback: (userId, questionId) => [
      "practice",
      "aptitude",
      "feedback",
      userId,
      questionId,
    ],
  },
  interview: {
    all: ["interview"],
    dashboard: (userId) => ["interview", "dashboard", userId],
    technicalList: (userId) => ["interview", "technical", userId],
    hrList: (userId) => ["interview", "hr", userId],
    question: (userId, domainGroup, slug) => [
      "interview",
      "question",
      domainGroup,
      userId,
      slug,
    ],
    reference: (userId, questionId) => [
      "interview",
      "reference",
      userId,
      questionId,
    ],
  },
  companies: {
    all: ["companies"],
    list: (userId) => ["companies", "list", userId],
    detail: (userId, applicationId) => ["companies", "detail", userId, applicationId],
    evidence: (userId) => ["companies", "evidence", userId],
  },
  resumes: {
    list: (userId) => ["resumes", "list", userId],
    detail: (resumeId) => ["resumes", "detail", resumeId],
  },
  analytics: {
    overview: (userId) => ["analytics", "overview", userId],
  },
};
