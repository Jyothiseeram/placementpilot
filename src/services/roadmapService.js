import { DIFFICULTY_LABELS } from "../shared/constants/difficulty.js";
import { DOMAIN_LABELS } from "../shared/constants/domains.js";
import { AppError, toAppError } from "../shared/errors.js";
import { getSupabase } from "../shared/supabaseRegistry.js";
import { calculateCompletionRate } from "../shared/utils/score.js";

const VALID_PROGRESS_STATUSES = new Set([
  "not_started",
  "in_progress",
  "completed",
]);

const ROADMAP_COLUMNS =
  "id, slug, title, description, domain, target_role, difficulty, duration_weeks, item_count, is_published, created_at, updated_at";
const ITEM_COLUMNS =
  "id, roadmap_id, title, description, domain, difficulty, estimated_minutes, sort_order, resource_url, created_at, updated_at";
const PROGRESS_COLUMNS =
  "id, user_id, roadmap_id, roadmap_item_id, status, notes, completed_at, created_at, updated_at";
const BOOKMARK_COLUMNS =
  "id, user_id, target_type, question_id, roadmap_item_id, private_note, created_at, updated_at";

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
    throw new AppError("Authentication required to access learning roadmaps.", {
      code: "UNAUTHENTICATED",
      status: 401,
    });
  }

  return { supabase, user };
}

/**
 * Pure builder combining published roadmaps, ordered items, student progress, and bookmarks
 * into discovery cards with calculated percentages and next incomplete milestone.
 */
export function buildStudentRoadmapsList({
  roadmaps = [],
  roadmapItems = [],
  progressRows = [],
  bookmarks = [],
} = {}) {
  const safeRoadmaps = (Array.isArray(roadmaps) ? roadmaps : []).filter(
    (rm) => rm?.is_published !== false
  );
  const safeItems = Array.isArray(roadmapItems) ? roadmapItems : [];
  const safeProgress = Array.isArray(progressRows) ? progressRows : [];
  const safeBookmarks = Array.isArray(bookmarks) ? bookmarks : [];

  const progressByItemId = new Map(
    safeProgress.map((row) => [row.roadmap_item_id, row])
  );
  const bookmarkedItemIds = new Set(
    safeBookmarks
      .filter((bm) => bm.target_type === "roadmap_item" && bm.roadmap_item_id)
      .map((bm) => bm.roadmap_item_id)
  );

  return safeRoadmaps.map((roadmap) => {
    const items = safeItems
      .filter((item) => item.roadmap_id === roadmap.id)
      .slice()
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

    const totalItems = items.length || Number(roadmap.item_count) || 0;
    let completedCount = 0;
    let inProgressCount = 0;
    let savedItemsCount = 0;
    let firstInProgress = null;
    let firstNotStarted = null;
    let latestTimestamp = null;

    for (const item of items) {
      const prog = progressByItemId.get(item.id);
      const status = prog?.status || "not_started";

      if (status === "completed") {
        completedCount += 1;
      } else if (status === "in_progress") {
        inProgressCount += 1;
        if (!firstInProgress) {
          firstInProgress = item;
        }
      } else if (!firstNotStarted) {
        firstNotStarted = item;
      }

      if (bookmarkedItemIds.has(item.id)) {
        savedItemsCount += 1;
      }

      const ts = prog?.completed_at || prog?.updated_at || null;
      if (ts && (!latestTimestamp || new Date(ts) > new Date(latestTimestamp))) {
        latestTimestamp = ts;
      }
    }

    const pendingCount = Math.max(0, totalItems - completedCount);
    const completionPercentage = calculateCompletionRate(
      completedCount,
      totalItems
    );
    const nextItem = firstInProgress || firstNotStarted || null;

    return {
      id: roadmap.id,
      slug: roadmap.slug,
      title: roadmap.title,
      description: roadmap.description || "",
      domain: roadmap.domain,
      domainLabel: DOMAIN_LABELS[roadmap.domain] || roadmap.domain,
      targetRole: roadmap.target_role || null,
      difficulty: roadmap.difficulty,
      difficultyLabel:
        DIFFICULTY_LABELS[roadmap.difficulty] || roadmap.difficulty,
      durationWeeks: roadmap.duration_weeks ?? null,
      totalItems,
      completedCount,
      inProgressCount,
      pendingCount,
      completionPercentage,
      savedItemsCount,
      hasStarted: completedCount > 0 || inProgressCount > 0,
      isCompleted: totalItems > 0 && completedCount === totalItems,
      nextItem: nextItem
        ? {
            id: nextItem.id,
            title: nextItem.title,
            sortOrder: nextItem.sort_order,
          }
        : null,
      lastActivityAt: latestTimestamp,
    };
  });
}

/**
 * Pure builder combining a published roadmap, ordered milestones, student progress,
 * and roadmap_item bookmarks into the Roadmap Detail view model.
 */
export function buildStudentRoadmapDetail({
  roadmap,
  items = [],
  progressRows = [],
  bookmarks = [],
} = {}) {
  if (!roadmap || roadmap.is_published === false) {
    return null;
  }

  const orderedItems = (Array.isArray(items) ? items : [])
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  const progressByItemId = new Map(
    (Array.isArray(progressRows) ? progressRows : []).map((row) => [
      row.roadmap_item_id,
      row,
    ])
  );
  const bookmarkByItemId = new Map(
    (Array.isArray(bookmarks) ? bookmarks : [])
      .filter((bm) => bm.target_type === "roadmap_item" && bm.roadmap_item_id)
      .map((bm) => [bm.roadmap_item_id, bm])
  );

  let completedCount = 0;
  let inProgressCount = 0;
  let notStartedCount = 0;
  let savedItemsCount = 0;

  const milestones = orderedItems.map((item, index) => {
    const progress = progressByItemId.get(item.id) || null;
    const bookmark = bookmarkByItemId.get(item.id) || null;
    const status = progress?.status || "not_started";

    if (status === "completed") {
      completedCount += 1;
    } else if (status === "in_progress") {
      inProgressCount += 1;
    } else {
      notStartedCount += 1;
    }

    if (bookmark) {
      savedItemsCount += 1;
    }

    return {
      id: item.id,
      roadmapId: item.roadmap_id,
      stepNumber: index + 1,
      sortOrder: item.sort_order ?? index + 1,
      title: item.title,
      description: item.description || "",
      domain: item.domain,
      domainLabel: DOMAIN_LABELS[item.domain] || item.domain,
      difficulty: item.difficulty,
      difficultyLabel: DIFFICULTY_LABELS[item.difficulty] || item.difficulty,
      estimatedMinutes: item.estimated_minutes ?? null,
      resourceUrl: item.resource_url || null,
      status,
      completedAt: progress?.completed_at || null,
      updatedAt: progress?.updated_at || null,
      notes: progress?.notes || "",
      isBookmarked: Boolean(bookmark),
      bookmarkId: bookmark?.id || null,
    };
  });

  const totalItems = milestones.length || Number(roadmap.item_count) || 0;
  const nextRecommendedItem =
    milestones.find((m) => m.status === "in_progress") ||
    milestones.find((m) => m.status === "not_started") ||
    null;

  return {
    roadmap: {
      id: roadmap.id,
      slug: roadmap.slug,
      title: roadmap.title,
      description: roadmap.description || "",
      domain: roadmap.domain,
      domainLabel: DOMAIN_LABELS[roadmap.domain] || roadmap.domain,
      targetRole: roadmap.target_role || null,
      difficulty: roadmap.difficulty,
      difficultyLabel:
        DIFFICULTY_LABELS[roadmap.difficulty] || roadmap.difficulty,
      durationWeeks: roadmap.duration_weeks ?? null,
      totalItems,
      completedCount,
      inProgressCount,
      pendingCount: inProgressCount + notStartedCount,
      completionPercentage: calculateCompletionRate(completedCount, totalItems),
      savedItemsCount,
      isCompleted: totalItems > 0 && completedCount === totalItems,
    },
    milestones,
    nextRecommendedItem,
  };
}

/**
 * Fetches published roadmaps along with the authenticated student's progress and bookmarks.
 * @param {string} [expectedUserId]
 */
export async function fetchPublishedRoadmapsForStudent(expectedUserId) {
  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const [roadmapsRes, progressRes, bookmarksRes] = await Promise.all([
    supabase
      .from("roadmaps")
      .select(ROADMAP_COLUMNS)
      .eq("is_published", true)
      .order("created_at", { ascending: true }),
    supabase
      .from("student_roadmap_progress")
      .select(PROGRESS_COLUMNS)
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("bookmarks")
      .select(BOOKMARK_COLUMNS)
      .eq("user_id", userId)
      .eq("target_type", "roadmap_item"),
  ]);

  const firstError = [
    roadmapsRes.error,
    progressRes.error,
    bookmarksRes.error,
  ].filter(Boolean)[0];

  if (firstError) {
    throw toAppError(firstError, "Unable to load learning roadmaps.");
  }

  const roadmaps = roadmapsRes.data ?? [];
  let roadmapItems = [];

  if (roadmaps.length > 0) {
    const roadmapIds = roadmaps.map((rm) => rm.id);
    const itemsRes = await supabase
      .from("roadmap_items")
      .select(ITEM_COLUMNS)
      .in("roadmap_id", roadmapIds)
      .order("sort_order", { ascending: true });

    if (itemsRes.error) {
      throw toAppError(itemsRes.error, "Unable to load roadmap milestones.");
    }
    roadmapItems = itemsRes.data ?? [];
  }

  return {
    roadmaps: buildStudentRoadmapsList({
      roadmaps,
      roadmapItems,
      progressRows: progressRes.data ?? [],
      bookmarks: bookmarksRes.data ?? [],
    }),
  };
}

/**
 * Fetches a single published roadmap by slug with ordered items, progress, and bookmarks.
 * Returns null if no matching published roadmap exists.
 * @param {string} expectedUserId
 * @param {string} slug
 */
export async function fetchRoadmapDetailForStudent(expectedUserId, slug) {
  if (!slug || typeof slug !== "string") {
    return null;
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const { data: roadmap, error: roadmapError } = await supabase
    .from("roadmaps")
    .select(ROADMAP_COLUMNS)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (roadmapError) {
    throw toAppError(roadmapError, "Unable to load roadmap details.");
  }

  if (!roadmap) {
    return null;
  }

  const [itemsRes, progressRes, bookmarksRes] = await Promise.all([
    supabase
      .from("roadmap_items")
      .select(ITEM_COLUMNS)
      .eq("roadmap_id", roadmap.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("student_roadmap_progress")
      .select(PROGRESS_COLUMNS)
      .eq("user_id", userId)
      .eq("roadmap_id", roadmap.id),
    supabase
      .from("bookmarks")
      .select(BOOKMARK_COLUMNS)
      .eq("user_id", userId)
      .eq("target_type", "roadmap_item"),
  ]);

  const firstError = [
    itemsRes.error,
    progressRes.error,
    bookmarksRes.error,
  ].filter(Boolean)[0];

  if (firstError) {
    throw toAppError(firstError, "Unable to load roadmap milestones.");
  }

  return buildStudentRoadmapDetail({
    roadmap,
    items: itemsRes.data ?? [],
    progressRows: progressRes.data ?? [],
    bookmarks: bookmarksRes.data ?? [],
  });
}

/**
 * Creates or updates the authenticated student's progress row for one roadmap item.
 * Respects PostgreSQL column grants: uses UPDATE(status, notes) for existing rows and
 * INSERT for new rows rather than UPSERT.
 */
export async function updateRoadmapItemProgress(
  expectedUserId,
  { roadmapId, roadmapItemId, status, notes } = {}
) {
  if (!VALID_PROGRESS_STATUSES.has(status)) {
    throw new AppError("Invalid milestone progress status.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  if (!roadmapId || !roadmapItemId) {
    throw new AppError("Missing roadmap milestone identifiers.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const { data: existing, error: lookupError } = await supabase
    .from("student_roadmap_progress")
    .select("id")
    .eq("user_id", userId)
    .eq("roadmap_item_id", roadmapItemId)
    .maybeSingle();

  if (lookupError) {
    throw toAppError(lookupError, "Unable to verify milestone progress.");
  }

  const updateFields = { status };
  if (notes !== undefined) {
    updateFields.notes = notes;
  }

  if (existing?.id) {
    const { data, error } = await supabase
      .from("student_roadmap_progress")
      .update(updateFields)
      .eq("id", existing.id)
      .eq("user_id", userId)
      .select(PROGRESS_COLUMNS)
      .single();

    if (error) {
      throw toAppError(error, "Unable to update milestone progress.");
    }
    return data;
  }

  const insertPayload = {
    user_id: userId,
    roadmap_id: roadmapId,
    roadmap_item_id: roadmapItemId,
    ...updateFields,
  };

  const { data, error } = await supabase
    .from("student_roadmap_progress")
    .insert(insertPayload)
    .select(PROGRESS_COLUMNS)
    .single();

  if (error) {
    if (error.code === "23505") {
      const { data: retryData, error: retryError } = await supabase
        .from("student_roadmap_progress")
        .update(updateFields)
        .eq("user_id", userId)
        .eq("roadmap_item_id", roadmapItemId)
        .select(PROGRESS_COLUMNS)
        .single();

      if (retryError) {
        throw toAppError(retryError, "Unable to update milestone progress.");
      }
      return retryData;
    }
    throw toAppError(error, "Unable to save milestone progress.");
  }

  return data;
}

/**
 * Toggles a student's bookmark on a roadmap item in public.bookmarks.
 * @returns {Promise<{ bookmarked: boolean, bookmark: object | null }>}
 */
export async function toggleRoadmapItemBookmark(
  expectedUserId,
  { roadmapItemId, privateNote = null } = {}
) {
  if (!roadmapItemId) {
    throw new AppError("Missing roadmap milestone ID for bookmark.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);
  const userId = user.id;

  const { data: existing, error: lookupError } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("user_id", userId)
    .eq("target_type", "roadmap_item")
    .eq("roadmap_item_id", roadmapItemId)
    .maybeSingle();

  if (lookupError) {
    throw toAppError(lookupError, "Unable to inspect bookmark status.");
  }

  if (existing?.id) {
    const { error: deleteError } = await supabase
      .from("bookmarks")
      .delete()
      .eq("id", existing.id)
      .eq("user_id", userId);

    if (deleteError) {
      throw toAppError(deleteError, "Unable to remove bookmark.");
    }

    return { bookmarked: false, bookmark: null };
  }

  const { data, error: insertError } = await supabase
    .from("bookmarks")
    .insert({
      user_id: userId,
      target_type: "roadmap_item",
      roadmap_item_id: roadmapItemId,
      private_note: privateNote,
    })
    .select(BOOKMARK_COLUMNS)
    .single();

  if (insertError) {
    throw toAppError(insertError, "Unable to save bookmark.");
  }

  return { bookmarked: true, bookmark: data };
}
