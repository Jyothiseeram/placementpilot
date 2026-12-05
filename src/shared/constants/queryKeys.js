/**
 * Centralized TanStack Query key factories.
 */
export const queryKeys = {
  auth: {
    session: ["auth", "session"],
    profile: (userId) => ["auth", "profile", userId],
  },
  dashboard: {
    summary: (userId) => ["dashboard", "summary", userId],
  },
  roadmaps: {
    all: ["roadmaps"],
    publicList: () => ["roadmaps", "public"],
    detail: (slug) => ["roadmaps", "detail", slug],
  },
  practice: {
    codingList: (filters) => ["practice", "coding", filters],
    codingDetail: (slug) => ["practice", "coding", "detail", slug],
    aptitudeList: (filters) => ["practice", "aptitude", filters],
  },
  companies: {
    list: () => ["companies", "list"],
    detail: (slug) => ["companies", "detail", slug],
  },
  resumes: {
    list: (userId) => ["resumes", "list", userId],
    detail: (resumeId) => ["resumes", "detail", resumeId],
  },
  analytics: {
    overview: (userId) => ["analytics", "overview", userId],
  },
};
