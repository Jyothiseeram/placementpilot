import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { APTITUDE_TOPIC_CURRICULUM } from "../data/aptitudeResources.js";
import {
  resetSupabaseClient,
  setSupabaseClient,
} from "../shared/supabaseRegistry.js";
import {
  buildAptitudeDashboard,
  buildAptitudeQuestionWorkspace,
  buildAptitudeTopicWorkspace,
  extractAptitudeQuestion,
  fetchAptitudeDashboardData,
  fetchAptitudeQuestionFeedback,
  fetchAptitudeQuestionWorkspace,
  parseAptitudeTopicProgressNotes,
  resolveAptitudeTopicStatus,
  saveAptitudeTopicChecklistProgress,
  serializeAptitudeTopicProgressNotes,
  submitAptitudeAnswer,
  toggleAptitudeQuestionBookmark,
} from "./aptitudeService.js";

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
    order: vi.fn(() => chain),
    insert: vi.fn((payload) => {
      if (capture) capture.inserts.push(payload);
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

describe("aptitudeService", () => {
  afterEach(() => {
    resetSupabaseClient();
    vi.restoreAllMocks();
  });

  it("extracts public MCQ fields safely and strips non-aptitude or answer-key properties", () => {
    expect(
      extractAptitudeQuestion({ id: "q-draft", domain: "aptitude", is_published: false })
    ).toBeNull();
    expect(
      extractAptitudeQuestion({ id: "q-code", domain: "coding", is_published: true })
    ).toBeNull();

    const parsed = extractAptitudeQuestion({
      id: "q-1",
      slug: "percent-25",
      title: "Percentage Calculation",
      prompt: "What is 25% of 200?",
      domain: "aptitude",
      difficulty: "easy",
      is_published: true,
      options: {
        category: "Quantitative Aptitude",
        correct_option_id: "b",
        explanation: "Should never leak",
        choices: [
          { id: "a", text: "25" },
          { id: "b", text: "50" },
        ],
      },
    });

    expect(parsed.category).toBe("Quantitative Aptitude");
    expect(parsed.choices).toEqual([
      { id: "a", text: "25" },
      { id: "b", text: "50" },
    ]);
    expect(parsed.correct_option_id).toBeUndefined();
    expect(parsed.explanation).toBeUndefined();
  });

  it("computes aptitude discovery statistics and handles zero-attempt accuracy cleanly", () => {
    const emptyStats = buildAptitudeDashboard({
      questions: [],
      attempts: [],
      bookmarks: [],
    });
    expect(emptyStats.stats.accuracyPercentage).toBe(0);
    expect(emptyStats.nextQuestionSlug).toBeNull();

    const dashboard = buildAptitudeDashboard({
      questions: [
        {
          id: "q-1",
          slug: "ratio-1",
          title: "Ratio Basics",
          prompt: "Find ratio.",
          domain: "aptitude",
          difficulty: "easy",
          is_published: true,
          options: { category: "Quantitative Aptitude", choices: [] },
        },
        {
          id: "q-2",
          slug: "logic-1",
          title: "Syllogism Puzzle",
          prompt: "All A are B.",
          domain: "aptitude",
          difficulty: "medium",
          is_published: true,
          options: { category: "Logical Reasoning", choices: [] },
        },
        {
          id: "q-code",
          slug: "two-sum",
          title: "Two Sum",
          prompt: "Coding",
          domain: "coding",
          difficulty: "easy",
          is_published: true,
        },
      ],
      attempts: [
        { id: "a-1", question_id: "q-1", status: "solved", score: 100, is_correct: true, evaluated_at: "2026-12-17T09:00:00Z", updated_at: "2026-12-17T09:00:00Z" },
        { id: "a-1b", question_id: "q-1", status: "solved", score: 100, is_correct: true, evaluated_at: "2026-12-17T09:05:00Z", updated_at: "2026-12-17T09:05:00Z" },
        { id: "a-2", question_id: "q-1", status: "attempted", score: 0, is_correct: false, evaluated_at: "2026-12-17T08:00:00Z", updated_at: "2026-12-17T08:00:00Z" },
        { id: "a-draft", question_id: "q-2", status: "attempted", score: null, is_correct: null, evaluated_at: null, updated_at: "2026-12-17T08:30:00Z" },
        { id: "a-code", question_id: "q-code", status: "solved", score: 100 },
      ],
      bookmarks: [
        { id: "b-1", target_type: "question", question_id: "q-2" },
        { id: "b-rm", target_type: "roadmap_item", roadmap_item_id: "ri-1" },
      ],
    });

    expect(dashboard.stats).toEqual({
      availableQuestions: 2,
      questionsAttempted: 1,
      questionsSolved: 1,
      totalAttempts: 3,
      correctAnswers: 2,
      accuracyPercentage: 67,
      easyCompleted: 1,
      mediumCompleted: 0,
      hardCompleted: 0,
    });
    expect(dashboard.nextQuestionSlug).toBe("logic-1");
    expect(dashboard.questions[0].attemptStatus).toBe("correct");
    expect(dashboard.questions[1].hasAttempted).toBe(false);
    expect(dashboard.questions[1].isBookmarked).toBe(true);
  });

  it("excludes feedback for unattempted questions and computes prev/next slugs", () => {
    const baseQuestion = {
      id: "q-2",
      slug: "q2",
      title: "Q2",
      prompt: "Prompt 2",
      domain: "aptitude",
      difficulty: "medium",
      is_published: true,
      options: { choices: [{ id: "a", text: "10" }, { id: "b", text: "20" }] },
    };

    const unattemptedWs = buildAptitudeQuestionWorkspace({
      question: baseQuestion,
      allQuestions: [
        { slug: "q1", domain: "aptitude", is_published: true },
        { slug: "q2", domain: "aptitude", is_published: true },
        { slug: "q3", domain: "aptitude", is_published: true },
      ],
      attempts: [
        { id: "a-draft", question_id: "q-2", status: "attempted", score: null, is_correct: null, evaluated_at: null },
      ],
      feedback: { correct_option_id: "b", explanation: "Should be gated" },
    });

    expect(unattemptedWs.verifiedFeedback).toBeNull();
    expect(unattemptedWs.submissionHistory).toEqual([]);
    expect(unattemptedWs.previousSlug).toBe("q1");
    expect(unattemptedWs.nextSlug).toBe("q3");

    const attemptedWs = buildAptitudeQuestionWorkspace({
      question: baseQuestion,
      attempts: [{ id: "a-1", question_id: "q-2", status: "solved", score: 100, is_correct: true, evaluated_at: "2026-12-17T10:00:00Z", submitted_answer: "b" }],
      feedback: { correct_option_id: "b", explanation: "Verified explanation" },
    });
    expect(attemptedWs.verifiedFeedback).toEqual({
      correctOptionId: "b",
      correctOptionText: "20",
      explanation: "Verified explanation",
    });
  });

  describe("Supabase queries, RPC grading, and security checks", () => {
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
            captures[table] = { selects: [], eqs: [], inserts: [], deletes: 0 };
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

    it("rejects mismatched user IDs and unauthenticated calls", async () => {
      await expect(fetchAptitudeDashboardData("u-other")).rejects.toMatchObject({
        code: "UNAUTHENTICATED",
      });
      await expect(
        submitAptitudeAnswer("u-other", { questionId: "q-1", selectedOption: "a" })
      ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
      await expect(
        toggleAptitudeQuestionBookmark("u-other", { questionId: "q-1" })
      ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    });

    it("queries aptitude questions without answer_explanation and skips feedback RPC before submission", async () => {
      tableQueue.questions = [
        {
          data: {
            id: "q-1",
            slug: "q1",
            title: "Q1",
            prompt: "Prompt",
            domain: "aptitude",
            difficulty: "easy",
            is_published: true,
            options: { choices: [{ id: "a", text: "Yes" }] },
          },
          error: null,
        },
        { data: [{ slug: "q1", domain: "aptitude", is_published: true }], error: null },
      ];
      tableQueue.practice_attempts = [{ data: [], error: null }];
      tableQueue.bookmarks = [{ data: [], error: null }];

      const ws = await fetchAptitudeQuestionWorkspace("u-1", "q1");
      expect(ws.question.slug).toBe("q1");
      expect(captures.questions.selects[0]).not.toContain("answer_explanation");
      expect(mockClient.rpc).not.toHaveBeenCalled();
    });

    it("evaluates answers strictly via submit_aptitude_answer RPC and toggles bookmarks", async () => {
      await expect(
        submitAptitudeAnswer("u-1", { questionId: "q-1", selectedOption: "" })
      ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

      rpcResult = {
        data: [
          {
            attempt_id: "att-1",
            question_id: "q-1",
            selected_option: "b",
            is_correct: true,
            correct_option_id: "b",
            explanation: "Correct because 25% of 200 is 50.",
            status: "solved",
            score: 100,
            time_spent_seconds: 12,
            submitted_at: "2026-12-17T10:00:00Z",
          },
        ],
        error: null,
      };

      const res = await submitAptitudeAnswer("u-1", {
        questionId: "q-1",
        selectedOption: "b",
        timeSpentSeconds: 12,
      });

      expect(mockClient.rpc).toHaveBeenCalledWith("submit_aptitude_answer", {
        p_question_id: "q-1",
        p_selected_option: "b",
        p_time_spent_seconds: 12,
      });
      expect(res.isCorrect).toBe(true);
      expect(res.explanation).toContain("50");

      tableQueue.bookmarks = [
        { data: null, error: null },
        { data: { id: "bm-1", question_id: "q-1" }, error: null },
      ];
      const bm = await toggleAptitudeQuestionBookmark("u-1", { questionId: "q-1" });
      expect(bm.bookmarked).toBe(true);
      expect(captures.bookmarks.inserts[0]).toMatchObject({
        user_id: "u-1",
        target_type: "question",
        question_id: "q-1",
      });
    });

    it("retrieves authorized feedback strictly via get_aptitude_question_feedback RPC", async () => {
      await expect(
        fetchAptitudeQuestionFeedback("u-1", "")
      ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

      rpcResult = {
        data: [
          {
            question_id: "q-1",
            correct_option_id: "b",
            explanation: "Verified explanation.",
          },
        ],
        error: null,
      };

      const fb = await fetchAptitudeQuestionFeedback("u-1", "q-1");
      expect(mockClient.rpc).toHaveBeenCalledWith(
        "get_aptitude_question_feedback",
        { p_question_id: "q-1" }
      );
      expect(fb).toEqual({
        questionId: "q-1",
        correctOptionId: "b",
        explanation: "Verified explanation.",
      });
    });

    it("synchronizes topic status with attempted/solved questions and computes module & overall progress accurately", () => {
      const roadmap = {
        id: "rm-apt-1",
        slug: "aptitude-preparation-roadmap",
        title: "Aptitude Preparation Roadmap",
        is_published: true,
      };
      const roadmapItems = [
        {
          id: "t-1",
          roadmap_id: "rm-apt-1",
          slug: "number-system",
          category: "Quantitative Aptitude",
          title: "Number System",
          difficulty: "easy",
          estimated_minutes: 35,
          sort_order: 1,
        },
        {
          id: "t-2",
          roadmap_id: "rm-apt-1",
          slug: "simplification",
          category: "Quantitative Aptitude",
          title: "Simplification",
          difficulty: "easy",
          estimated_minutes: 30,
          sort_order: 2,
        },
        {
          id: "t-3",
          roadmap_id: "rm-apt-1",
          slug: "number-series",
          category: "Logical Reasoning",
          title: "Number Series",
          difficulty: "easy",
          estimated_minutes: 30,
          sort_order: 11,
        },
      ];

      const questions = [
        {
          id: "q-1",
          slug: "q-ns",
          title: "NS MCQ",
          prompt: "Find remainder",
          domain: "aptitude",
          difficulty: "easy",
          is_published: true,
          roadmap_item_id: "t-1",
          options: { category: "Quantitative Aptitude", choices: [{ id: "a", text: "1" }] },
        },
        {
          id: "q-2",
          slug: "q-simp",
          title: "Simp MCQ",
          prompt: "Simplify",
          domain: "aptitude",
          difficulty: "easy",
          is_published: true,
          roadmap_item_id: "t-2",
          options: { category: "Quantitative Aptitude", choices: [{ id: "a", text: "2" }] },
        },
      ];

      // Student solved q-1 cleanly even before explicit student_roadmap_progress exists
      const dashboard = buildAptitudeDashboard({
        questions,
        attempts: [
          { id: "att-1", question_id: "q-1", status: "solved", is_correct: true, score: 100 },
        ],
        bookmarks: [{ target_type: "roadmap_item", roadmap_item_id: "t-2" }],
        roadmap,
        roadmapItems,
        roadmapProgress: [
          {
            roadmap_item_id: "t-2",
            status: "completed",
            notes: serializeAptitudeTopicProgressNotes({
              learningCompleted: true,
              completedChecklist: ["simp-bodmas", "simp-id"],
            }),
          },
        ],
      });

      const nsTopic = dashboard.roadmapSummary.topics.find((t) => t.slug === "number-system");
      const simpTopic = dashboard.roadmapSummary.topics.find((t) => t.slug === "simplification");
      const seriesTopic = dashboard.roadmapSummary.topics.find((t) => t.slug === "number-series");

      // Desync fixed: solved question updates topic from not_started -> in_progress
      expect(nsTopic.status).toBe("in_progress");
      expect(nsTopic.solvedCount).toBe(1);
      expect(simpTopic.status).toBe("completed");
      expect(simpTopic.isBookmarked).toBe(true);
      expect(seriesTopic.status).toBe("not_started");

      // Module 1 has 1 of 2 topics completed (50%), overall has 1 of 3 completed (33%)
      const quantModule = dashboard.roadmapSummary.categories.find(
        (c) => c.title === "Quantitative Aptitude"
      );
      expect(quantModule.completedTopics).toBe(1);
      expect(quantModule.totalTopics).toBe(2);
      expect(quantModule.completionPercentage).toBe(50);
      expect(dashboard.roadmapSummary.completedTopics).toBe(1);
      expect(dashboard.roadmapSummary.inProgressTopics).toBe(1);
      expect(dashboard.roadmapSummary.completionPercentage).toBe(33);
    });

    it("persists structured checklist notes safely per authenticated user and never auto-completes from opening", async () => {
      expect(resolveAptitudeTopicStatus({ rawStatus: null, attemptedCount: 0 })).toBe(
        "not_started"
      );
      expect(
        resolveAptitudeTopicStatus({
          learningCompleted: true,
          attemptedCount: 0,
          solvedCount: 0,
          questionCount: 1,
        })
      ).toBe("in_progress");

      const parsed = parseAptitudeTopicProgressNotes("Legacy plain text note");
      expect(parsed).toEqual({
        learningCompleted: false,
        completedChecklist: [],
        note: "Legacy plain text note",
      });

      tableQueue.student_roadmap_progress = [
        { data: null, error: null },
        {
          data: {
            id: "prog-1",
            user_id: "u-1",
            roadmap_item_id: "t-1",
            status: "in_progress",
            notes: "{}",
          },
          error: null,
        },
      ];

      await saveAptitudeTopicChecklistProgress("u-1", {
        roadmapId: "rm-1",
        roadmapItemId: "t-1",
        learningCompleted: false,
        completedChecklist: ["ns-types"],
        questionCount: 1,
      });

      expect(captures.student_roadmap_progress.inserts[0]).toMatchObject({
        user_id: "u-1",
        roadmap_id: "rm-1",
        roadmap_item_id: "t-1",
        status: "in_progress",
      });
      const storedNotes = JSON.parse(captures.student_roadmap_progress.inserts[0].notes);
      expect(storedNotes.completedChecklist).toEqual(["ns-types"]);
      expect(storedNotes.learningCompleted).toBe(false);
    });

    it("hydrates curated external resources and checklist inside buildAptitudeTopicWorkspace across all 22 topics", () => {
      const slugs = Object.keys(APTITUDE_TOPIC_CURRICULUM);
      expect(slugs).toHaveLength(22);
      for (const slug of slugs) {
        const entry = APTITUDE_TOPIC_CURRICULUM[slug];
        expect(entry.checklistItems.length).toBeGreaterThanOrEqual(3);
        const categories = new Set(entry.resources.map((r) => r.category));
        expect(categories.has("video")).toBe(true);
        expect(categories.has("conceptual")).toBe(true);
        expect(categories.has("practice")).toBe(true);
        expect(categories.has("reference")).toBe(true);
        for (const r of entry.resources) {
          expect(r.url).toMatch(/^https:\/\//);
        }
      }

      const ws = buildAptitudeTopicWorkspace({
        topic: {
          id: "t-1",
          roadmap_id: "rm-1",
          slug: "number-system",
          category: "Quantitative Aptitude",
          title: "Number System",
          description: "Divisibility and cyclicity.",
          learning_objectives: ["Master divisibility rules"],
          learning_content: "Key Concepts: Divisibility rules.",
          difficulty: "easy",
          estimated_minutes: 35,
          sort_order: 1,
        },
        allTopics: [
          { id: "t-1", slug: "number-system", title: "Number System", sort_order: 1 },
          { id: "t-2", slug: "simplification", title: "Simplification", sort_order: 2 },
        ],
        roadmap: { id: "rm-1", is_published: true },
        progressRow: {
          status: "in_progress",
          notes: serializeAptitudeTopicProgressNotes({
            learningCompleted: true,
            completedChecklist: ["ns-types", "ns-div"],
          }),
        },
      });

      expect(ws.topic.resources.length).toBeGreaterThanOrEqual(4);
      expect(ws.topic.completedChecklist).toEqual(["ns-types", "ns-div"]);
      expect(ws.topic.learningCompleted).toBe(true);
      expect(ws.progressStats.checklistDoneCount).toBe(2);
      expect(ws.nextTopic.slug).toBe("simplification");
    });
  });
});
