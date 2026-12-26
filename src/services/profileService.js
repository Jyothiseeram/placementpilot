import { DOMAINS } from "../shared/constants/domains.js";
import { AppError, toAppError } from "../shared/errors.js";
import {
  fetchProfile,
  updateProfile as updateAuthProfile,
} from "../shared/services/authService.js";
import { getSupabase } from "../shared/supabaseRegistry.js";
import {
  validatePreferencesFields,
  validateProfileFields,
} from "../shared/utils/validators.js";

const PREFERENCES_COLUMNS =
  "user_id, target_role, target_graduation_month, preferred_domains, daily_study_minutes, onboarding_completed, created_at, updated_at";

const ALLOWED_DOMAINS = new Set(DOMAINS.map((domain) => domain.id));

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
    throw new AppError("Authentication required to manage your profile.", {
      code: "UNAUTHENTICATED",
      status: 401,
    });
  }

  return { supabase, user };
}

function normalizePreferencesPayload(userId, input = {}) {
  const targetRole =
    typeof input.targetRole === "string" && input.targetRole.trim()
      ? input.targetRole.trim()
      : null;

  const monthRaw = input.targetGraduationMonth;
  const targetGraduationMonth =
    monthRaw === null || monthRaw === undefined || String(monthRaw).trim() === ""
      ? null
      : Number(String(monthRaw).trim());

  const preferredDomains = Array.isArray(input.preferredDomains)
    ? [...new Set(input.preferredDomains.filter((d) => ALLOWED_DOMAINS.has(d)))]
    : [];

  const dailyStudyMinutes = Number(String(input.dailyStudyMinutes ?? 60).trim());

  const payload = {
    user_id: userId,
    target_role: targetRole,
    target_graduation_month: targetGraduationMonth,
    preferred_domains: preferredDomains,
    daily_study_minutes: dailyStudyMinutes,
  };

  if (typeof input.onboardingCompleted === "boolean") {
    payload.onboarding_completed = input.onboardingCompleted;
  }

  return payload;
}

/**
 * Loads the authenticated student's profile and preparation preferences together.
 * Never reads another student's records.
 * @param {string} [expectedUserId]
 */
export async function fetchStudentProfileBundle(expectedUserId) {
  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);

  const [profile, preferencesRes] = await Promise.all([
    fetchProfile(user.id),
    supabase
      .from("student_preferences")
      .select(PREFERENCES_COLUMNS)
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (preferencesRes.error) {
    throw toAppError(
      preferencesRes.error,
      "Unable to load your study preferences."
    );
  }

  return {
    user,
    profile: profile ?? null,
    preferences: preferencesRes.data ?? null,
  };
}

/**
 * Updates mutable columns on the authenticated student's profile.
 * Never includes privileged columns (id, role, is_active).
 * @param {string} expectedUserId
 * @param {{
 *   fullName: string,
 *   collegeName?: string | null,
 *   branch?: string | null,
 *   graduationYear?: number | string | null,
 *   avatarUrl?: string | null
 * }} values
 */
export async function updateStudentProfileDetails(expectedUserId, values = {}) {
  const { user } = await requireAuthenticatedSessionUser(expectedUserId);

  const validationErrors = validateProfileFields(values);
  const firstError = Object.values(validationErrors)[0];
  if (firstError) {
    throw new AppError(firstError, { code: "VALIDATION_ERROR", status: 400 });
  }

  return updateAuthProfile(user.id, {
    full_name: values.fullName,
    college_name: values.collegeName ?? null,
    branch: values.branch ?? null,
    graduation_year: values.graduationYear ?? null,
    avatar_url: values.avatarUrl ?? null,
  });
}

/**
 * Creates or updates the authenticated student's preparation preferences in public.student_preferences.
 * @param {string} expectedUserId
 * @param {{
 *   targetRole?: string | null,
 *   targetGraduationMonth?: number | string | null,
 *   preferredDomains?: string[],
 *   dailyStudyMinutes?: number | string,
 *   onboardingCompleted?: boolean
 * }} values
 */
export async function upsertStudentPreferences(expectedUserId, values = {}) {
  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);

  const validationErrors = validatePreferencesFields(values);
  const firstError = Object.values(validationErrors)[0];
  if (firstError) {
    throw new AppError(firstError, { code: "VALIDATION_ERROR", status: 400 });
  }

  const payload = normalizePreferencesPayload(user.id, values);

  const { data, error } = await supabase
    .from("student_preferences")
    .upsert(payload, { onConflict: "user_id" })
    .select(PREFERENCES_COLUMNS)
    .single();

  if (error) {
    throw toAppError(error, "Unable to save your study preferences.");
  }

  return data;
}

/**
 * Completes student onboarding by saving both academic profile fields and preferences
 * with onboarding_completed = true.
 * @param {string} expectedUserId
 * @param {{ profileValues: object, preferenceValues: object }} payload
 */
export async function saveStudentOnboarding(
  expectedUserId,
  { profileValues = {}, preferenceValues = {} } = {}
) {
  const { user } = await requireAuthenticatedSessionUser(expectedUserId);

  const [updatedProfile, updatedPreferences] = await Promise.all([
    updateStudentProfileDetails(user.id, profileValues),
    upsertStudentPreferences(user.id, {
      ...preferenceValues,
      onboardingCompleted: true,
    }),
  ]);

  return {
    profile: updatedProfile,
    preferences: updatedPreferences,
  };
}

/**
 * Computes honest profile completion milestones from profile, preferences, and skills rows.
 */
export function computeProfileCompletion({
  profile = null,
  preferences = null,
  studentSkills = [],
} = {}) {
  const safeSkills = Array.isArray(studentSkills) ? studentSkills : [];
  const hasSkills = safeSkills.some(
    (s) => s.global_status && s.global_status !== "not_started"
  );

  const checklist = [
    {
      key: "fullName",
      label: "Full Name",
      completed: Boolean(profile?.full_name && profile.full_name.trim()),
    },
    {
      key: "academic",
      label: "College & Branch",
      completed: Boolean(
        profile?.college_name?.trim() && profile?.branch?.trim()
      ),
    },
    {
      key: "graduationYear",
      label: "Graduation Year",
      completed: Boolean(profile?.graduation_year),
    },
    {
      key: "preferences",
      label: "Study Preferences",
      completed: Boolean(
        preferences?.target_role?.trim() &&
          Array.isArray(preferences?.preferred_domains) &&
          preferences.preferred_domains.length > 0
      ),
    },
    {
      key: "technicalSkills",
      label: "Technical Skills",
      completed: hasSkills,
    },
  ];

  const completedCount = checklist.filter((item) => item.completed).length;
  const totalCount = checklist.length;
  const percentage = Math.round((completedCount / totalCount) * 100);

  return {
    percentage,
    completedCount,
    totalCount,
    checklist,
  };
}

const VALID_PROFILE_SKILL_STATUSES = new Set([
  "in_progress",
  "covered",
]);

/**
 * Fetches canonical technical skill taxonomy and the authenticated student's skill progress rows.
 */
export async function fetchStudentTechnicalSkills(expectedUserId) {
  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);

  const [catalogRes, progressRes] = await Promise.all([
    supabase
      .from("canonical_skills")
      .select("id, slug, name, category, default_domain")
      .order("name", { ascending: true }),
    supabase
      .from("student_skill_progress")
      .select(
        "id, user_id, canonical_skill_id, global_status, evidence_score, evidence_summary, last_synced_at"
      )
      .eq("user_id", user.id)
      .order("last_synced_at", { ascending: false }),
  ]);

  if (catalogRes.error) {
    throw toAppError(catalogRes.error, "Unable to load canonical technical skills.");
  }
  if (progressRes.error) {
    throw toAppError(progressRes.error, "Unable to load your technical skills.");
  }

  const catalog = catalogRes.data ?? [];
  const catalogById = new Map(catalog.map((c) => [c.id, c]));
  const progressRows = (progressRes.data ?? []).map((row) => {
    const skillMeta = catalogById.get(row.canonical_skill_id) || null;
    return {
      ...row,
      skillName: skillMeta?.name || "Technical Skill",
      skillSlug: skillMeta?.slug || null,
      skillCategory: skillMeta?.category || "general",
      selfDeclared: Boolean(row.evidence_summary?.selfDeclared),
    };
  });

  return {
    catalog,
    skills: progressRows,
  };
}

/**
 * Saves or updates a student's self-declared technical skill in student_skill_progress,
 * strictly respecting column-level UPDATE grants on (global_status, evidence_score, evidence_summary, last_synced_at).
 */
export async function saveStudentTechnicalSkill(
  expectedUserId,
  { canonicalSkillId, globalStatus = "in_progress" } = {}
) {
  if (!canonicalSkillId) {
    throw new AppError("Please select a technical skill to add.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }
  if (!VALID_PROFILE_SKILL_STATUSES.has(globalStatus)) {
    throw new AppError("Please choose a valid skill proficiency level.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);

  const { data: existing, error: lookupError } = await supabase
    .from("student_skill_progress")
    .select("id, global_status, evidence_score, evidence_summary")
    .eq("user_id", user.id)
    .eq("canonical_skill_id", canonicalSkillId)
    .maybeSingle();

  if (lookupError) {
    throw toAppError(lookupError, "Unable to check existing skill record.");
  }

  const proficiencyLabel = globalStatus === "covered" ? "Proficient" : "Familiar";
  const nextScore = globalStatus === "covered" ? 80 : 50;
  const nowIso = new Date().toISOString();
  const nextSummary = {
    ...(existing?.evidence_summary &&
    typeof existing.evidence_summary === "object" &&
    !Array.isArray(existing.evidence_summary)
      ? existing.evidence_summary
      : {}),
    selfDeclared: true,
    proficiencyLabel,
  };

  if (existing?.id) {
    const { data, error } = await supabase
      .from("student_skill_progress")
      .update({
        global_status: globalStatus,
        evidence_score: Math.max(existing.evidence_score ?? 0, nextScore),
        evidence_summary: nextSummary,
        last_synced_at: nowIso,
      })
      .eq("id", existing.id)
      .eq("user_id", user.id)
      .select(
        "id, user_id, canonical_skill_id, global_status, evidence_score, evidence_summary, last_synced_at"
      )
      .single();

    if (error) {
      throw toAppError(error, "Unable to update technical skill.");
    }
    return data;
  }

  const { data, error } = await supabase
    .from("student_skill_progress")
    .insert({
      user_id: user.id,
      canonical_skill_id: canonicalSkillId,
      global_status: globalStatus,
      evidence_score: nextScore,
      evidence_summary: nextSummary,
      last_synced_at: nowIso,
    })
    .select(
      "id, user_id, canonical_skill_id, global_status, evidence_score, evidence_summary, last_synced_at"
    )
    .single();

  if (error) {
    throw toAppError(error, "Unable to add technical skill.");
  }

  return data;
}

/**
 * Removes a student's skill entry from public.student_skill_progress scoped to authenticated user_id.
 */
export async function removeStudentTechnicalSkill(
  expectedUserId,
  { progressId } = {}
) {
  if (!progressId) {
    throw new AppError("Missing skill identifier.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }

  const { supabase, user } = await requireAuthenticatedSessionUser(expectedUserId);

  const { error } = await supabase
    .from("student_skill_progress")
    .delete()
    .eq("id", progressId)
    .eq("user_id", user.id);

  if (error) {
    throw toAppError(error, "Unable to remove technical skill.");
  }

  return { removedId: progressId };
}
