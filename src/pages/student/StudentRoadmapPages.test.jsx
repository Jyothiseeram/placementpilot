import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../hooks/useAuth.js";
import * as roadmapService from "../../services/roadmapService.js";
import { queryKeys } from "../../shared/constants/queryKeys.js";
import StudentRoadmapDetail from "./StudentRoadmapDetail.jsx";
import StudentRoadmaps from "./StudentRoadmaps.jsx";

function renderWithQuery(ui, initialEntries = ["/app/roadmaps"]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const authValue = {
    session: { access_token: "tok" },
    user: { id: "u-1", email: "student@example.edu" },
    profile: { id: "u-1", full_name: "Student One", role: "student", is_active: true },
    isAuthenticated: true,
    isAdmin: false,
    isEmailVerified: true,
    isRecoverySession: false,
    isLoading: false,
    isProfileLoading: false,
    sessionExpired: false,
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
  };

  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={authValue}>
          <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>
    ),
  };
}

describe("Phase 9 Learning Roadmaps Pages", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders loading skeleton, error + retry recovery, and honest empty catalog on /app/roadmaps", async () => {
    const spy = vi
      .spyOn(roadmapService, "fetchPublishedRoadmapsForStudent")
      .mockRejectedValueOnce(new Error("Network offline"))
      .mockResolvedValueOnce({ roadmaps: [] });

    renderWithQuery(<StudentRoadmaps />);

    expect(
      screen.getByRole("status", { name: /loading learning roadmaps/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/network offline/i);
    });

    fireEvent.click(
      screen.getByRole("button", { name: /retry loading roadmaps/i })
    );

    expect(
      await screen.findByText("No published roadmaps available yet")
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("searches, filters, and links to roadmap details on /app/roadmaps", async () => {
    vi.spyOn(roadmapService, "fetchPublishedRoadmapsForStudent").mockResolvedValue({
      roadmaps: [
        {
          id: "rm-1",
          slug: "dsa-sde",
          title: "DSA & SDE Mastery",
          description: "Master data structures and algorithms.",
          domain: "coding",
          domainLabel: "Coding & DSA",
          targetRole: "SDE",
          difficulty: "medium",
          difficultyLabel: "Medium",
          durationWeeks: 10,
          totalItems: 4,
          completedCount: 1,
          inProgressCount: 1,
          pendingCount: 3,
          completionPercentage: 25,
          savedItemsCount: 1,
          hasStarted: true,
          isCompleted: false,
          nextItem: { id: "i-2", title: "Trees & Graphs", sortOrder: 2 },
        },
        {
          id: "rm-2",
          slug: "aptitude-sprint",
          title: "Campus Aptitude Sprint",
          description: "Quant and logical reasoning speed.",
          domain: "aptitude",
          domainLabel: "Aptitude & Reasoning",
          targetRole: null,
          difficulty: "easy",
          difficultyLabel: "Easy",
          durationWeeks: 4,
          totalItems: 2,
          completedCount: 0,
          inProgressCount: 0,
          pendingCount: 2,
          completionPercentage: 0,
          savedItemsCount: 0,
          hasStarted: false,
          isCompleted: false,
          nextItem: { id: "i-5", title: "Percentages", sortOrder: 1 },
        },
      ],
    });

    renderWithQuery(<StudentRoadmaps />);

    expect(
      await screen.findByRole("heading", { name: "DSA & SDE Mastery" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Campus Aptitude Sprint" })
    ).toBeInTheDocument();

    // Domain filter hides Aptitude card
    fireEvent.click(screen.getByRole("button", { name: "Coding & DSA" }));
    expect(screen.getByText("DSA & SDE Mastery")).toBeInTheDocument();
    expect(screen.queryByText("Campus Aptitude Sprint")).not.toBeInTheDocument();

    // Search mismatch shows filtered empty state & Reset Filters restores both
    fireEvent.change(screen.getByLabelText("Search roadmaps"), {
      target: { value: "zzzz-no-match" },
    });
    expect(
      await screen.findByText("No roadmaps match your filters")
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getAllByRole("button", { name: "Reset Filters" })[0]
    );
    expect(await screen.findByText("Campus Aptitude Sprint")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /continue learning/i })
    ).toHaveAttribute("href", "/app/roadmaps/dsa-sde");
  });

  it("handles missing/unpublished slug, updates progress, toggles bookmarks, and invalidates dashboard cache", async () => {
    const detailSpy = vi
      .spyOn(roadmapService, "fetchRoadmapDetailForStudent")
      .mockResolvedValueOnce(null)
      .mockResolvedValue({
        roadmap: {
          id: "rm-1",
          slug: "dsa-sde",
          title: "DSA Mastery",
          description: "Structured track.",
          domain: "coding",
          domainLabel: "Coding & DSA",
          difficulty: "medium",
          difficultyLabel: "Medium",
          durationWeeks: 8,
          totalItems: 2,
          completedCount: 1,
          inProgressCount: 0,
          pendingCount: 1,
          completionPercentage: 50,
          savedItemsCount: 0,
          isCompleted: false,
        },
        milestones: [
          {
            id: "i-1",
            roadmapId: "rm-1",
            stepNumber: 1,
            sortOrder: 1,
            title: "Arrays & Hashing",
            description: "Foundational array techniques.",
            domain: "coding",
            domainLabel: "Coding & DSA",
            difficulty: "easy",
            difficultyLabel: "Easy",
            estimatedMinutes: 45,
            resourceUrl: "https://example.edu/arrays",
            status: "completed",
            completedAt: "2026-12-16T10:00:00Z",
            isBookmarked: false,
          },
          {
            id: "i-2",
            roadmapId: "rm-1",
            stepNumber: 2,
            sortOrder: 2,
            title: "Trees & Graphs",
            description: "BFS/DFS traversal patterns.",
            domain: "coding",
            domainLabel: "Coding & DSA",
            difficulty: "medium",
            difficultyLabel: "Medium",
            estimatedMinutes: 60,
            resourceUrl: null,
            status: "not_started",
            completedAt: null,
            isBookmarked: false,
          },
        ],
        nextRecommendedItem: {
          id: "i-2",
          stepNumber: 2,
          title: "Trees & Graphs",
        },
      });

    const missing = renderWithQuery(
      <Routes>
        <Route path="/app/roadmaps/:slug" element={<StudentRoadmapDetail />} />
      </Routes>,
      ["/app/roadmaps/missing-slug"]
    );
    expect(await screen.findByText("Roadmap not found")).toBeInTheDocument();
    missing.unmount();

    const progressSpy = vi
      .spyOn(roadmapService, "updateRoadmapItemProgress")
      .mockResolvedValue({ id: "p-2", status: "completed" });
    const bookmarkSpy = vi
      .spyOn(roadmapService, "toggleRoadmapItemBookmark")
      .mockResolvedValue({ bookmarked: true, bookmark: { id: "b-1" } });

    const { queryClient } = renderWithQuery(
      <Routes>
        <Route path="/app/roadmaps/:slug" element={<StudentRoadmapDetail />} />
      </Routes>,
      ["/app/roadmaps/dsa-sde"]
    );
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    expect(
      await screen.findByRole("heading", { name: "DSA Mastery" })
    ).toBeInTheDocument();
    expect(screen.getByText(/step 2: trees & graphs/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /open resource/i })
    ).toHaveAttribute("href", "https://example.edu/arrays");

    // Toggle completion on milestone 2
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /mark trees & graphs as completed/i,
      })
    );

    await waitFor(() => {
      expect(progressSpy).toHaveBeenCalledWith("u-1", {
        roadmapId: "rm-1",
        roadmapItemId: "i-2",
        status: "completed",
      });
    });

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: queryKeys.dashboard.summary("u-1"),
      });
    });

    // Bookmark milestone 2
    const saveButtons = screen.getAllByRole("button", { name: "Save" });
    fireEvent.click(saveButtons[1]);
    await waitFor(() => {
      expect(bookmarkSpy).toHaveBeenCalledWith("u-1", {
        roadmapItemId: "i-2",
      });
    });
    expect(detailSpy).toHaveBeenCalled();
  });
});
