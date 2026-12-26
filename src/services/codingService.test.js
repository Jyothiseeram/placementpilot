import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DSA_100_PROBLEMS,
  DSA_COLLECTION_META,
  validateDsa100Dataset,
} from "../data/dsa100Problems.js";
import {
  resetSupabaseClient,
  setSupabaseClient,
} from "../shared/supabaseRegistry.js";
import {
  buildCodingDashboard,
  buildCodingProblemWorkspace,
  EXECUTION_UNAVAILABLE_MESSAGE,
  extractCodingProblemDetails,
  fetchCodingDashboardData,
  fetchCodingProblemBySlug,
  parseCodingAttemptAnswer,
  requestCodeExecution,
  saveCodingAttemptDraft,
  saveDsaTrackerProgress,
  serializeCodingAttemptAnswer,
  toggleCodingBookmark,
} from "./codingService.js";

function makeChain(result, capture) {
  const chain = {
    select: vi.fn(() => chain),
    eq: vi.fn((col, val) => {
      if (capture) capture.eqs.push([col, val]);
      return chain;
    }),
    order: vi.fn(() => chain),
    insert: vi.fn((payload) => {
      if (capture) capture.inserts.push(payload);
      return chain;
    }),
    upsert: vi.fn((payload) => {
      if (capture) {
        if (!capture.upserts) capture.upserts = [];
        capture.upserts.push(payload);
      }
      return chain;
    }),
    delete: vi.fn(() => {
      if (capture) capture.deleted = true;
      return chain;
    }),
    maybeSingle: vi.fn(() => Promise.resolve(result)),
    single: vi.fn(() => Promise.resolve(result)),
    then: (onFulfilled, onRejected) =>
      Promise.resolve(result).then(onFulfilled, onRejected),
  };
  return chain;
}

describe("codingService", () => {
  afterEach(() => {
    resetSupabaseClient();
    vi.restoreAllMocks();
  });

  it("extracts coding problem metadata safely and strips hidden test examples", () => {
    expect(
      extractCodingProblemDetails({ id: "q-draft", domain: "coding", is_published: false })
    ).toBeNull();
    expect(
      extractCodingProblemDetails({ id: "q-apt", domain: "aptitude", is_published: true })
    ).toBeNull();

    const parsed = extractCodingProblemDetails({
      id: "q-1",
      slug: "two-sum",
      title: "Two Sum",
      prompt: "Find two indices that sum to target.",
      domain: "coding",
      difficulty: "easy",
      company_tag: "Arrays",
      is_published: true,
      options: {
        input_format: "Array of integers and target",
        output_format: "Two indices",
        constraints: ["2 <= nums.length <= 10^4"],
        topic_tags: ["Hash Map", "Arrays"],
        examples: [
          { input: "nums=[2,7], target=9", output: "[0,1]", explanation: "2+7=9" },
          { input: "secret", output: "secret", hidden: true },
        ],
        hidden_test_cases: [{ input: "secret2", output: "secret2" }],
      },
    });

    expect(parsed.examples).toHaveLength(1);
    expect(parsed.examples[0].input).toBe("nums=[2,7], target=9");
    expect(parsed.topicTags).toEqual(["Hash Map", "Arrays"]);
    expect(parsed.hidden_test_cases).toBeUndefined();
  });

  it("computes coding dashboard statistics accurately without treating drafts as solved", () => {
    const dashboard = buildCodingDashboard({
      questions: [
        {
          id: "q-1",
          slug: "two-sum",
          title: "Two Sum",
          prompt: "Prompt 1",
          domain: "coding",
          difficulty: "easy",
          company_tag: "Arrays",
          is_published: true,
        },
        {
          id: "q-2",
          slug: "lru-cache",
          title: "LRU Cache",
          prompt: "Prompt 2",
          domain: "coding",
          difficulty: "medium",
          company_tag: "Design",
          is_published: true,
        },
        {
          id: "q-apt",
          slug: "percent",
          title: "Percent",
          prompt: "Aptitude",
          domain: "aptitude",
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
          submitted_answer: serializeCodingAttemptAnswer({
            language: "python",
            code: "print(1)",
          }),
          updated_at: "2026-12-17T08:00:00Z",
        },
        {
          id: "a-2",
          question_id: "q-2",
          status: "attempted",
          score: null,
          submitted_answer: serializeCodingAttemptAnswer({
            language: "javascript",
            code: "function solve() {}",
          }),
          updated_at: "2026-12-17T09:00:00Z",
        },
        {
          id: "a-apt",
          question_id: "q-apt",
          status: "solved",
          score: 100,
        },
      ],
    });

    expect(dashboard.stats).toEqual({
      publishedCount: 2,
      solvedCount: 1,
      attemptedCount: 1,
      easySolved: 1,
      mediumSolved: 0,
      hardSolved: 0,
      totalSubmissions: 2,
    });
    expect(dashboard.availableTopics).toEqual(["Arrays", "Design"]);
    expect(dashboard.problems[0]).toMatchObject({
      slug: "two-sum",
      solved: true,
      status: "solved",
      latestLanguage: "python",
    });
    expect(dashboard.problems[1]).toMatchObject({
      slug: "lru-cache",
      solved: false,
      status: "attempted",
      latestLanguage: "javascript",
    });
  });

  it("serializes and parses submitted_answer safely and builds workspace history", () => {
    const serialized = serializeCodingAttemptAnswer({
      language: "cpp",
      code: "int main() { return 0; }",
    });
    expect(parseCodingAttemptAnswer(serialized)).toEqual({
      language: "cpp",
      code: "int main() { return 0; }",
    });
    expect(parseCodingAttemptAnswer("plain code text")).toEqual({
      language: null,
      code: "plain code text",
    });

    const ws = buildCodingProblemWorkspace({
      question: {
        id: "q-1",
        slug: "two-sum",
        title: "Two Sum",
        prompt: "Solve two sum",
        domain: "coding",
        difficulty: "easy",
        is_published: true,
      },
      attempts: [
        {
          id: "a-1",
          question_id: "q-1",
          status: "attempted",
          score: null,
          submitted_answer: serialized,
          updated_at: "2026-12-17T10:00:00Z",
        },
      ],
    });

    expect(ws.isSolved).toBe(false);
    expect(ws.executionProvider.isConfigured).toBe(false);
    expect(ws.latestDraft.language).toBe("cpp");
    expect(ws.submissionHistory[0].verdictLabel).toBe(
      "Draft Saved (Not Executed)"
    );
  });

  describe("Supabase queries, draft saving, and security checks", () => {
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
        from: vi.fn((table) => {
          if (!captures[table]) {
            captures[table] = { eqs: [], inserts: [] };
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

    it("rejects mismatched user IDs, unauthenticated calls, and execution attempts", async () => {
      await expect(fetchCodingDashboardData("u-other")).rejects.toMatchObject({
        code: "UNAUTHENTICATED",
      });
      await expect(
        saveCodingAttemptDraft("u-other", {
          questionId: "q-1",
          language: "python",
          code: "x = 1",
        })
      ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
      await expect(requestCodeExecution("u-1")).rejects.toMatchObject({
        code: "EXECUTION_PROVIDER_NOT_CONFIGURED",
        message: EXECUTION_UNAVAILABLE_MESSAGE,
      });
    });

    it("filters coding questions by domain=coding & is_published=true and scopes attempts to user_id", async () => {
      tableQueue.questions = [{ data: [], error: null }];
      tableQueue.practice_attempts = [{ data: [], error: null }];

      const res = await fetchCodingDashboardData("u-1");
      expect(res.problems).toEqual([]);
      expect(captures.questions.eqs).toContainEqual(["domain", "coding"]);
      expect(captures.questions.eqs).toContainEqual(["is_published", true]);
      expect(captures.practice_attempts.eqs).toContainEqual(["user_id", "u-1"]);

      tableQueue.questions = [{ data: null, error: null }];
      expect(await fetchCodingProblemBySlug("u-1", "missing")).toBeNull();
    });

    it("persists draft attempts strictly with status='attempted' and score=null", async () => {
      await expect(
        saveCodingAttemptDraft("u-1", {
          questionId: "q-1",
          language: "ruby",
          code: "puts 1",
        })
      ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

      tableQueue.practice_attempts = [
        { data: { id: "a-1", status: "attempted", score: null }, error: null },
      ];

      const saved = await saveCodingAttemptDraft("u-1", {
        questionId: "q-1",
        language: "python",
        code: "def solve():\n  return 42",
      });

      expect(saved.status).toBe("attempted");
      expect(captures.practice_attempts.inserts[0]).toMatchObject({
        user_id: "u-1",
        question_id: "q-1",
        status: "attempted",
        score: null,
      });
    });

    it("validates 100 DSA dataset invariants (100 total, 57 Easy, 43 Medium, exact URLs & serials)", () => {
      const validation = validateDsa100Dataset(DSA_100_PROBLEMS);
      expect(validation).toEqual({
        valid: true,
        total: 100,
        easyCount: 57,
        mediumCount: 43,
        errors: [],
      });

      const mockQuestions = DSA_100_PROBLEMS.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        prompt: "Tracker prompt",
        domain: "coding",
        difficulty: p.difficulty,
        company_tag: "100 DSA Problems",
        collection_slug: DSA_COLLECTION_META.slug,
        serial_number: p.serialNumber,
        topic_pattern: p.topicPattern,
        external_url: p.externalUrl,
        options: {
          collection: DSA_COLLECTION_META.slug,
          serialNumber: p.serialNumber,
          topics: [p.topicPattern],
          externalUrl: p.externalUrl,
          isExternalTracker: true,
        },
        is_published: true,
      }));

      const dashboard = buildCodingDashboard({
        questions: mockQuestions,
        attempts: [],
        bookmarks: [{ target_type: "question", question_id: mockQuestions[0].id }],
        dsaProgress: [
          {
            question_id: mockQuestions[0].id,
            tracker_status: "solved",
            attempt_date: "2026-12-24",
            personal_notes: "Solved via hash map",
          },
          {
            question_id: mockQuestions[1].id,
            tracker_status: "in_progress",
            attempt_date: "2026-12-24",
            personal_notes: "",
          },
          {
            question_id: mockQuestions[2].id,
            tracker_status: "review",
            attempt_date: "2026-12-24",
            personal_notes: "Revisit Boyer-Moore",
          },
        ],
      });

      expect(dashboard.dsaCollection.stats).toEqual({
        total: 100,
        solved: 1,
        inProgress: 1,
        review: 1,
        notStarted: 97,
        attempted: 3,
        bookmarked: 1,
        completionPercentage: 1,
      });
      expect(dashboard.dsaCollection.difficultyAnalytics.easy.total).toBe(57);
      expect(dashboard.dsaCollection.difficultyAnalytics.medium.total).toBe(43);
      expect(
        dashboard.dsaCollection.topicAnalytics.some(
          (t) => t.topicPattern === "Arrays / Hashing"
        )
      ).toBe(true);
    });

    it("saveDsaTrackerProgress never marks solved on external open and preserves status/notes/date", async () => {
      tableQueue.dsa_problem_progress = [
        { data: null, error: null },
        {
          data: {
            id: "dp-1",
            user_id: "u-1",
            question_id: "q-dsa-1",
            tracker_status: "not_started",
            opened_at: "2026-12-24T12:00:00Z",
          },
          error: null,
        },
      ];

      await saveDsaTrackerProgress("u-1", {
        questionId: "q-dsa-1",
        markOpened: true,
      });

      expect(captures.dsa_problem_progress.upserts[0]).toMatchObject({
        user_id: "u-1",
        question_id: "q-dsa-1",
        tracker_status: "not_started",
      });
      expect(captures.dsa_problem_progress.upserts[0].opened_at).toBeTruthy();

      tableQueue.dsa_problem_progress = [
        {
          data: {
            id: "dp-1",
            user_id: "u-1",
            question_id: "q-dsa-1",
            tracker_status: "not_started",
            attempt_date: null,
            personal_notes: "",
            opened_at: "2026-12-24T12:00:00Z",
          },
          error: null,
        },
        {
          data: {
            id: "dp-1",
            user_id: "u-1",
            question_id: "q-dsa-1",
            tracker_status: "solved",
            attempt_date: "2026-12-24",
            personal_notes: "O(n) optimal solution",
          },
          error: null,
        },
      ];

      const updated = await saveDsaTrackerProgress("u-1", {
        questionId: "q-dsa-1",
        trackerStatus: "solved",
        attemptDate: "2026-12-24",
        personalNotes: "O(n) optimal solution",
      });

      expect(updated.tracker_status).toBe("solved");
      expect(captures.dsa_problem_progress.upserts[1]).toMatchObject({
        tracker_status: "solved",
        attempt_date: "2026-12-24",
        personal_notes: "O(n) optimal solution",
      });
    });

    it("toggleCodingBookmark toggles bookmark rows scoped to the authenticated user", async () => {
      tableQueue.bookmarks = [
        { data: null, error: null },
        { data: { id: "bm-1" }, error: null },
      ];
      const added = await toggleCodingBookmark("u-1", { questionId: "q-dsa-1" });
      expect(added).toEqual({ isBookmarked: true });
      expect(captures.bookmarks.inserts[0]).toMatchObject({
        user_id: "u-1",
        target_type: "question",
        question_id: "q-dsa-1",
      });

      tableQueue.bookmarks = [
        { data: { id: "bm-1" }, error: null },
        { data: null, error: null },
      ];
      const removed = await toggleCodingBookmark("u-1", {
        questionId: "q-dsa-1",
      });
      expect(removed).toEqual({ isBookmarked: false });
      expect(captures.bookmarks.deleted).toBe(true);
    });
  });
});
