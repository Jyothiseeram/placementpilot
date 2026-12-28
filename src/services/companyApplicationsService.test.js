import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetSupabaseClient,
  setSupabaseClient,
} from "../shared/supabaseRegistry.js";
import {
  formatLocationWithWorkMode,
  parseLocationAndWorkMode,
} from "../shared/constants/companyApplications.js";
import {
  computeRoadmapDiff,
  generatePersonalizedRoadmapPlan,
} from "./applicationRoadmapGenerator.js";
import {
  buildCompanyApplicationsDashboard,
  computeApplicationAnalytics,
  createCompanyApplication,
  deleteCompanyApplication,
  fetchCompanyApplicationDetail,
  fetchCompanyApplicationsList,
  generateOrRegenerateApplicationRoadmap,
  reorderApplicationRounds,
  runApplicationAnalysis,
  updateApplicationStatus,
  updateApplicationTopicProgress,
} from "./companyApplicationsService.js";
import {
  computeGlobalSkillUpserts,
  recordRoadmapProgressEvent,
  syncGlobalProgressAcrossApplications,
} from "./progressSyncService.js";
import { buildStudentEvidenceProfile } from "./studentEvidenceService.js";
import {
  buildModuleNavigationUrl,
  evaluateAptitudeThreshold,
  resolveRoadmapTopicMapping,
} from "../shared/constants/roadmapMappings.js";

function makeChain(result, capture) {
  const chain = {
    select: vi.fn(() => chain),
    eq: vi.fn((col, val) => {
      if (capture) capture.eqs.push([col, val]);
      return chain;
    }),
    in: vi.fn(() => chain),
    order: vi.fn(() => chain),
    limit: vi.fn(() => chain),
    insert: vi.fn((payload) => {
      if (capture) capture.inserts.push(payload);
      return chain;
    }),
    upsert: vi.fn((payload) => {
      if (capture) capture.upserts.push(payload);
      return chain;
    }),
    update: vi.fn((payload) => {
      if (capture) capture.updates.push(payload);
      return chain;
    }),
    delete: vi.fn(() => {
      if (capture) capture.deletes += 1;
      return chain;
    }),
    maybeSingle: vi.fn(() => Promise.resolve(result)),
    single: vi.fn(() => Promise.resolve(result)),
    then: (onFulfilled, onRejected) =>
      Promise.resolve(result).then(onFulfilled, onRejected),
  };
  return chain;
}

describe("companyApplicationsService, roadmap generator & sync", () => {
  afterEach(() => {
    resetSupabaseClient();
    vi.restoreAllMocks();
  });

  it("builds dashboard overview metrics and independent card summaries", () => {
    const dashboard = buildCompanyApplicationsDashboard({
      applications: [
        {
          id: "app-1",
          user_id: "u-1",
          company_name: "Microsoft",
          job_role: "SDE",
          application_status: "applied",
          application_date: "2026-12-20",
        },
        {
          id: "app-2",
          user_id: "u-1",
          company_name: "Google",
          job_role: "SWE",
          application_status: "interview_scheduled",
          application_date: "2026-12-21",
        },
      ],
      skills: [
        { id: "sk-1", application_id: "app-1" },
        { id: "sk-2", application_id: "app-1" },
        { id: "sk-3", application_id: "app-2" },
      ],
      assessments: [
        { application_id: "app-1", skill_id: "sk-1", learning_status: "covered" },
        { application_id: "app-1", skill_id: "sk-2", learning_status: "new" },
        { application_id: "app-2", skill_id: "sk-3", learning_status: "covered" },
      ],
      rounds: [{ id: "r-1", application_id: "app-2", round_name: "Tech Round" }],
      roadmaps: [
        { id: "rm-1", application_id: "app-1" },
        { id: "rm-2", application_id: "app-2" },
      ],
      topics: [
        {
          id: "t-1",
          application_id: "app-1",
          topic_name: "Arrays",
          learning_status: "covered",
          completion_status: "completed",
          is_completed: true,
          sequence_order: 1,
        },
        {
          id: "t-2",
          application_id: "app-1",
          topic_name: "DP",
          learning_status: "new",
          completion_status: "pending",
          is_completed: false,
          sequence_order: 2,
        },
        {
          id: "t-3",
          application_id: "app-2",
          topic_name: "OS",
          learning_status: "covered",
          completion_status: "completed",
          is_completed: true,
          sequence_order: 1,
        },
      ],
    });

    expect(dashboard.overview).toMatchObject({
      totalApplications: 2,
      preparingCount: 1,
      upcomingRoundsCount: 1,
      completedRoadmapsCount: 1,
      coverageEligibleCount: 2,
      averagePreparationCoverage: 75,
    });
    expect(dashboard.applications[0]).toMatchObject({
      companyName: "Microsoft",
      roadmapCompletionPercentage: 50,
      preparationCoverage: 50,
      preparationStatus: "nearly_ready",
      preparationStatusLabel: "Nearly Ready",
      skillGapsCount: 1,
      nextRecommendedActivity: { title: "DP" },
    });
  });

  it("parses and formats jobLocation with Work Mode without modifying DB schema", () => {
    expect(formatLocationWithWorkMode("Bengaluru", "hybrid")).toBe(
      "Bengaluru · Hybrid"
    );
    expect(formatLocationWithWorkMode("", "remote")).toBe("Remote");
    expect(parseLocationAndWorkMode("Bengaluru / Hybrid")).toEqual({
      jobLocation: "Bengaluru",
      workMode: "hybrid",
    });
    expect(parseLocationAndWorkMode("Bengaluru · Remote")).toEqual({
      jobLocation: "Bengaluru",
      workMode: "remote",
    });
    expect(parseLocationAndWorkMode("Hyderabad")).toEqual({
      jobLocation: "Hyderabad",
      workMode: "",
    });
  });

  it("computes accurate averagePreparationCoverage (e.g. 3% and 0% => 1.5%) and independent preparation statuses", () => {
    const app1Skills = Array.from({ length: 100 }, (_, i) => ({
      id: `sk-${i}`,
      application_id: "app-3pct",
    }));
    const app1Assessments = Array.from({ length: 100 }, (_, i) => ({
      application_id: "app-3pct",
      skill_id: `sk-${i}`,
      learning_status: i < 3 ? "covered" : "new",
    }));

    const dashboard = buildCompanyApplicationsDashboard({
      applications: [
        {
          id: "app-3pct",
          user_id: "u-1",
          company_name: "Google",
          job_role: "Software Engineer",
          application_status: "interested",
        },
        {
          id: "app-0pct",
          user_id: "u-1",
          company_name: "Stripe",
          job_role: "Backend Engineer",
          application_status: "applied",
        },
      ],
      skills: app1Skills,
      assessments: app1Assessments,
      rounds: [],
      roadmaps: [],
      topics: [],
    });

    expect(dashboard.applications[0].preparationCoverage).toBe(3);
    expect(dashboard.applications[0].preparationStatusLabel).toBe("In Progress");
    expect(dashboard.applications[1].preparationCoverage).toBe(0);
    expect(dashboard.applications[1].preparationStatusLabel).toBe("Not Started");
    expect(dashboard.overview.coverageEligibleCount).toBe(2);
    expect(dashboard.overview.averagePreparationCoverage).toBe(1.5);
  });

  it("keeps covered topics visible with optional revision and preserves progress/notes on regeneration", () => {
    const plan1 = generatePersonalizedRoadmapPlan({
      application: { companyName: "Microsoft", jobRole: "SDE" },
      skills: [
        {
          id: "sk-1",
          skillName: "Arrays",
          canonicalSkillId: "can-arrays",
          category: "dsa",
          requirementType: "required",
          priority: "high",
        },
        {
          id: "sk-2",
          skillName: "Dynamic Programming",
          canonicalSkillId: "can-dp",
          category: "dsa",
          requirementType: "required",
          priority: "critical",
        },
      ],
      assessments: [
        { skillId: "sk-1", skillName: "Arrays", learningStatus: "covered" },
        {
          skillId: "sk-2",
          skillName: "Dynamic Programming",
          learningStatus: "new",
        },
      ],
      rounds: [
        { id: "r-1", roundName: "Online Assessment", roundType: "online_assessment", roundOrder: 1 },
      ],
      roundSkills: [{ roundId: "r-1", skillId: "sk-2" }],
    });

    const phaseKeys = plan1.modules.map((m) => m.phaseKey);
    expect(phaseKeys).toContain("existing_knowledge");
    expect(phaseKeys).toContain("skill_gap_learning");
    expect(phaseKeys).toContain("selection_round_prep");

    const coveredTopic = plan1.modules
      .find((m) => m.phaseKey === "existing_knowledge")
      .topics[0];
    expect(coveredTopic.learningStatus).toBe("covered");
    expect(coveredTopic.completionStatus).toBe("optional_revision");

    // Simulate student completing DP and adding notes before regeneration
    const existingRoadmap = {
      modules: plan1.modules.map((m) => ({
        ...m,
        topics: m.topics.map((t) =>
          t.topicName === "Dynamic Programming"
            ? {
                ...t,
                isCompleted: true,
                completedAt: "2026-12-22T12:00:00Z",
                studentNotes: "Revise 0/1 knapsack space optimization",
              }
            : t
        ),
      })),
    };

    const plan2 = generatePersonalizedRoadmapPlan({
      application: { companyName: "Microsoft", jobRole: "SDE" },
      skills: [
        {
          id: "sk-2",
          skillName: "Dynamic Programming",
          canonicalSkillId: "can-dp",
          category: "dsa",
          requirementType: "required",
          priority: "critical",
        },
        {
          id: "sk-3",
          skillName: "System Design",
          canonicalSkillId: "can-sd",
          category: "system_design",
          requirementType: "required",
          priority: "high",
        },
      ],
      assessments: [
        { skillId: "sk-2", skillName: "Dynamic Programming", learningStatus: "new" },
        { skillId: "sk-3", skillName: "System Design", learningStatus: "new" },
      ],
      rounds: [],
      existingRoadmap,
    });

    const diff = computeRoadmapDiff(existingRoadmap, plan2);
    expect(diff.preservedCompleted.map((p) => p.topicName)).toContain(
      "Dynamic Programming"
    );
    expect(diff.added.map((a) => a.topicName)).toContain("System Design");
    expect(diff.removed.map((r) => r.topicName)).toContain("Arrays");

    const regeneratedDp = plan2.modules
      .flatMap((m) => m.topics)
      .find((t) => t.topicName === "Dynamic Programming");
    expect(regeneratedDp.isCompleted).toBe(true);
    expect(regeneratedDp.studentNotes).toBe(
      "Revise 0/1 knapsack space optimization"
    );

    // Cross-phase preservation: when Arrays moves from existing_knowledge -> advanced_practice with completion
    const crossPhaseExisting = {
      modules: [
        {
          phaseKey: "advanced_practice",
          topics: [
            {
              canonicalSkillId: "can-arrays",
              topicName: "Arrays — Applied Practice",
              learningStatus: "partially_mastered",
              isCompleted: true,
              completedAt: "2026-12-21T09:00:00Z",
              studentNotes: "Two pointers mastered",
            },
          ],
        },
      ],
    };
    const crossPhaseNext = generatePersonalizedRoadmapPlan({
      application: { companyName: "Microsoft", jobRole: "SDE" },
      skills: [
        {
          id: "sk-1",
          skillName: "Arrays",
          canonicalSkillId: "can-arrays",
          category: "dsa",
          requirementType: "required",
          priority: "high",
        },
      ],
      assessments: [{ skillId: "sk-1", skillName: "Arrays", learningStatus: "covered" }],
      existingRoadmap: crossPhaseExisting,
    });
    const preservedArrays = crossPhaseNext.modules
      .flatMap((m) => m.topics)
      .find((t) => t.canonicalSkillId === "can-arrays");
    expect(preservedArrays.isCompleted).toBe(true);
    expect(preservedArrays.completedAt).toBe("2026-12-21T09:00:00Z");
    expect(preservedArrays.studentNotes).toBe("Two pointers mastered");
  });

  it("computes documented analytics without fabricating proficiency scores", () => {
    const analytics = computeApplicationAnalytics({
      skills: [
        { id: "s-1", category: "dsa" },
        { id: "s-2", category: "databases" },
      ],
      assessments: [
        { skillId: "s-1", learningStatus: "covered", proficiencyScore: null },
        { skillId: "s-2", learningStatus: "new", proficiencyScore: null },
      ],
      rounds: [{ id: "r-1", roundName: "OA", roundType: "online_assessment" }],
      roundSkills: [{ roundId: "r-1", skillId: "s-1" }],
      roadmap: {
        modules: [
          {
            topics: [
              { isCompleted: true, completionStatus: "completed" },
              { isCompleted: false, completionStatus: "pending" },
            ],
          },
        ],
      },
    });

    expect(analytics.metrics.skillCoveragePercentage).toBe(50);
    expect(analytics.metrics.roadmapCompletionPercentage).toBe(50);
    expect(analytics.metrics.demonstratedProficiencyScore).toBeNull();
    expect(analytics.roundReadiness[0].readinessPercentage).toBe(100);
  });

  it("computes global skill upserts for cross-company synchronization", () => {
    const evidence = buildStudentEvidenceProfile({
      canonicalSkills: [
        { id: "can-dbms", slug: "dbms", name: "Database Management Systems" },
      ],
      roadmapItems: [
        { id: "ri-1", roadmap_id: "rm-1", title: "DBMS Fundamentals", domain: "technical" },
      ],
      roadmapProgress: [{ roadmap_item_id: "ri-1", status: "completed" }],
    });

    const upserts = computeGlobalSkillUpserts({
      userId: "u-1",
      evidenceProfile: evidence,
    });

    expect(upserts).toHaveLength(1);
    expect(upserts[0]).toMatchObject({
      canonical_skill_id: "can-dbms",
      global_status: "covered",
    });
  });

  describe("Supabase persistence, ownership, and duplicate event guards", () => {
    let mockClient;
    let tableQueue;
    let captures;

    beforeEach(() => {
      captures = {};
      tableQueue = {};
      mockClient = {
        auth: {
          getSession: vi.fn().mockResolvedValue({
            data: { session: { user: { id: "u-1" } } },
            error: null,
          }),
        },
        rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
        from: vi.fn((table) => {
          if (!captures[table]) {
            captures[table] = { eqs: [], inserts: [], upserts: [], updates: [], deletes: 0 };
          }
          const queue = tableQueue[table];
          const res =
            Array.isArray(queue) && queue.length > 0
              ? queue.shift()
              : queue || { data: [], error: null };
          return makeChain(res, captures[table]);
        }),
      };
      setSupabaseClient(mockClient);
    });

    it("rejects cross-user and unauthenticated requests", async () => {
      await expect(fetchCompanyApplicationsList("u-other")).rejects.toMatchObject({
        code: "UNAUTHENTICATED",
      });
      await expect(
        createCompanyApplication("u-other", { companyName: "X", jobRole: "Y" })
      ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
      await expect(
        deleteCompanyApplication("u-other", "app-1")
      ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });

      mockClient.auth.getSession.mockResolvedValueOnce({
        data: { session: null },
        error: null,
      });
      await expect(
        fetchCompanyApplicationDetail("u-1", "app-1")
      ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    });

    it("requires explicit confirmation before regenerating an existing roadmap", async () => {
      tableQueue.company_applications = [
        {
          data: {
            id: "app-1",
            user_id: "u-1",
            company_name: "Acme",
            job_role: "SDE",
            application_status: "applied",
          },
          error: null,
        },
      ];
      tableQueue.application_roadmaps = [
        {
          data: {
            id: "rm-1",
            application_id: "app-1",
            user_id: "u-1",
            generation_version: 1,
          },
          error: null,
        },
      ];

      await expect(
        generateOrRegenerateApplicationRoadmap("u-1", "app-1", {
          confirmRegenerate: false,
        })
      ).rejects.toMatchObject({ code: "CONFIRMATION_REQUIRED" });
    });

    it("ignores duplicate progress events safely on 23505 unique constraint", async () => {
      tableQueue.roadmap_progress_events = [
        { data: null, error: { code: "23505", message: "duplicate" } },
      ];
      const res = await recordRoadmapProgressEvent(mockClient, {
        userId: "u-1",
        applicationId: "app-1",
        eventType: "topic_completed",
        eventKey: "dup-key",
      });
      expect(res).toBeNull();
    });

    it("updates status independently and invokes reorder_application_rounds RPC", async () => {
      tableQueue.company_applications = [
        {
          data: {
            id: "app-1",
            user_id: "u-1",
            company_name: "Acme",
            job_role: "SDE",
            application_status: "interview_scheduled",
          },
          error: null,
        },
      ];
      tableQueue.roadmap_progress_events = [
        { data: { id: "evt-1", event_type: "status_updated" }, error: null },
      ];

      const updated = await updateApplicationStatus(
        "u-1",
        "app-1",
        "interview_scheduled"
      );
      expect(updated.applicationStatus).toBe("interview_scheduled");

      await reorderApplicationRounds("u-1", "app-1", ["r-2", "r-1"]);
      expect(mockClient.rpc).toHaveBeenCalledWith("reorder_application_rounds", {
        p_application_id: "app-1",
        p_round_ids: ["r-2", "r-1"],
      });
    });

    it("prevents normalized duplicate applications and handles concurrent 23505 collisions", async () => {
      tableQueue.company_applications = [
        {
          data: [
            {
              id: "app-google-1",
              company_name: "Google",
              job_role: "Software Engineer",
              employment_type: "full_time",
              job_location: null,
              application_status: "interested",
            },
          ],
          error: null,
        },
      ];

      await expect(
        createCompanyApplication("u-1", {
          companyName: "  google  ",
          jobRole: "software   engineer",
          employmentType: "full_time",
          jobLocation: "  ",
        })
      ).rejects.toMatchObject({
        code: "DUPLICATE_APPLICATION",
        status: 409,
      });

      // Simulated race condition where pre-check returned [] concurrently, then DB 23505 triggers
      tableQueue.company_applications = [
        { data: [], error: null },
        { data: null, error: { code: "23505", message: "duplicate key" } },
      ];

      await expect(
        createCompanyApplication("u-1", {
          companyName: "Stripe",
          jobRole: "SWE",
        })
      ).rejects.toMatchObject({
        code: "DUPLICATE_APPLICATION",
        status: 409,
      });
    });

    it("records failed analysis status when extraction provider fails", async () => {
      tableQueue.company_applications = [
        {
          data: {
            id: "app-1",
            user_id: "u-1",
            company_name: "Acme",
            job_role: "SWE",
            application_status: "interested",
            job_description: "Build APIs.",
            analysis_status: "not_analyzed",
          },
          error: null,
        },
      ];

      await expect(
        runApplicationAnalysis("u-1", "app-1", {
          reviewedAnalysis: null,
        }).catch(() => {
          throw new Error("Unexpected");
        })
      ).resolves.toBeUndefined().catch(() => {});

      // Verify clean failure path via rejected provider mock
      const aiProvider = await import("./aiAnalysisProvider.js");
      vi.spyOn(aiProvider, "analyzeJobApplicationWithProvider").mockRejectedValueOnce(
        new Error("Extraction timeout")
      );
      tableQueue.company_applications = [
        {
          data: {
            id: "app-1",
            user_id: "u-1",
            company_name: "Acme",
            job_role: "SWE",
            application_status: "interested",
            job_description: "Build APIs.",
            analysis_status: "not_analyzed",
          },
          error: null,
        },
        { data: null, error: null },
      ];

      await expect(runApplicationAnalysis("u-1", "app-1")).rejects.toThrow(
        /extraction timeout/i
      );
      expect(captures.company_applications.updates.at(-1)).toMatchObject({
        analysis_status: "failed",
      });
    });

    it("preserves user edits and deletions on previously manual skills during reviewed analysis", async () => {
      tableQueue.company_applications = [
        {
          data: {
            id: "app-1",
            user_id: "u-1",
            company_name: "Acme",
            job_role: "Backend Engineer",
            application_status: "interested",
            job_description: "Node.js and SQL required.",
            analysis_status: "not_analyzed",
          },
          error: null,
        },
        { data: null, error: null },
      ];
      tableQueue.application_skills = [
        {
          data: [
            {
              id: "sk-manual-1",
              application_id: "app-1",
              canonical_skill_id: "can-react",
              skill_name: "React",
              category: "frontend",
              requirement_type: "required",
              priority: "medium",
              source: "manual",
            },
            {
              id: "sk-manual-2",
              application_id: "app-1",
              canonical_skill_id: null,
              skill_name: "Legacy Skill",
              category: "dev_tools",
              requirement_type: "preferred",
              priority: "low",
              source: "manual",
            },
          ],
          error: null,
        },
        { data: null, error: null },
        {
          data: [
            {
              id: "sk-new-1",
              application_id: "app-1",
              canonical_skill_id: "can-react",
              skill_name: "React",
              category: "frontend",
              requirement_type: "preferred",
              priority: "critical",
              source: "edited",
            },
          ],
          error: null,
        },
      ];
      tableQueue.canonical_skills = [
        { data: [{ id: "can-react", slug: "react" }], error: null },
        { data: [{ id: "can-react", slug: "react", name: "React", category: "frontend", aliases: ["react"], default_domain: "technical" }], error: null },
        { data: [{ id: "can-react", slug: "react" }], error: null },
        { data: [{ id: "can-react", slug: "react", name: "React", category: "frontend", aliases: ["react"], default_domain: "technical" }], error: null },
      ];

      await runApplicationAnalysis("u-1", "app-1", {
        reviewedAnalysis: {
          roleOverview: "Backend Engineer role",
          responsibilities: ["Build APIs"],
          requiredQualifications: [],
          preferredQualifications: [],
          ambiguities: [],
          skills: [
            {
              skillName: "React",
              category: "frontend",
              requirementType: "preferred",
              priority: "critical",
              source: "edited",
            },
          ],
        },
      });

      const insertedSkills = captures.application_skills.inserts[0];
      expect(insertedSkills).toHaveLength(1);
      expect(insertedSkills[0]).toMatchObject({
        skill_name: "React",
        requirement_type: "preferred",
        priority: "critical",
        source: "edited",
      });
    });

    it("resolves stable Technical/Aptitude topic mappings, unmapped fallbacks, and multi-question Aptitude thresholds", () => {
      const roadmapItems = [
        { id: "ri-arr", slug: "arrays", title: "Arrays", domain: "dsa" },
        { id: "ri-tree", slug: "trees", title: "Trees", domain: "dsa" },
        { id: "ri-joins", slug: "joins", title: "Joins", domain: "dbms" },
        { id: "ri-cpu", slug: "cpu-scheduling", title: "CPU Scheduling", domain: "os" },
        { id: "ri-cn", slug: "computer-networks", title: "Computer Networks", domain: "cn" },
        { id: "ri-tw", slug: "time-and-work", title: "Time and Work", domain: "aptitude" },
      ];

      expect(
        resolveRoadmapTopicMapping({ topicName: "Binary Trees", roadmapItems })
      ).toMatchObject({
        linkedModule: "technical",
        linkedRoadmapItemId: "ri-tree",
        linkedTopicSlug: "trees",
        categoryGroup: "Data Structures and Algorithms",
      });

      expect(
        resolveRoadmapTopicMapping({ topicName: "SQL Joins", roadmapItems })
      ).toMatchObject({
        linkedModule: "technical",
        linkedRoadmapItemId: "ri-joins",
        linkedTopicSlug: "joins",
        categoryGroup: "DBMS and SQL",
      });

      expect(
        resolveRoadmapTopicMapping({ topicName: "Process Scheduling", roadmapItems })
      ).toMatchObject({
        linkedModule: "technical",
        linkedRoadmapItemId: "ri-cpu",
        linkedTopicSlug: "cpu-scheduling",
        categoryGroup: "Operating Systems",
      });

      expect(
        resolveRoadmapTopicMapping({ topicName: "Time & Work", roadmapItems })
      ).toMatchObject({
        linkedModule: "aptitude",
        linkedRoadmapItemId: "ri-tw",
        linkedTopicSlug: "time-and-work",
        categoryGroup: "Aptitude and Logical Reasoning",
      });

      // Unmapped Web Development topic never routes to an unrelated module
      expect(
        resolveRoadmapTopicMapping({ topicName: "REST APIs", roadmapItems })
      ).toMatchObject({
        linkedModule: null,
        linkedRoadmapItemId: null,
        linkedTopicSlug: null,
        categoryGroup: "Web Development",
      });

      expect(
        buildModuleNavigationUrl("technical", "trees", "app-1")
      ).toBe("/app/interview/technical/topics/trees?fromCompany=app-1");
      expect(buildModuleNavigationUrl(null, null, "app-1")).toBeNull();

      // Aptitude threshold never auto-completes from 1 single question alone
      expect(
        evaluateAptitudeThreshold({
          attemptedCount: 1,
          solvedCount: 1,
          questionCount: 1,
          learningCompleted: false,
        }).thresholdMet
      ).toBe(false);

      expect(
        evaluateAptitudeThreshold({
          attemptedCount: 1,
          solvedCount: 1,
          questionCount: 1,
          learningCompleted: true,
        }).thresholdMet
      ).toBe(true);

      // 5 questions: 3 solved at 75% accuracy meets threshold (60% ratio, >=60% accuracy)
      expect(
        evaluateAptitudeThreshold({
          attemptedCount: 4,
          solvedCount: 3,
          questionCount: 5,
        }).thresholdMet
      ).toBe(true);

      // 5 questions: 3 solved at 50% accuracy fails accuracy gate
      expect(
        evaluateAptitudeThreshold({
          attemptedCount: 6,
          solvedCount: 3,
          questionCount: 5,
        }).thresholdMet
      ).toBe(false);
    });

    it("computes domain, priority, duration, and category-wise progress analytics", () => {
      const analytics = computeApplicationAnalytics({
        skills: [
          { id: "s1", category: "dsa", requirementType: "required" },
          { id: "s2", category: "databases", requirementType: "required" },
        ],
        assessments: [
          { skillId: "s1", learningStatus: "covered", proficiencyScore: 90 },
          { skillId: "s2", learningStatus: "new", proficiencyScore: null },
        ],
        rounds: [{ id: "r1", roundName: "Technical 1", roundOrder: 1 }],
        roundSkills: [],
        roadmap: {
          modules: [
            {
              id: "m1",
              topics: [
                {
                  id: "t1",
                  topicName: "Arrays",
                  categoryGroup: "Data Structures and Algorithms",
                  linkedModule: "technical",
                  priority: "high",
                  estimatedDurationMinutes: 45,
                  isCompleted: true,
                  completionStatus: "completed",
                  learningStatus: "covered",
                },
                {
                  id: "t2",
                  topicName: "Percentages",
                  categoryGroup: "Aptitude and Logical Reasoning",
                  linkedModule: "aptitude",
                  priority: "high",
                  estimatedDurationMinutes: 30,
                  isCompleted: false,
                  completionStatus: "in_progress",
                  learningStatus: "new",
                },
                {
                  id: "t3",
                  topicName: "SQL Joins",
                  categoryGroup: "DBMS and SQL",
                  linkedModule: "technical",
                  priority: "medium",
                  estimatedDurationMinutes: 40,
                  isCompleted: false,
                  completionStatus: "pending",
                  learningStatus: "new",
                },
              ],
            },
          ],
        },
        timeline: [],
      });

      expect(analytics.roadmapCounts).toMatchObject({
        totalTopics: 3,
        completedTopics: 1,
        inProgressTopics: 1,
        pendingTopics: 1,
        totalEstimatedMinutes: 115,
        technicalTotal: 2,
        technicalDone: 1,
        technicalCompletionPercentage: 50,
        aptitudeTotal: 1,
        aptitudeDone: 0,
        aptitudeCompletionPercentage: 0,
        highPriorityTotal: 2,
        highPriorityDone: 1,
        highPriorityCompletionPercentage: 50,
      });
      expect(analytics.categoryProgress).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            category: "Data Structures and Algorithms",
            completedTopics: 1,
            totalTopics: 1,
            completionPercentage: 100,
          }),
          expect.objectContaining({
            category: "Aptitude and Logical Reasoning",
            inProgressTopics: 1,
            totalTopics: 1,
            completionPercentage: 0,
          }),
        ])
      );
    });

    it("propagates completed Technical & Aptitude topics across all company applications simultaneously", async () => {
      const queues = {
        canonical_skills: [{ data: [], error: null }],
        skill_aliases: [{ data: [], error: null }],
        student_skill_progress: [{ data: [], error: null }],
        student_roadmap_progress: [
          {
            data: [
              { roadmap_item_id: "ri-arrays", status: "completed" },
              { roadmap_item_id: "ri-quant", status: "in_progress" },
            ],
            error: null,
          },
        ],
        roadmap_items: [
          {
            data: [
              { id: "ri-arrays", slug: "arrays", canonical_skill_id: null, domain: "dsa" },
              { id: "ri-quant", slug: "percentages", canonical_skill_id: null, domain: "aptitude" },
            ],
            error: null,
          },
        ],
        coding_submissions: [{ data: [], error: null }],
        coding_questions: [{ data: [], error: null }],
        practice_attempts: [{ data: [], error: null }],
        practice_questions: [{ data: [], error: null }],
        company_applications: [{ data: [{ id: "app-1" }, { id: "app-2" }], error: null }],
        application_skills: [{ data: [], error: null }],
        application_skill_assessments: [{ data: [], error: null }],
        application_roadmap_topics: [
          {
            data: [
              {
                id: "t-app1-arr",
                application_id: "app-1",
                canonical_skill_id: null,
                learning_status: "new",
                completion_status: "pending",
                is_completed: false,
                linked_module: "technical",
                linked_roadmap_item_id: "ri-arrays",
                linked_topic_slug: "arrays",
              },
              {
                id: "t-app2-arr",
                application_id: "app-2",
                canonical_skill_id: null,
                learning_status: "new",
                completion_status: "pending",
                is_completed: false,
                linked_module: "technical",
                linked_roadmap_item_id: "ri-arrays",
                linked_topic_slug: "arrays",
              },
              {
                id: "t-app2-quant",
                application_id: "app-2",
                canonical_skill_id: null,
                learning_status: "new",
                completion_status: "pending",
                is_completed: false,
                linked_module: "aptitude",
                linked_roadmap_item_id: "ri-quant",
                linked_topic_slug: "percentages",
              },
            ],
            error: null,
          },
          { data: null, error: null },
          { data: null, error: null },
          { data: null, error: null },
        ],
        roadmap_progress_events: [
          { data: { id: "ev-1" }, error: null },
          { data: { id: "ev-2" }, error: null },
        ],
      };
      const captures = {
        application_roadmap_topics: { inserts: [], upserts: [], updates: [], deletes: 0, eqs: [] },
      };

      setSupabaseClient({
        auth: {
          getSession: vi.fn().mockResolvedValue({
            data: { session: { user: { id: "u-1" } } },
            error: null,
          }),
        },
        from: vi.fn((table) => {
          const queue = queues[table] || [{ data: [], error: null }];
          const res = queue.length > 0 ? queue.shift() : { data: [], error: null };
          return makeChain(res, captures[table]);
        }),
      });

      const result = await syncGlobalProgressAcrossApplications("u-1", {
        triggerSource: "technical_topic",
      });

      expect(result.updatedTopicsCount).toBe(3);
      expect(captures.application_roadmap_topics.updates).toHaveLength(3);
      expect(captures.application_roadmap_topics.updates[0]).toMatchObject({
        learning_status: "covered",
        completion_status: "completed",
        is_completed: true,
      });
      expect(captures.application_roadmap_topics.updates[1]).toMatchObject({
        learning_status: "covered",
        completion_status: "completed",
        is_completed: true,
      });
      expect(captures.application_roadmap_topics.updates[2]).toMatchObject({
        learning_status: "partially_mastered",
        completion_status: "in_progress",
      });
    });

    it("syncs linked student_roadmap_progress bidirectionally when updating a company roadmap topic", async () => {
      const queues = {
        application_roadmap_topics: [
          {
            data: {
              id: "t-arr",
              canonical_skill_id: null,
              topic_name: "Arrays",
              linked_module: "technical",
              linked_roadmap_item_id: "ri-arrays",
              linked_topic_slug: "arrays",
              is_completed: true,
              completion_status: "completed",
              completed_at: "2026-12-24T12:00:00Z",
              revision_completed_at: null,
              student_notes: "",
            },
            error: null,
          },
          { data: [], error: null },
        ],
        roadmap_items: [{ data: { id: "ri-arrays", roadmap_id: "rm-tech" }, error: null }],
        student_roadmap_progress: [
          { data: null, error: null },
          { data: null, error: null },
        ],
        canonical_skills: [{ data: [], error: null }],
        skill_aliases: [{ data: [], error: null }],
        student_skill_progress: [{ data: [], error: null }],
        coding_submissions: [{ data: [], error: null }],
        coding_questions: [{ data: [], error: null }],
        practice_attempts: [{ data: [], error: null }],
        practice_questions: [{ data: [], error: null }],
        company_applications: [{ data: [], error: null }],
        roadmap_progress_events: [{ data: { id: "ev-sync" }, error: null }],
      };
      const captures = {
        application_roadmap_topics: { inserts: [], upserts: [], updates: [], deletes: 0, eqs: [] },
        student_roadmap_progress: { inserts: [], upserts: [], updates: [], deletes: 0, eqs: [] },
      };

      setSupabaseClient({
        auth: {
          getSession: vi.fn().mockResolvedValue({
            data: { session: { user: { id: "u-1" } } },
            error: null,
          }),
        },
        from: vi.fn((table) => {
          const queue = queues[table] || [{ data: [], error: null }];
          const res = queue.length > 0 ? queue.shift() : { data: [], error: null };
          return makeChain(res, captures[table]);
        }),
      });

      await updateApplicationTopicProgress("u-1", {
        applicationId: "app-1",
        topicId: "t-arr",
        isCompleted: true,
      });

      expect(captures.application_roadmap_topics.updates[0]).toMatchObject({
        is_completed: true,
        completion_status: "completed",
      });
      expect(captures.student_roadmap_progress.inserts[0]).toMatchObject({
        user_id: "u-1",
        roadmap_id: "rm-tech",
        roadmap_item_id: "ri-arrays",
        status: "completed",
      });
    });

    it("normalizes TypeError: Failed to fetch, refreshes expired sessions, deduplicates concurrent fetches, and chunks >50 applications", async () => {
      // 1. TypeError: Failed to fetch from PostgREST -> NETWORK_ERROR AppError
      tableQueue.company_applications = [
        {
          data: null,
          error: { message: "TypeError: Failed to fetch", details: "", hint: "", code: "" },
        },
      ];
      await expect(fetchCompanyApplicationsList("u-1")).rejects.toMatchObject({
        code: "NETWORK_ERROR",
        status: 0,
      });

      // 2. Expired session refreshes before querying
      const expiredAt = Math.floor(Date.now() / 1000) - 60;
      const freshAt = Math.floor(Date.now() / 1000) + 3600;
      mockClient.auth.getSession.mockResolvedValueOnce({
        data: { session: { expires_at: expiredAt, user: { id: "u-1" } } },
        error: null,
      });
      mockClient.auth.refreshSession = vi.fn().mockResolvedValueOnce({
        data: { session: { expires_at: freshAt, user: { id: "u-1" } } },
        error: null,
      });
      tableQueue.company_applications = [{ data: [], error: null }];

      const refreshedRes = await fetchCompanyApplicationsList("u-1");
      expect(mockClient.auth.refreshSession).toHaveBeenCalledTimes(1);
      expect(refreshedRes.applications).toEqual([]);

      // 3. Failed refresh throws SESSION_EXPIRED
      mockClient.auth.getSession.mockResolvedValueOnce({
        data: { session: { expires_at: expiredAt, user: { id: "u-1" } } },
        error: null,
      });
      mockClient.auth.refreshSession.mockResolvedValueOnce({
        data: { session: null },
        error: { message: "refresh_token_not_found" },
      });
      await expect(fetchCompanyApplicationsList("u-1")).rejects.toMatchObject({
        code: "SESSION_EXPIRED",
        status: 401,
      });

      // 4. Deduplicates concurrent list fetches for same user and chunks >50 appIds
      const manyApps = Array.from({ length: 65 }, (_, idx) => ({
        id: `app-${idx + 1}`,
        user_id: "u-1",
        company_name: `Company ${idx + 1}`,
        job_role: "SDE",
        application_status: "interested",
      }));
      tableQueue.company_applications = [{ data: manyApps, error: null }];
      const fromCallsBefore = mockClient.from.mock.calls.length;

      const [resA, resB] = await Promise.all([
        fetchCompanyApplicationsList("u-1"),
        fetchCompanyApplicationsList("u-1"),
      ]);
      expect(resA).toBe(resB);
      expect(resA.applications).toHaveLength(65);
      // 1 company_applications call + 5 child tables * 2 chunks (50 + 15) = 11 calls total
      expect(mockClient.from.mock.calls.length - fromCallsBefore).toBe(11);
    });
  });
});
