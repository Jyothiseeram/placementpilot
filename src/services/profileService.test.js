import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetSupabaseClient,
  setSupabaseClient,
} from "../shared/supabaseRegistry.js";
import {
  computeProfileCompletion,
  fetchStudentProfileBundle,
  fetchStudentTechnicalSkills,
  removeStudentTechnicalSkill,
  saveStudentOnboarding,
  saveStudentTechnicalSkill,
  updateStudentProfileDetails,
  upsertStudentPreferences,
} from "./profileService.js";

function makeTableChain(result, capture) {
  const chain = {
    select: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    order: vi.fn(() => chain),
    update: vi.fn((payload) => {
      if (capture) capture.updatePayload = payload;
      return chain;
    }),
    insert: vi.fn((payload) => {
      if (capture) capture.insertPayload = payload;
      return chain;
    }),
    upsert: vi.fn((payload) => {
      if (capture) capture.upsertPayload = payload;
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

describe("profileService", () => {
  let mockClient;
  let tableResults;
  let captures;

  beforeEach(() => {
    captures = { profiles: {}, student_preferences: {} };
    tableResults = {
      profiles: {
        data: {
          id: "u-1",
          full_name: "Aarav Verma",
          college_name: "NIT Test",
          graduation_year: 2027,
          branch: "Computer Science & Engineering",
          avatar_url: null,
          role: "student",
          is_active: true,
        },
        error: null,
      },
      student_preferences: {
        data: {
          user_id: "u-1",
          target_role: "Software Engineer",
          target_graduation_month: 5,
          preferred_domains: ["coding", "technical"],
          daily_study_minutes: 90,
          onboarding_completed: true,
        },
        error: null,
      },
    };

    mockClient = {
      auth: {
        getSession: vi.fn().mockResolvedValue({
          data: { session: { user: { id: "u-1", email: "a@example.edu" } } },
          error: null,
        }),
      },
      from: vi.fn((table) => makeTableChain(tableResults[table], captures[table])),
    };

    setSupabaseClient(mockClient);
  });

  afterEach(() => {
    resetSupabaseClient();
    vi.restoreAllMocks();
  });

  it("rejects unauthenticated or mismatched user requests", async () => {
    mockClient.auth.getSession.mockResolvedValueOnce({
      data: { session: null },
      error: null,
    });
    await expect(fetchStudentProfileBundle("u-1")).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });

    await expect(fetchStudentProfileBundle("u-other")).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });

    await expect(
      upsertStudentPreferences("u-other", { dailyStudyMinutes: 60 })
    ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
  });

  it("loads authenticated profile and preferences bundle and surfaces preferences errors", async () => {
    const bundle = await fetchStudentProfileBundle("u-1");
    expect(bundle.profile.full_name).toBe("Aarav Verma");
    expect(bundle.preferences.target_role).toBe("Software Engineer");

    tableResults.student_preferences = {
      data: null,
      error: { message: "Database timeout", code: "500" },
    };
    await expect(fetchStudentProfileBundle("u-1")).rejects.toMatchObject({
      message: "Database timeout",
    });
  });

  it("updates mutable profile columns only and strips/never sends privileged fields", async () => {
    await updateStudentProfileDetails("u-1", {
      fullName: "  Aarav Sharma ",
      collegeName: " NIT Surathkal ",
      branch: "Information Technology",
      graduationYear: "2028",
      avatarUrl: "https://example.edu/avatar.png",
      role: "admin",
      is_active: false,
    });

    expect(captures.profiles.updatePayload).toEqual({
      full_name: "Aarav Sharma",
      college_name: "NIT Surathkal",
      branch: "Information Technology",
      graduation_year: 2028,
      avatar_url: "https://example.edu/avatar.png",
    });
    expect(captures.profiles.updatePayload.role).toBeUndefined();
    expect(captures.profiles.updatePayload.is_active).toBeUndefined();
  });

  it("validates and upserts student preferences scoped to session user_id", async () => {
    await expect(
      upsertStudentPreferences("u-1", { dailyStudyMinutes: 999 })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    const saved = await upsertStudentPreferences("u-1", {
      targetRole: " Backend Engineer ",
      targetGraduationMonth: "6",
      preferredDomains: ["coding", "coding", "hr"],
      dailyStudyMinutes: "120",
      onboardingCompleted: true,
    });

    expect(captures.student_preferences.upsertPayload).toEqual({
      user_id: "u-1",
      target_role: "Backend Engineer",
      target_graduation_month: 6,
      preferred_domains: ["coding", "hr"],
      daily_study_minutes: 120,
      onboarding_completed: true,
    });
    expect(saved.target_role).toBe("Software Engineer");
  });

  it("completes onboarding by updating profile and marking onboarding_completed true", async () => {
    const result = await saveStudentOnboarding("u-1", {
      profileValues: { fullName: "Aarav Verma", graduationYear: "2027" },
      preferenceValues: {
        targetRole: "SDE",
        preferredDomains: ["coding"],
        dailyStudyMinutes: 60,
      },
    });

    expect(captures.student_preferences.upsertPayload.onboarding_completed).toBe(
      true
    );
    expect(result.profile.full_name).toBe("Aarav Verma");
    expect(result.preferences.onboarding_completed).toBe(true);
  });

  it("computes profile completion and manages technical skills scoped to user_id", async () => {
    const emptyCompletion = computeProfileCompletion({
      profile: { full_name: "Aarav" },
      preferences: null,
      studentSkills: [],
    });
    expect(emptyCompletion.percentage).toBe(20);
    expect(emptyCompletion.completedCount).toBe(1);

    const fullCompletion = computeProfileCompletion({
      profile: {
        full_name: "Aarav",
        college_name: "NIT",
        branch: "CSE",
        graduation_year: 2027,
      },
      preferences: {
        target_role: "SDE",
        preferred_domains: ["coding"],
      },
      studentSkills: [{ id: "sp-1", global_status: "covered" }],
    });
    expect(fullCompletion.percentage).toBe(100);

    captures.student_skill_progress = {};
    tableResults.canonical_skills = {
      data: [{ id: "cs-1", slug: "python", name: "Python", category: "programming" }],
      error: null,
    };
    tableResults.student_skill_progress = {
      data: [
        {
          id: "sp-1",
          user_id: "u-1",
          canonical_skill_id: "cs-1",
          global_status: "covered",
          evidence_score: 80,
          evidence_summary: { selfDeclared: true },
        },
      ],
      error: null,
    };

    const skillsBundle = await fetchStudentTechnicalSkills("u-1");
    expect(skillsBundle.catalog).toHaveLength(1);
    expect(skillsBundle.skills[0].skillName).toBe("Python");

    tableResults.student_skill_progress = { data: null, error: null };
    await saveStudentTechnicalSkill("u-1", {
      canonicalSkillId: "cs-1",
      globalStatus: "covered",
    });
    expect(captures.student_skill_progress.insertPayload).toMatchObject({
      user_id: "u-1",
      canonical_skill_id: "cs-1",
      global_status: "covered",
    });

    await removeStudentTechnicalSkill("u-1", { progressId: "sp-1" });
    expect(captures.student_skill_progress.deleted).toBe(true);
  });
});
