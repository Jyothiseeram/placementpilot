import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../hooks/useAuth.js";
import * as authService from "../../shared/services/authService.js";
import * as profileService from "../../services/profileService.js";
import AccountSettings from "./AccountSettings.jsx";
import StudentOnboarding from "./StudentOnboarding.jsx";
import StudentProfile from "./StudentProfile.jsx";

function renderWithAuth(ui, authOverrides = {}, initialEntries = ["/app/profile"]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const authValue = {
    session: { access_token: "tok" },
    user: { id: "u-1", email: "aarav@example.edu" },
    profile: {
      id: "u-1",
      full_name: "Aarav Verma",
      college_name: "NIT Test",
      graduation_year: 2027,
      branch: "Computer Science & Engineering",
      avatar_url: null,
      role: "student",
      is_active: true,
      created_at: "2026-12-01T10:00:00Z",
    },
    isAuthenticated: true,
    isAdmin: false,
    isEmailVerified: true,
    isRecoverySession: false,
    isLoading: false,
    isProfileLoading: false,
    sessionExpired: false,
    signOut: vi.fn().mockResolvedValue(undefined),
    refreshProfile: vi.fn().mockResolvedValue(null),
    updateProfile: vi.fn(),
    clearSessionExpired: vi.fn(),
    ...authOverrides,
  };

  return {
    authValue,
    ...render(
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={authValue}>
          <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>
    ),
  };
}

describe("Phase 8 Student Profile, Onboarding & Account Settings", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders loading skeleton, recovers from bundle error via Retry, and handles empty preferences", async () => {
    const fetchSpy = vi
      .spyOn(profileService, "fetchStudentProfileBundle")
      .mockRejectedValueOnce(new Error("Temporary Supabase outage"))
      .mockResolvedValueOnce({
        user: { id: "u-1", email: "aarav@example.edu" },
        profile: {
          id: "u-1",
          full_name: "Aarav Verma",
          college_name: null,
          graduation_year: null,
          branch: null,
          avatar_url: null,
          role: "student",
          is_active: true,
        },
        preferences: null,
      });

    renderWithAuth(<StudentProfile />);

    expect(
      screen.getByRole("status", { name: /loading student profile/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /temporary supabase outage/i
      );
    });

    fireEvent.click(
      screen.getByRole("button", { name: /retry loading profile/i })
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Aarav Verma" })
      ).toBeInTheDocument();
    });

    expect(screen.getByText("Not saved yet")).toBeInTheDocument();
    expect(screen.getByText("Onboarding Pending")).toBeInTheDocument();
    expect(screen.getByText("Student Account")).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("validates and saves academic profile and study preferences without exposing privileged edits", async () => {
    vi.spyOn(profileService, "fetchStudentProfileBundle").mockResolvedValue({
      user: { id: "u-1", email: "aarav@example.edu" },
      profile: {
        id: "u-1",
        full_name: "Aarav Verma",
        college_name: "NIT Test",
        graduation_year: 2027,
        branch: "Computer Science & Engineering",
        avatar_url: null,
        role: "student",
        is_active: true,
      },
      preferences: null,
    });

    const saveProfileSpy = vi
      .spyOn(profileService, "updateStudentProfileDetails")
      .mockResolvedValue({
        id: "u-1",
        full_name: "Aarav Sharma",
        college_name: "NIT Trichy",
        graduation_year: 2028,
        branch: "Information Technology",
        avatar_url: "https://example.edu/pic.png",
        role: "student",
        is_active: true,
      });

    const savePrefSpy = vi
      .spyOn(profileService, "upsertStudentPreferences")
      .mockResolvedValue({
        user_id: "u-1",
        target_role: "Backend Engineer",
        target_graduation_month: 6,
        preferred_domains: ["coding", "system-design"],
        daily_study_minutes: 90,
        onboarding_completed: true,
      });

    renderWithAuth(<StudentProfile />);

    await waitFor(() => {
      expect(
        screen.getByLabelText(/full name/i)
      ).toHaveValue("Aarav Verma");
    });

    // Validation check: empty name & unsafe avatar URL
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "   " },
    });
    fireEvent.change(screen.getByLabelText(/avatar image url/i), {
      target: { value: "javascript:alert(1)" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Profile" }));

    expect(
      await screen.findByText("Please enter your full name.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Avatar URL must start with http:// or https://.")
    ).toBeInTheDocument();
    expect(saveProfileSpy).not.toHaveBeenCalled();

    // Valid academic save
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "Aarav Sharma" },
    });
    fireEvent.change(screen.getByLabelText(/college \/ university/i), {
      target: { value: "NIT Trichy" },
    });
    fireEvent.change(screen.getByLabelText(/graduation year/i), {
      target: { value: "2028" },
    });
    fireEvent.change(screen.getByLabelText(/avatar image url/i), {
      target: { value: "https://example.edu/pic.png" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Profile" }));

    await waitFor(() => {
      expect(saveProfileSpy).toHaveBeenCalledWith("u-1", {
        fullName: "Aarav Sharma",
        collegeName: "NIT Trichy",
        branch: "Computer Science & Engineering",
        graduationYear: "2028",
        avatarUrl: "https://example.edu/pic.png",
      });
    });

    // Study preferences validation and save
    fireEvent.change(screen.getByLabelText(/daily study goal/i), {
      target: { value: "5" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Save Study Preferences" })
    );
    expect(
      await screen.findByText(/between 10 and 720 minutes/i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/target role/i), {
      target: { value: "Backend Engineer" },
    });
    fireEvent.change(screen.getByLabelText(/daily study goal/i), {
      target: { value: "90" },
    });
    fireEvent.click(screen.getByLabelText("Coding & DSA"));
    fireEvent.click(screen.getByLabelText("System Design"));
    fireEvent.click(
      screen.getByRole("button", { name: "Save Study Preferences" })
    );

    await waitFor(() => {
      expect(savePrefSpy).toHaveBeenCalledWith("u-1", {
        targetRole: "Backend Engineer",
        targetGraduationMonth: null,
        preferredDomains: ["coding", "system-design"],
        dailyStudyMinutes: 90,
        onboardingCompleted: true,
      });
    });
  });

  it("completes StudentOnboarding and navigates to /app/dashboard", async () => {
    vi.spyOn(profileService, "fetchStudentProfileBundle").mockResolvedValue({
      user: { id: "u-1", email: "aarav@example.edu" },
      profile: {
        id: "u-1",
        full_name: "Aarav Verma",
        college_name: null,
        graduation_year: null,
        branch: null,
        avatar_url: null,
        role: "student",
        is_active: true,
      },
      preferences: null,
    });

    const onboardSpy = vi
      .spyOn(profileService, "saveStudentOnboarding")
      .mockResolvedValue({
        profile: {
          id: "u-1",
          full_name: "Aarav Verma",
          college_name: "IIIT Demo",
          graduation_year: 2027,
          branch: "Computer Science & Engineering",
          role: "student",
          is_active: true,
        },
        preferences: {
          user_id: "u-1",
          target_role: "SDE",
          target_graduation_month: 5,
          preferred_domains: ["coding"],
          daily_study_minutes: 60,
          onboarding_completed: true,
        },
      });

    renderWithAuth(
      <Routes>
        <Route path="/app/onboarding" element={<StudentOnboarding />} />
        <Route path="/app/dashboard" element={<h1>Dashboard Reached</h1>} />
      </Routes>,
      {},
      ["/app/onboarding"]
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/target role/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/college \/ university/i), {
      target: { value: "IIIT Demo" },
    });
    fireEvent.change(screen.getByLabelText(/target role/i), {
      target: { value: "SDE" },
    });
    fireEvent.click(screen.getByLabelText("Coding & DSA"));
    fireEvent.click(
      screen.getByRole("button", { name: /complete setup & continue/i })
    );

    await waitFor(() => {
      expect(onboardSpy).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByRole("heading", { name: "Dashboard Reached" })
    ).toBeInTheDocument();
  });

  it("validates and submits password change on AccountSettings and handles server errors", async () => {
    const updatePwSpy = vi
      .spyOn(authService, "updatePassword")
      .mockRejectedValueOnce(new Error("Please choose a new password."))
      .mockResolvedValueOnce({ user: { id: "u-1" } });

    renderWithAuth(<AccountSettings />, {}, ["/app/settings"]);

    expect(screen.getByText("aarav@example.edu")).toBeInTheDocument();
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByText("Student")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^new password/i), {
      target: { value: "short" },
    });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: "different" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update Password" }));

    expect(
      await screen.findByText("Password must be at least 8 characters.")
    ).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^new password/i), {
      target: { value: "StrongPass#2027" },
    });
    expect(screen.getByText("Strong")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: "StrongPass#2027" },
    });

    // First attempt surfaces server error
    fireEvent.click(screen.getByRole("button", { name: "Update Password" }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /please choose a new password/i
      );
    });

    // Second attempt succeeds
    fireEvent.click(screen.getByRole("button", { name: "Update Password" }));
    await waitFor(() => {
      expect(
        screen.getByText("Your password has been updated successfully.")
      ).toBeInTheDocument();
    });
    expect(updatePwSpy).toHaveBeenCalledTimes(2);
  });

  it("displays Profile Completion milestones and allows adding and removing Technical Skills", async () => {
    vi.spyOn(profileService, "fetchStudentProfileBundle").mockResolvedValue({
      user: { id: "u-1", email: "aarav@example.edu" },
      profile: {
        id: "u-1",
        full_name: "Aarav Verma",
        college_name: "NIT Test",
        graduation_year: 2027,
        branch: "Computer Science & Engineering",
        role: "student",
        is_active: true,
      },
      preferences: {
        user_id: "u-1",
        target_role: "SDE",
        preferred_domains: ["coding"],
        daily_study_minutes: 60,
        onboarding_completed: true,
      },
    });
    vi.spyOn(profileService, "fetchStudentTechnicalSkills").mockResolvedValue({
      catalog: [
        { id: "cs-1", slug: "python", name: "Python", category: "programming" },
        { id: "cs-2", slug: "sql", name: "SQL", category: "database" },
      ],
      skills: [
        {
          id: "sp-1",
          canonical_skill_id: "cs-1",
          skillName: "Python",
          global_status: "covered",
          selfDeclared: true,
          evidence_summary: { selfDeclared: true },
        },
      ],
    });
    const saveSkillSpy = vi
      .spyOn(profileService, "saveStudentTechnicalSkill")
      .mockResolvedValue({ id: "sp-2" });
    const removeSkillSpy = vi
      .spyOn(profileService, "removeStudentTechnicalSkill")
      .mockResolvedValue({ removedId: "sp-1" });

    renderWithAuth(<StudentProfile />);

    expect(
      await screen.findByText(/profile completion \(5\/5 milestones\)/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove Python" })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/skill \/ technology/i), {
      target: { value: "cs-2" },
    });
    fireEvent.click(screen.getByRole("button", { name: /add skill/i }));

    await waitFor(() => {
      expect(saveSkillSpy).toHaveBeenCalledWith("u-1", {
        canonicalSkillId: "cs-2",
        globalStatus: "covered",
      });
    });

    fireEvent.click(screen.getByRole("button", { name: "Remove Python" }));
    await waitFor(() => {
      expect(removeSkillSpy).toHaveBeenCalledWith("u-1", {
        progressId: "sp-1",
      });
    });
  });

  it("blocks unsafe avatar URLs and falls back to initials on image error in ProfileSummaryCard", async () => {
    vi.spyOn(profileService, "fetchStudentProfileBundle")
      .mockResolvedValueOnce({
        user: { id: "u-1", email: "aarav@example.edu" },
        profile: {
          id: "u-1",
          full_name: "Aarav Verma",
          avatar_url: "javascript:alert(1)",
          role: "student",
          is_active: true,
        },
        preferences: null,
      })
      .mockResolvedValueOnce({
        user: { id: "u-1", email: "aarav@example.edu" },
        profile: {
          id: "u-1",
          full_name: "Aarav Verma",
          avatar_url: "https://example.edu/broken-avatar.png",
          role: "student",
          is_active: true,
        },
        preferences: null,
      });

    const first = renderWithAuth(<StudentProfile />);
    expect(
      await screen.findByRole("heading", { name: "Aarav Verma" })
    ).toBeInTheDocument();
    expect(screen.queryByAltText("Aarav Verma")).not.toBeInTheDocument();
    expect(screen.getAllByText("AV").length).toBeGreaterThanOrEqual(1);
    first.unmount();

    renderWithAuth(<StudentProfile />);
    const img = await screen.findByAltText("Aarav Verma");
    expect(img).toHaveAttribute("src", "https://example.edu/broken-avatar.png");
    fireEvent.error(img);
    expect(screen.queryByAltText("Aarav Verma")).not.toBeInTheDocument();
    expect(screen.getAllByText("AV").length).toBeGreaterThanOrEqual(1);
  });
});
