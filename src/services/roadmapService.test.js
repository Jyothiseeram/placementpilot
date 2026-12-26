import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetSupabaseClient,
  setSupabaseClient,
} from "../shared/supabaseRegistry.js";
import {
  buildStudentRoadmapDetail,
  buildStudentRoadmapsList,
  fetchPublishedRoadmapsForStudent,
  fetchRoadmapDetailForStudent,
  toggleRoadmapItemBookmark,
  updateRoadmapItemProgress,
} from "./roadmapService.js";

function makeChain(result, capture) {
  const chain = {
    select: vi.fn(() => chain),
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

describe("roadmapService", () => {
  afterEach(() => {
    resetSupabaseClient();
    vi.restoreAllMocks();
  });

  it("filters unpublished roadmaps and computes progress, bookmarks, and next item", () => {
    const cards = buildStudentRoadmapsList({
      roadmaps: [
        {
          id: "rm-1",
          slug: "dsa-sde",
          title: "DSA Mastery",
          domain: "coding",
          difficulty: "medium",
          duration_weeks: 10,
          item_count: 3,
          is_published: true,
        },
        {
          id: "rm-draft",
          slug: "secret-draft",
          title: "Draft Track",
          domain: "coding",
          difficulty: "hard",
          is_published: false,
        },
      ],
      roadmapItems: [
        { id: "i-3", roadmap_id: "rm-1", title: "DP", sort_order: 3 },
        { id: "i-1", roadmap_id: "rm-1", title: "Arrays", sort_order: 1 },
        { id: "i-2", roadmap_id: "rm-1", title: "Trees", sort_order: 2 },
      ],
      progressRows: [
        { roadmap_item_id: "i-1", status: "completed", completed_at: "2026-12-16T10:00:00Z" },
        { roadmap_item_id: "i-3", status: "in_progress", updated_at: "2026-12-17T08:00:00Z" },
      ],
      bookmarks: [
        { id: "b-1", target_type: "roadmap_item", roadmap_item_id: "i-2" },
      ],
    });

    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({
      slug: "dsa-sde",
      totalItems: 3,
      completedCount: 1,
      inProgressCount: 1,
      pendingCount: 2,
      completionPercentage: 33,
      savedItemsCount: 1,
      hasStarted: true,
      isCompleted: false,
      nextItem: { id: "i-3", title: "DP", sortOrder: 3 },
    });
  });

  it("builds ordered roadmap detail and hides unpublished roadmaps", () => {
    expect(
      buildStudentRoadmapDetail({
        roadmap: { id: "rm-draft", is_published: false },
      })
    ).toBeNull();

    const detail = buildStudentRoadmapDetail({
      roadmap: {
        id: "rm-1",
        slug: "core-cs",
        title: "Core CS",
        domain: "technical",
        difficulty: "easy",
        is_published: true,
      },
      items: [
        { id: "i-2", roadmap_id: "rm-1", title: "OS Threads", domain: "technical", difficulty: "medium", sort_order: 2 },
        { id: "i-1", roadmap_id: "rm-1", title: "DBMS Acid", domain: "technical", difficulty: "easy", sort_order: 1 },
      ],
      progressRows: [{ roadmap_item_id: "i-1", status: "completed" }],
      bookmarks: [{ id: "b-1", target_type: "roadmap_item", roadmap_item_id: "i-2" }],
    });

    expect(detail.milestones.map((m) => m.title)).toEqual([
      "DBMS Acid",
      "OS Threads",
    ]);
    expect(detail.nextRecommendedItem.id).toBe("i-2");
    expect(detail.milestones[1].isBookmarked).toBe(true);
    expect(detail.roadmap.completionPercentage).toBe(50);
  });

  describe("Supabase queries & mutations", () => {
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
            captures[table] = { eqs: [], inserts: [], updates: [], deletes: 0 };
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

    it("rejects cross-user mismatches and unauthenticated calls", async () => {
      await expect(fetchPublishedRoadmapsForStudent("u-other")).rejects.toMatchObject({
        code: "UNAUTHENTICATED",
      });
      await expect(
        updateRoadmapItemProgress("u-other", {
          roadmapId: "rm-1",
          roadmapItemId: "i-1",
          status: "completed",
        })
      ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
      await expect(
        toggleRoadmapItemBookmark("u-other", { roadmapItemId: "i-1" })
      ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });

      mockClient.auth.getSession.mockResolvedValueOnce({
        data: { session: null },
        error: null,
      });
      await expect(
        fetchRoadmapDetailForStudent("u-1", "dsa")
      ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    });

    it("fetches published roadmaps + slug details with explicit published/user filters", async () => {
      tableQueue.roadmaps = [
        {
          data: [
            {
              id: "rm-1",
              slug: "dsa",
              title: "DSA",
              domain: "coding",
              difficulty: "easy",
              is_published: true,
            },
          ],
          error: null,
        },
      ];
      tableQueue.roadmap_items = [
        {
          data: [{ id: "i-1", roadmap_id: "rm-1", title: "Arrays", sort_order: 1 }],
          error: null,
        },
      ];
      tableQueue.student_roadmap_progress = [{ data: [], error: null }];
      tableQueue.bookmarks = [{ data: [], error: null }];

      const listRes = await fetchPublishedRoadmapsForStudent("u-1");
      expect(listRes.roadmaps).toHaveLength(1);
      expect(captures.roadmaps.eqs).toContainEqual(["is_published", true]);
      expect(captures.student_roadmap_progress.eqs).toContainEqual(["user_id", "u-1"]);

      // Missing slug returns null
      tableQueue.roadmaps = [{ data: null, error: null }];
      expect(await fetchRoadmapDetailForStudent("u-1", "nonexistent")).toBeNull();
    });

    it("inserts new progress or column-scoped updates existing progress", async () => {
      // Insert path when no existing row
      tableQueue.student_roadmap_progress = [
        { data: null, error: null },
        { data: { id: "p-1", status: "completed" }, error: null },
      ];
      const inserted = await updateRoadmapItemProgress("u-1", {
        roadmapId: "rm-1",
        roadmapItemId: "i-1",
        status: "completed",
      });
      expect(inserted.status).toBe("completed");
      expect(captures.student_roadmap_progress.inserts[0]).toEqual({
        user_id: "u-1",
        roadmap_id: "rm-1",
        roadmap_item_id: "i-1",
        status: "completed",
      });

      // Update path sends ONLY mutable columns (status) to respect column grants
      tableQueue.student_roadmap_progress = [
        { data: { id: "p-1" }, error: null },
        { data: { id: "p-1", status: "not_started" }, error: null },
      ];
      await updateRoadmapItemProgress("u-1", {
        roadmapId: "rm-1",
        roadmapItemId: "i-1",
        status: "not_started",
      });
      expect(captures.student_roadmap_progress.updates[0]).toEqual({
        status: "not_started",
      });
    });

    it("toggles roadmap_item bookmarks cleanly between insert and delete", async () => {
      // Absent -> inserts
      tableQueue.bookmarks = [
        { data: null, error: null },
        { data: { id: "b-1", roadmap_item_id: "i-1" }, error: null },
      ];
      const added = await toggleRoadmapItemBookmark("u-1", { roadmapItemId: "i-1" });
      expect(added.bookmarked).toBe(true);
      expect(captures.bookmarks.inserts[0]).toMatchObject({
        user_id: "u-1",
        target_type: "roadmap_item",
        roadmap_item_id: "i-1",
      });

      // Present -> deletes
      tableQueue.bookmarks = [
        { data: { id: "b-1" }, error: null },
        { data: null, error: null },
      ];
      const removed = await toggleRoadmapItemBookmark("u-1", { roadmapItemId: "i-1" });
      expect(removed.bookmarked).toBe(false);
      expect(captures.bookmarks.deletes).toBe(1);
    });
  });
});
