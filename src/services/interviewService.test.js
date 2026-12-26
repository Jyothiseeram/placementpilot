import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TECHNICAL_TOPIC_CURRICULUM } from "../data/technicalResources.js";
import {
  resetSupabaseClient,
  setSupabaseClient,
} from "../shared/supabaseRegistry.js";
import {
  buildInterviewQuestionWorkspace,
  buildTechnicalInterviewDashboard,
  buildTechnicalTopicWorkspace,
  extractInterviewQuestion,
  fetchInterviewQuestionReference,
  fetchInterviewQuestionWorkspace,
  fetchTechnicalInterviewData,
  parseInterviewResponse,
  saveInterviewResponse,
  serializeInterviewResponse,
  toggleInterviewQuestionBookmark,
  trackTechnicalResourceInteraction,
} from "./interviewService.js";

function makeChain(result, capture) {
  const chain = {
    select: vi.fn((cols) => {
      if (capture) capture.selects.push(cols);
      return chain;
    }),
    eq: vi.fn((col, val) => {
      if (capture) capture.eqs.push([col, val]);
      return chain;
    }),
    in: vi.fn(() => chain),
    order: vi.fn(() => chain),
    insert: vi.fn((payload) => {
      if (capture) capture.inserts.push(payload);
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

describe("interviewService", () => {
  afterEach(() => {
    resetSupabaseClient();
    vi.restoreAllMocks();
  });

  it("extracts public interview fields safely and strips non-interview or unpublished rows", () => {
    expect(
      extractInterviewQuestion({ id: "q-draft", domain: "technical", is_published: false })
    ).toBeNull();
    expect(
      extractInterviewQuestion({ id: "q-apt", domain: "aptitude", is_published: true })
    ).toBeNull();

    const parsed = extractInterviewQuestion({
      id: "q-1",
      slug: "os-deadlock",
      title: "Deadlock Conditions",
      prompt: "Explain Coffman conditions.",
      domain: "technical",
      difficulty: "medium",
      is_published: true,
      options: {
        category_group: "Programming and Computer Science",
        topic: "Operating Systems",
        question_type: "Conceptual",
        estimated_minutes: 10,
        concepts: ["Mutex", "Resource Allocation"],
        reference_answer: "Should never leak",
      },
    });

    expect(parsed.topic).toBe("Operating Systems");
    expect(parsed.categoryGroup).toBe("Programming and Computer Science");
    expect(parsed.estimatedMinutes).toBe(10);
    expect(parsed.concepts).toEqual(["Mutex", "Resource Allocation"]);
    expect(parsed.reference_answer).toBeUndefined();
  });

  it("computes unique technical interview progress without double-counting repeated responses", () => {
    const dashboard = buildTechnicalInterviewDashboard({
      questions: [
        {
          id: "q-1",
          slug: "os-deadlock",
          title: "Deadlock",
          prompt: "Explain deadlock.",
          domain: "technical",
          difficulty: "medium",
          is_published: true,
          options: { topic: "Operating Systems" },
        },
        {
          id: "q-2",
          slug: "redis-cache",
          title: "Redis Caching",
          prompt: "Explain cache-aside.",
          domain: "system-design",
          difficulty: "hard",
          is_published: true,
          options: { topic: "Caching and Redis" },
        },
        {
          id: "q-hr",
          slug: "hr-intro",
          title: "Tell me about yourself",
          prompt: "Intro.",
          domain: "hr",
          difficulty: "easy",
          is_published: true,
          options: { topic: "Self-introduction" },
        },
      ],
      attempts: [
        { id: "a-1", question_id: "q-1", status: "reviewed", score: null, updated_at: "2026-12-20T10:00:00Z" },
        { id: "a-2", question_id: "q-1", status: "attempted", score: null, updated_at: "2026-12-20T09:00:00Z" },
        { id: "a-hr", question_id: "q-hr", status: "reviewed", score: null },
      ],
      bookmarks: [
        { id: "bm-1", target_type: "question", question_id: "q-2" },
      ],
    });

    expect(dashboard.stats).toEqual({
      availableQuestions: 2,
      attemptedQuestions: 1,
      reviewedQuestions: 1,
      bookmarkedQuestions: 1,
      bookmarkedTopics: 0,
      completionPercentage: 50,
    });
    expect(dashboard.categoryGroups).toHaveLength(3);
    expect(dashboard.questions[0].practiceStatus).toBe("reviewed");
    expect(dashboard.questions[1].isBookmarked).toBe(true);
    expect(dashboard.nextQuestionSlug).toBe("redis-cache");
  });

  it("serializes/parses personal responses and builds workspace related/nav links", () => {
    const rawStar = serializeInterviewResponse({
      mode: "star",
      answer: "Summary",
      star: { situation: "S", task: "T", action: "A", result: "R" },
    });
    const parsed = parseInterviewResponse(rawStar);
    expect(parsed.mode).toBe("star");
    expect(parsed.star.action).toBe("A");
    expect(parsed.previewText).toContain("S · T · A · R");

    const ws = buildInterviewQuestionWorkspace({
      question: {
        id: "q-2",
        slug: "q2",
        title: "Q2",
        prompt: "Prompt 2",
        domain: "technical",
        difficulty: "medium",
        is_published: true,
        options: { topic: "SQL" },
      },
      allQuestions: [
        { id: "q-1", slug: "q1", title: "Q1", prompt: "P1", domain: "technical", difficulty: "easy", is_published: true, options: { topic: "SQL" } },
        { id: "q-2", slug: "q2", title: "Q2", prompt: "P2", domain: "technical", difficulty: "medium", is_published: true, options: { topic: "SQL" } },
        { id: "q-3", slug: "q3", title: "Q3", prompt: "P3", domain: "system-design", difficulty: "hard", is_published: true, options: { topic: "System Design" } },
      ],
      attempts: [],
      bookmarks: [],
    });

    expect(ws.previousSlug).toBe("q1");
    expect(ws.nextSlug).toBe("q3");
    expect(ws.relatedQuestions.map((q) => q.slug)).toEqual(["q1"]);
  });

  describe("Supabase queries, RPC reference retrieval, and response saves", () => {
    let mockClient;
    let tableQueue;
    let captures;
    let rpcResult;

    beforeEach(() => {
      captures = {};
      tableQueue = {};
      rpcResult = { data: [], error: null };
      mockClient = {
        auth: {
          getSession: vi.fn().mockResolvedValue({
            data: { session: { user: { id: "u-1" } } },
            error: null,
          }),
        },
        from: vi.fn((table) => {
          if (!captures[table]) {
            captures[table] = { selects: [], eqs: [], inserts: [], updates: [], deletes: 0 };
          }
          const queue = tableQueue[table];
          const res =
            Array.isArray(queue) && queue.length > 0
              ? queue.shift()
              : queue || { data: [], error: null };
          return makeChain(res, captures[table]);
        }),
        rpc: vi.fn(() => Promise.resolve(rpcResult)),
      };
      setSupabaseClient(mockClient);
    });

    it("rejects mismatched user IDs cleanly", async () => {
      await expect(fetchTechnicalInterviewData("u-other")).rejects.toMatchObject({
        code: "UNAUTHENTICATED",
      });
      await expect(
        saveInterviewResponse("u-other", { questionId: "q-1", answer: "hi" })
      ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    });

    it("queries interview questions without answer_explanation and fetches reference strictly via RPC", async () => {
      tableQueue.questions = [
        {
          data: {
            id: "q-1",
            slug: "sql-index",
            title: "SQL Indexes",
            prompt: "Explain B-Tree.",
            domain: "technical",
            difficulty: "medium",
            is_published: true,
            options: { topic: "SQL" },
          },
          error: null,
        },
        {
          data: [
            {
              id: "q-1",
              slug: "sql-index",
              title: "SQL Indexes",
              prompt: "Explain B-Tree.",
              domain: "technical",
              difficulty: "medium",
              is_published: true,
              options: { topic: "SQL" },
            },
          ],
          error: null,
        },
      ];
      tableQueue.practice_attempts = [{ data: [], error: null }];
      tableQueue.bookmarks = [{ data: [], error: null }];

      const ws = await fetchInterviewQuestionWorkspace("u-1", "sql-index");
      expect(ws.question.slug).toBe("sql-index");
      expect(captures.questions.selects[0]).not.toContain("answer_explanation");
      expect(mockClient.rpc).not.toHaveBeenCalled();

      rpcResult = {
        data: [
          {
            question_id: "q-1",
            domain: "technical",
            reference_answer: "Sorted balanced tree.",
            key_points: ["O(log N) lookup"],
            sample_code: null,
            star_sample: null,
          },
        ],
        error: null,
      };
      const ref = await fetchInterviewQuestionReference("u-1", "q-1");
      expect(mockClient.rpc).toHaveBeenCalledWith(
        "get_interview_question_reference",
        { p_question_id: "q-1" }
      );
      expect(ref.referenceAnswer).toBe("Sorted balanced tree.");
      expect(ref.keyPoints).toEqual(["O(log N) lookup"]);
    });

    it("validates personal response drafts, saves with score=null, updates existing drafts, and toggles bookmarks", async () => {
      await expect(
        saveInterviewResponse("u-1", { questionId: "q-1", answer: "   ", status: "attempted" })
      ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

      tableQueue.practice_attempts = [
        { data: { id: "att-1", status: "attempted", score: null }, error: null },
        { data: { id: "att-1", status: "reviewed", score: null }, error: null },
      ];

      await saveInterviewResponse("u-1", {
        questionId: "q-1",
        answer: "My initial explanation",
        status: "attempted",
        timeSpentSeconds: 30,
      });
      expect(captures.practice_attempts.inserts[0]).toMatchObject({
        user_id: "u-1",
        question_id: "q-1",
        status: "attempted",
        score: null,
      });

      await saveInterviewResponse("u-1", {
        attemptId: "att-1",
        questionId: "q-1",
        answer: "Refined explanation",
        status: "reviewed",
        timeSpentSeconds: 60,
      });
      expect(captures.practice_attempts.updates[0]).toMatchObject({
        status: "reviewed",
        score: null,
      });

      tableQueue.bookmarks = [
        { data: null, error: null },
        { data: { id: "bm-1", question_id: "q-1" }, error: null },
      ];
      const bm = await toggleInterviewQuestionBookmark("u-1", { questionId: "q-1" });
      expect(bm.bookmarked).toBe(true);
    });

    it("computes module-relative topic numbering (Module.Topic), preserves learning objectives, and syncs reviewed question status", () => {
      const roadmap = {
        id: "rm-tech-1",
        slug: "technical-preparation-roadmap",
        title: "Technical Preparation Roadmap",
        is_published: true,
      };
      const roadmapItems = [
        {
          id: "t-1",
          roadmap_id: "rm-tech-1",
          slug: "variables-and-data-types",
          category: "Programming Fundamentals",
          title: "Variables and Data Types",
          description: "Primitives and scope.",
          learning_objectives: ["Compare stack vs heap storage"],
          difficulty: "easy",
          estimated_minutes: 25,
          sort_order: 1,
        },
        {
          id: "t-2",
          roadmap_id: "rm-tech-1",
          slug: "functions",
          category: "Programming Fundamentals",
          title: "Functions",
          description: "Call stack and pass semantics.",
          learning_objectives: ["Trace activation frames"],
          difficulty: "easy",
          estimated_minutes: 30,
          sort_order: 4,
        },
        {
          id: "t-3",
          roadmap_id: "rm-tech-1",
          slug: "classes-and-objects",
          category: "Object-Oriented Programming",
          title: "Classes and Objects",
          description: "Constructors and instance lifecycle.",
          learning_objectives: ["Design cohesive class APIs"],
          difficulty: "easy",
          estimated_minutes: 30,
          sort_order: 6,
        },
        {
          id: "t-4",
          roadmap_id: "rm-tech-1",
          slug: "deadlocks",
          category: "Operating Systems",
          title: "Deadlocks",
          description: "Coffman conditions.",
          learning_objectives: ["Prevent circular wait"],
          difficulty: "medium",
          estimated_minutes: 40,
          sort_order: 28,
        },
      ];

      const dashboard = buildTechnicalInterviewDashboard({
        questions: [
          {
            id: "q-dl",
            slug: "os-deadlock",
            title: "Coffman Conditions",
            prompt: "List all 4.",
            domain: "technical",
            difficulty: "medium",
            is_published: true,
            roadmap_item_id: "t-4",
            options: { topic: "Deadlocks" },
          },
        ],
        attempts: [{ id: "att-1", question_id: "q-dl", status: "reviewed", score: null }],
        bookmarks: [{ id: "bm-t", target_type: "roadmap_item", roadmap_item_id: "t-2" }],
        roadmap,
        roadmapItems,
        roadmapProgress: [{ roadmap_item_id: "t-1", status: "completed" }],
      });

      expect(dashboard.stats.bookmarkedTopics).toBe(1);

      const pfModule = dashboard.roadmapSummary.categories.find(
        (c) => c.title === "Programming Fundamentals"
      );
      const oopModule = dashboard.roadmapSummary.categories.find(
        (c) => c.title === "Object-Oriented Programming"
      );
      const osModule = dashboard.roadmapSummary.categories.find(
        (c) => c.title === "Operating Systems"
      );

      expect(pfModule.moduleNumber).toBe(1);
      expect(pfModule.topics.map((t) => t.topicCode)).toEqual(["1.1", "1.2"]);
      expect(pfModule.topics[0].learningObjectives).toEqual([
        "Compare stack vs heap storage",
      ]);

      expect(oopModule.moduleNumber).toBe(2);
      expect(oopModule.topics[0].topicCode).toBe("2.1");

      // Operating Systems is Module 5 (even when Modules 3 & 4 aren't in subset)
      expect(osModule.moduleNumber).toBe(5);
      expect(osModule.topics[0].topicCode).toBe("5.1");
      // Synced status: reviewed linked question moves Deadlocks to in_progress
      expect(osModule.topics[0].status).toBe("in_progress");
      // Next recommended incomplete topic selects in_progress or next not_started
      expect(dashboard.roadmapSummary.nextTopicSlug).toBe("deadlocks");
    });

    it("provides verified HTTPS curated resources for all 35 technical topics and distinguishes topic, resource, and question progress", async () => {
      const slugs = Object.keys(TECHNICAL_TOPIC_CURRICULUM);
      expect(slugs).toHaveLength(35);
      for (const slug of slugs) {
        const entry = TECHNICAL_TOPIC_CURRICULUM[slug];
        expect(entry.whyImportant.length).toBeGreaterThan(20);
        expect(entry.resources.length).toBeGreaterThanOrEqual(4);
        expect(entry.resources.some((r) => r.is_recommended)).toBe(true);
        for (const r of entry.resources) {
          expect(r.external_url).toMatch(/^https:\/\//);
        }
      }

      const ws = buildTechnicalTopicWorkspace({
        topic: {
          id: "t-arr",
          roadmap_id: "rm-tech-1",
          slug: "arrays",
          category: "Data Structures and Algorithms",
          title: "Arrays",
          description: "Contiguous storage.",
          learning_objectives: ["Master sliding window"],
          difficulty: "easy",
          estimated_minutes: 40,
          sort_order: 11,
        },
        allTopics: [
          {
            id: "t-arr",
            slug: "arrays",
            category: "Data Structures and Algorithms",
            title: "Arrays",
            sort_order: 11,
          },
        ],
        roadmap: { id: "rm-tech-1", is_published: true },
        topicResources: [
          {
            id: "res-1",
            topic_id: "t-arr",
            slug: "arr-start",
            title: "Array Guide",
            provider: "GeeksforGeeks",
            description: "Overview",
            resource_type: "Article",
            category: "Start Learning",
            external_url: "https://www.geeksforgeeks.org/dsa/array-data-structure-guide/",
            estimated_duration: "15 min",
            is_recommended: true,
            display_order: 1,
          },
          {
            id: "res-2",
            topic_id: "t-arr",
            slug: "arr-prac",
            title: "NeetCode Arrays",
            provider: "NeetCode",
            description: "Practice",
            resource_type: "Practice",
            category: "Practice",
            external_url: "https://neetcode.io/practice",
            estimated_duration: "30 min",
            is_recommended: false,
            display_order: 2,
          },
        ],
        resourceProgress: [
          {
            resource_id: "res-2",
            is_completed: false,
            is_bookmarked: true,
            opened_at: "2026-12-24T10:00:00Z",
            last_accessed_at: "2026-12-24T10:05:00Z",
          },
        ],
      });

      // Opening res-2 keeps topic not_started and res-2 incomplete, while tracking lastAccessedResource
      expect(ws.topic.status).toBe("not_started");
      expect(ws.topic.topicCode).toBe("3.1");
      expect(ws.progressStats.completedResources).toBe(0);
      expect(ws.progressStats.openedResources).toBe(1);
      expect(ws.progressStats.bookmarkedResources).toBe(1);
      expect(ws.lastAccessedResource.slug).toBe("arr-prac");
      expect(ws.recommendedResource.slug).toBe("arr-start");

      // Tracking opening sets opened_at and leaves is_completed = false strictly under u-1
      tableQueue.student_resource_progress = [
        { data: null, error: null },
        {
          data: {
            id: "srp-1",
            user_id: "u-1",
            topic_id: "t-arr",
            resource_id: "res-1",
            is_completed: false,
            is_bookmarked: false,
            opened_at: "2026-12-24T11:00:00Z",
            last_accessed_at: "2026-12-24T11:00:00Z",
          },
          error: null,
        },
      ];

      await trackTechnicalResourceInteraction("u-1", {
        topicId: "t-arr",
        resourceId: "res-1",
        markOpened: true,
      });

      expect(captures.student_resource_progress.inserts[0]).toMatchObject({
        user_id: "u-1",
        topic_id: "t-arr",
        resource_id: "res-1",
        is_completed: false,
      });
    });
  });
});
