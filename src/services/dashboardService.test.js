import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetSupabaseClient,
  setSupabaseClient,
} from "../shared/supabaseRegistry.js";
import {
  buildDashboardSummary,
  fetchStudentDashboard,
} from "./dashboardService.js";

function makeQueryChain(result) {
  const chain = {
    select: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    order: vi.fn(() => Promise.resolve(result)),
    maybeSingle: vi.fn(() => Promise.resolve(result)),
    then: (onFulfilled, onRejected) =>
      Promise.resolve(result).then(onFulfilled, onRejected),
  };
  return chain;
}

describe("dashboardService", () => {
  afterEach(() => {
    resetSupabaseClient();
    vi.restoreAllMocks();
  });

  it("computes honest zero-state summary when student has no activity", () => {
    const summary = buildDashboardSummary({
      user: { id: "u-1", email: "new.student@example.edu" },
      profile: {
        id: "u-1",
        full_name: "New Learner",
        college_name: null,
        graduation_year: null,
        branch: null,
        avatar_url: null,
        role: "student",
      },
      preferences: null,
      roadmaps: [],
      roadmapItems: [],
      progressRows: [],
      questions: [],
      attempts: [],
      bookmarks: [],
    });

    expect(summary.student.fullName).toBe("New Learner");
    expect(summary.learningProgress.overallPercentage).toBe(0);
    expect(summary.codingStats.totalSolved).toBe(0);
    expect(summary.codingStats.totalSubmissions).toBe(0);
    expect(summary.interviewProgress.completedSessions).toBe(0);
    expect(summary.interviewProgress.averageAssessmentScore).toBeNull();
    expect(summary.hasAnyLearningActivity).toBe(false);
    expect(summary.recentActivity).toEqual([]);
    expect(summary.recommendations.length).toBeGreaterThan(0);
  });

  it("tracks aptitudeStats separately from codingStats and interviewProgress with deep-links", () => {
    const summary = buildDashboardSummary({
      user: { id: "u-apt", email: "apt@example.edu" },
      profile: { id: "u-apt", full_name: "Aptitude Learner", role: "student" },
      questions: [
        {
          id: "q-apt-1",
          slug: "ratio-1",
          title: "Ratio Question",
          domain: "aptitude",
          difficulty: "easy",
          is_published: true,
        },
        {
          id: "q-apt-2",
          slug: "logic-2",
          title: "Logic Question",
          domain: "aptitude",
          difficulty: "medium",
          is_published: true,
        },
      ],
      attempts: [
        {
          id: "a-apt-1",
          question_id: "q-apt-1",
          status: "solved",
          score: 100,
          is_correct: true,
          evaluated_at: "2026-12-17T10:00:00Z",
          updated_at: "2026-12-17T10:00:00Z",
        },
        {
          id: "a-apt-1-repeat",
          question_id: "q-apt-1",
          status: "solved",
          score: 100,
          is_correct: true,
          evaluated_at: "2026-12-17T09:50:00Z",
          updated_at: "2026-12-17T09:50:00Z",
        },
        {
          id: "a-apt-draft",
          question_id: "q-apt-2",
          status: "attempted",
          score: null,
          is_correct: null,
          evaluated_at: null,
          updated_at: "2026-12-17T09:40:00Z",
        },
      ],
    });

    expect(summary.aptitudeStats).toEqual({
      availableQuestions: 2,
      attemptedQuestions: 1,
      solvedQuestions: 1,
      easySolved: 1,
      mediumSolved: 0,
      hardSolved: 0,
      totalAttempts: 2,
      correctAnswers: 2,
      accuracyPercentage: 100,
      recentAttempt: {
        id: "a-apt-1",
        questionTitle: "Ratio Question",
        slug: "ratio-1",
        status: "solved",
        isCorrect: true,
        score: 100,
        timestamp: "2026-12-17T10:00:00Z",
      },
    });
    expect(summary.codingStats.totalSolved).toBe(0);
    expect(summary.interviewProgress.assessmentCount).toBe(0);
    expect(summary.recentActivity[0].to).toBe("/app/practice/aptitude/ratio-1");
    expect(
      summary.recommendations.some(
        (r) => r.to === "/app/practice/aptitude/logic-2"
      )
    ).toBe(true);
  });

  it("handles null profile gracefully without crashing or leaking interview scores from coding attempts", () => {
    const summary = buildDashboardSummary({
      user: { id: "u-empty", email: "empty.profile@example.edu" },
      profile: null,
      preferences: null,
      roadmaps: [],
      roadmapItems: [],
      progressRows: [],
      questions: [
        {
          id: "q-code-only",
          title: "Binary Search",
          domain: "coding",
          difficulty: "easy",
          is_published: true,
        },
      ],
      attempts: [
        {
          id: "a-code-only",
          question_id: "q-code-only",
          status: "solved",
          score: 95,
          updated_at: "2026-12-17T08:00:00Z",
        },
      ],
      bookmarks: [],
    });

    expect(summary.student.fullName).toBe("empty.profile@example.edu");
    expect(summary.student.collegeName).toBeNull();
    expect(summary.codingStats.totalSolved).toBe(1);
    expect(summary.interviewProgress.assessmentCount).toBe(0);
    expect(summary.interviewProgress.averageAssessmentScore).toBeNull();
  });

  it("aggregates roadmap progress, coding difficulty stats, interview scores, and recent activity", () => {
    const summary = buildDashboardSummary({
      user: { id: "u-2", email: "active@example.edu" },
      profile: {
        id: "u-2",
        full_name: "Aarav Verma",
        college_name: "NIT Test",
        graduation_year: 2027,
        branch: "CSE",
        role: "student",
      },
      preferences: {
        target_role: "SDE",
        daily_study_minutes: 90,
        onboarding_completed: false,
      },
      roadmaps: [
        {
          id: "rm-1",
          slug: "dsa-sde",
          title: "DSA & SDE",
          domain: "coding",
          difficulty: "medium",
          item_count: 2,
          is_published: true,
        },
        {
          id: "rm-2",
          slug: "core-cs",
          title: "Core CS",
          domain: "technical",
          difficulty: "easy",
          item_count: 1,
          is_published: true,
        },
      ],
      roadmapItems: [
        {
          id: "ri-1",
          roadmap_id: "rm-1",
          title: "Arrays & Hashing",
          domain: "coding",
          difficulty: "easy",
          sort_order: 1,
        },
        {
          id: "ri-2",
          roadmap_id: "rm-1",
          title: "Dynamic Programming",
          domain: "coding",
          difficulty: "hard",
          sort_order: 2,
        },
        {
          id: "ri-3",
          roadmap_id: "rm-2",
          title: "DBMS Transactions",
          domain: "technical",
          difficulty: "medium",
          sort_order: 1,
        },
      ],
      progressRows: [
        {
          id: "p-1",
          roadmap_id: "rm-1",
          roadmap_item_id: "ri-1",
          status: "completed",
          completed_at: "2026-12-16T10:00:00Z",
          updated_at: "2026-12-16T10:00:00Z",
        },
        {
          id: "p-2",
          roadmap_id: "rm-2",
          roadmap_item_id: "ri-3",
          status: "in_progress",
          updated_at: "2026-12-17T08:00:00Z",
        },
      ],
      questions: [
        {
          id: "q-1",
          slug: "two-sum",
          title: "Two Sum",
          domain: "coding",
          difficulty: "easy",
          is_published: true,
        },
        {
          id: "q-2",
          slug: "lru-cache",
          title: "LRU Cache",
          domain: "coding",
          difficulty: "medium",
          is_published: true,
        },
        {
          id: "q-3",
          slug: "acid-props",
          title: "Explain ACID",
          domain: "technical",
          difficulty: "easy",
          is_published: true,
        },
      ],
      attempts: [
        {
          id: "a-1",
          question_id: "q-1",
          status: "solved",
          score: 100,
          updated_at: "2026-12-17T09:00:00Z",
        },
        {
          id: "a-2",
          question_id: "q-2",
          status: "attempted",
          score: 40,
          updated_at: "2026-12-17T07:00:00Z",
        },
        {
          id: "a-3",
          question_id: "q-3",
          status: "reviewed",
          score: 80,
          updated_at: "2026-12-17T10:00:00Z",
        },
      ],
      bookmarks: [
        {
          id: "b-1",
          target_type: "question",
          question_id: "q-2",
          created_at: "2026-12-17T06:00:00Z",
        },
      ],
      companyApplications: [
        {
          id: "app-1",
          company_name: "Infosys",
          job_role: "Software Engineer",
          application_status: "interviewing",
          updated_at: "2026-12-17T10:00:00Z",
        },
        {
          id: "app-2",
          company_name: "TCS",
          job_role: "Ninja",
          application_status: "offer",
          updated_at: "2026-12-16T08:00:00Z",
        },
      ],
      applicationSkills: [
        { id: "sk-1", application_id: "app-1" },
        { id: "sk-2", application_id: "app-1" },
      ],
      applicationAssessments: [
        {
          id: "as-1",
          application_id: "app-1",
          skill_id: "sk-1",
          learning_status: "covered",
        },
      ],
      applicationRoadmapTopics: [
        { id: "art-1", application_id: "app-1", is_completed: true },
        { id: "art-2", application_id: "app-1", is_completed: false },
      ],
    });

    expect(summary.learningProgress.completedCount).toBe(1);
    expect(summary.learningProgress.inProgressCount).toBe(1);
    expect(summary.learningProgress.pendingCount).toBe(1);
    expect(summary.learningProgress.overallPercentage).toBe(33);

    expect(summary.companyOverview.totalApplications).toBe(2);
    expect(summary.companyOverview.activeApplications).toBe(1);
    expect(summary.companyOverview.applications[0].companyName).toBe("Infosys");
    expect(summary.technicalRoadmapProgress.totalTopics).toBe(1);
    expect(summary.recentTopics).toHaveLength(2);

    expect(summary.codingStats.totalSolved).toBe(1);
    expect(summary.codingStats.easySolved).toBe(1);
    expect(summary.codingStats.mediumSolved).toBe(0);
    expect(summary.codingStats.totalSubmissions).toBe(2);

    expect(summary.interviewProgress.completedSessions).toBe(1);
    expect(summary.interviewProgress.pendingActivities).toBe(1);
    expect(summary.interviewProgress.assessmentCount).toBe(1);
    expect(summary.interviewProgress.averageAssessmentScore).toBe(80);

    expect(summary.recentActivity[0].title).toBe("Explain ACID");
    expect(summary.hasAnyLearningActivity).toBe(true);
  });

  describe("fetchStudentDashboard", () => {
    let mockClient;
    let tableResults;

    beforeEach(() => {
      tableResults = {
        profiles: { data: { id: "u-1", full_name: "Student A" }, error: null },
        student_preferences: { data: null, error: null },
        roadmaps: { data: [], error: null },
        roadmap_items: { data: [], error: null },
        student_roadmap_progress: { data: [], error: null },
        questions: { data: [], error: null },
        practice_attempts: { data: [], error: null },
        bookmarks: { data: [], error: null },
        company_applications: { data: [], error: null },
        application_skills: { data: [], error: null },
        application_skill_assessments: { data: [], error: null },
        application_roadmap_topics: { data: [], error: null },
      };

      mockClient = {
        auth: {
          getSession: vi.fn().mockResolvedValue({
            data: { session: { user: { id: "u-1", email: "a@example.edu" } } },
            error: null,
          }),
        },
        from: vi.fn((table) => makeQueryChain(tableResults[table])),
      };
      setSupabaseClient(mockClient);
    });

    it("rejects unauthenticated requests", async () => {
      mockClient.auth.getSession.mockResolvedValueOnce({
        data: { session: null },
        error: null,
      });

      await expect(fetchStudentDashboard("u-1")).rejects.toMatchObject({
        code: "UNAUTHENTICATED",
      });
    });

    it("rejects user mismatch to prevent cross-student data retrieval", async () => {
      await expect(fetchStudentDashboard("u-other")).rejects.toMatchObject({
        code: "UNAUTHENTICATED",
      });
    });

    it("loads authenticated student records across tables and surfaces DB errors", async () => {
      const result = await fetchStudentDashboard("u-1");
      expect(result.student.fullName).toBe("Student A");
      expect(mockClient.from).toHaveBeenCalledWith("profiles");
      expect(mockClient.from).toHaveBeenCalledWith("student_roadmap_progress");
      expect(mockClient.from).toHaveBeenCalledWith("practice_attempts");
      expect(mockClient.from).toHaveBeenCalledWith("company_applications");

      tableResults.practice_attempts = {
        data: null,
        error: { message: "permission denied", code: "42501" },
      };
      await expect(fetchStudentDashboard("u-1")).rejects.toMatchObject({
        message: "permission denied",
      });
    });

    it("surfaces upcoming selection rounds, completed roadmaps, and 100 DSA progress on the dashboard", () => {
      const summary = buildDashboardSummary({
        user: { id: "u-1", email: "a@example.edu" },
        profile: { id: "u-1", full_name: "Student A", role: "student" },
        questions: [
          {
            id: "dsa-1",
            slug: "dsa-001-two-sum",
            title: "Two Sum",
            domain: "coding",
            difficulty: "easy",
            is_published: true,
          },
        ],
        dsaProgress: [
          {
            id: "dp-1",
            question_id: "dsa-1",
            tracker_status: "solved",
            solved_at: "2026-12-24T12:00:00Z",
            updated_at: "2026-12-24T12:00:00Z",
          },
        ],
        companyApplications: [
          {
            id: "app-1",
            company_name: "Infosys",
            job_role: "Software Engineer",
            application_status: "interviewing",
            updated_at: "2026-12-24T12:00:00Z",
          },
        ],
        applicationSkills: [{ id: "as-1", application_id: "app-1" }],
        applicationAssessments: [
          {
            id: "aa-1",
            application_id: "app-1",
            skill_id: "as-1",
            learning_status: "covered",
          },
        ],
        applicationRoadmapTopics: [
          { id: "art-1", application_id: "app-1", is_completed: true },
        ],
        applicationRounds: [
          {
            id: "ar-1",
            application_id: "app-1",
            round_name: "Technical Interview - Round 1",
            round_type: "technical_interview_1",
            round_order: 1,
            scheduled_at: "2026-12-30T10:00:00Z",
          },
        ],
      });

      expect(summary.hasAnyLearningActivity).toBe(true);
      expect(summary.codingStats.totalSolved).toBe(1);
      expect(summary.recentActivity[0]).toMatchObject({
        title: "Two Sum",
        context: "100 DSA Collection",
        status: "solved",
        to: "/app/practice/coding/dsa-001-two-sum",
      });
      expect(summary.companyOverview.completedRoadmaps).toBe(1);
      expect(summary.companyOverview.applications[0].upcomingRound).toMatchObject({
        name: "Technical Interview - Round 1",
      });
    });

    it("counts all active application_status schema values and excludes terminal outcomes", () => {
      const summary = buildDashboardSummary({
        user: { id: "u-1", email: "a@example.edu" },
        profile: { id: "u-1", full_name: "Student A", role: "student" },
        companyApplications: [
          { id: "a-1", company_name: "C1", job_role: "SDE", application_status: "interested" },
          { id: "a-2", company_name: "C2", job_role: "SDE", application_status: "applied" },
          { id: "a-3", company_name: "C3", job_role: "SDE", application_status: "assessment_scheduled" },
          { id: "a-4", company_name: "C4", job_role: "SDE", application_status: "interview_scheduled" },
          { id: "a-5", company_name: "C5", job_role: "SDE", application_status: "in_progress" },
          { id: "a-6", company_name: "C6", job_role: "SDE", application_status: "selected" },
          { id: "a-7", company_name: "C7", job_role: "SDE", application_status: "rejected" },
          { id: "a-8", company_name: "C8", job_role: "SDE", application_status: "withdrawn" },
        ],
      });

      expect(summary.companyOverview.totalApplications).toBe(8);
      expect(summary.companyOverview.activeApplications).toBe(5);
    });
  });
});
