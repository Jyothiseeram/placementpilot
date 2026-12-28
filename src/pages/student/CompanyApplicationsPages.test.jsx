import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../hooks/useAuth.js";
import * as companyService from "../../services/companyApplicationsService.js";
import * as aiProvider from "../../services/aiAnalysisProvider.js";
import * as progressSyncService from "../../services/progressSyncService.js";
import CompanyApplicationDetail from "./CompanyApplicationDetail.jsx";
import CompanyApplications from "./CompanyApplications.jsx";

function renderWithQuery(ui, initialEntries = ["/app/companies"]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const authValue = {
    session: { access_token: "tok" },
    user: { id: "u-1", email: "student@example.edu" },
    profile: {
      id: "u-1",
      full_name: "Student One",
      role: "student",
      is_active: true,
    },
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

describe("Company Applications & Personalized Roadmap Pages", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders skeleton, error + retry recovery, and empty state on /app/companies", async () => {
    const spy = vi
      .spyOn(companyService, "fetchCompanyApplicationsList")
      .mockRejectedValueOnce(new Error("Supabase unreachable"))
      .mockResolvedValueOnce({
        overview: {
          totalApplications: 0,
          preparingCount: 0,
          upcomingRoundsCount: 0,
          coverageEligibleCount: 0,
          averagePreparationCoverage: 0,
        },
        applications: [],
      });

    renderWithQuery(<CompanyApplications />);

    expect(
      screen.getByRole("status", { name: /loading company applications/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/supabase unreachable/i);
    });

    fireEvent.click(
      screen.getByRole("button", { name: /retry loading applications/i })
    );

    expect(
      await screen.findByText("Your placement journey starts here.")
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Add a target company to discover its requirements and build your preparation roadmap."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /add your first application/i })
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("filters, searches, sorts accurate metrics, and deletes via overflow menu", async () => {
    vi.spyOn(companyService, "fetchCompanyApplicationsList").mockResolvedValue({
      overview: {
        totalApplications: 2,
        preparingCount: 2,
        upcomingRoundsCount: 1,
        coverageEligibleCount: 2,
        averagePreparationCoverage: 1.5,
      },
      applications: [
        {
          id: "app-1",
          companyName: "Microsoft",
          jobRole: "Software Development Engineer",
          employmentType: "full_time",
          employmentTypeLabel: "Full-Time",
          jobLocation: "Hyderabad",
          applicationDate: "2026-12-20",
          createdAt: "2026-12-20T10:00:00Z",
          updatedAt: "2026-12-21T10:00:00Z",
          applicationStatus: "applied",
          applicationStatusLabel: "Applied",
          applicationStatusVariant: "info",
          analysisStatus: "analyzed",
          requiredSkillsCount: 6,
          skillGapsCount: 3,
          roundsCount: 3,
          hasUpcomingRound: true,
          hasRoadmap: true,
          totalTopicsCount: 4,
          completedTopicsCount: 2,
          roadmapCompletionPercentage: 50,
          preparationCoverage: 3,
          preparationStatus: "in_progress",
          preparationStatusLabel: "In Progress",
          preparationStatusVariant: "info",
          isRoadmapCompleted: false,
          nextRecommendedActivity: {
            id: "t-1",
            title: "Dynamic Programming",
            learningStatus: "new",
          },
        },
        {
          id: "app-2",
          companyName: "Google",
          jobRole: "SWE Intern",
          employmentType: "internship",
          employmentTypeLabel: "Internship",
          jobLocation: null,
          applicationDate: "2026-12-21",
          createdAt: "2026-12-21T10:00:00Z",
          updatedAt: "2026-12-20T10:00:00Z",
          applicationStatus: "interested",
          applicationStatusLabel: "Interested",
          applicationStatusVariant: "neutral",
          analysisStatus: "failed",
          requiredSkillsCount: 0,
          skillGapsCount: 0,
          roundsCount: 2,
          hasUpcomingRound: false,
          hasRoadmap: false,
          totalTopicsCount: 0,
          completedTopicsCount: 0,
          roadmapCompletionPercentage: 0,
          preparationCoverage: 0,
          preparationStatus: "not_started",
          preparationStatusLabel: "Not Started",
          preparationStatusVariant: "neutral",
          isRoadmapCompleted: false,
          nextRecommendedActivity: null,
        },
      ],
    });

    const deleteSpy = vi
      .spyOn(companyService, "deleteCompanyApplication")
      .mockResolvedValue({ deleted: true });

    renderWithQuery(<CompanyApplications />);

    expect(
      await screen.findByRole("heading", { name: "Microsoft" })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Google" })).toBeInTheDocument();
    expect(screen.getByText("1.5%")).toBeInTheDocument();
    expect(screen.getByText("Across 2 eligible applications")).toBeInTheDocument();
    expect(
      screen.queryByText("Completed Roadmaps")
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/skill extraction failed/i)
    ).toBeInTheDocument();

    // Filter by status
    fireEvent.change(screen.getByLabelText("Application status"), {
      target: { value: "applied" },
    });
    expect(screen.getByRole("heading", { name: "Microsoft" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Google" })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset Filters" }));
    expect(screen.getByRole("heading", { name: "Google" })).toBeInTheDocument();

    // Filter by independent preparation status
    fireEvent.change(screen.getByLabelText("Preparation progress"), {
      target: { value: "not_started" },
    });
    expect(screen.getByRole("heading", { name: "Google" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Microsoft" })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset Filters" }));

    // Search filter
    fireEvent.change(screen.getByLabelText("Search company, role, or location"), {
      target: { value: "Google" },
    });
    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: "Microsoft" })
      ).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Reset Filters" }));
    expect(
      await screen.findByRole("heading", { name: "Microsoft" })
    ).toBeInTheDocument();

    // Verify sorting by Lowest Preparation Coverage (0% Google before 3% Microsoft)
    fireEvent.change(screen.getByLabelText("Sort by"), {
      target: { value: "progress_asc" },
    });
    const sortedHeadings = screen.getAllByRole("heading", { level: 2 });
    expect(sortedHeadings[0]).toHaveTextContent("Google");
    expect(sortedHeadings[1]).toHaveTextContent("Microsoft");

    // Delete via three-dot overflow menu + confirmation dialog
    fireEvent.click(
      screen.getByRole("button", { name: /more actions for google/i })
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(
      await screen.findByText(/delete company application/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete Application" }));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith("u-1", "app-2");
    });
  });

  it("validates Add Application dialog, blocks duplicates, and creates unique applications", async () => {
    vi.spyOn(companyService, "fetchCompanyApplicationsList").mockResolvedValue({
      overview: {
        totalApplications: 1,
        preparingCount: 1,
        upcomingRoundsCount: 0,
        coverageEligibleCount: 1,
        averagePreparationCoverage: 3,
      },
      applications: [
        {
          id: "app-1",
          companyName: "Microsoft",
          jobRole: "Software Development Engineer",
          employmentType: "full_time",
          employmentTypeLabel: "Full-Time",
          jobLocation: "Hyderabad",
          applicationDate: "2026-12-20",
          applicationStatus: "applied",
          applicationStatusLabel: "Applied",
          applicationStatusVariant: "info",
          analysisStatus: "analyzed",
          requiredSkillsCount: 6,
          skillGapsCount: 3,
          roundsCount: 3,
          hasUpcomingRound: false,
          hasRoadmap: true,
          totalTopicsCount: 4,
          completedTopicsCount: 2,
          roadmapCompletionPercentage: 50,
          preparationCoverage: 3,
          preparationStatus: "in_progress",
          preparationStatusLabel: "In Progress",
          preparationStatusVariant: "info",
          isRoadmapCompleted: false,
          nextRecommendedActivity: null,
        },
      ],
    });
    const createSpy = vi
      .spyOn(companyService, "createCompanyApplication")
      .mockResolvedValue({ id: "app-3", companyName: "Amazon" });

    renderWithQuery(<CompanyApplications />);

    expect(
      await screen.findByRole("heading", { name: "Microsoft" })
    ).toBeInTheDocument();

    // Open Add Application modal, verify sections, validation & duplicate guard
    fireEvent.click(screen.getByRole("button", { name: /add application/i }));
    expect(
      screen.getByRole("heading", { name: "Company and Position Details" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Job Description and Qualifications" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Skills and Technical Requirements" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Recruitment and Selection Process" })
    ).toBeInTheDocument();
    expect(screen.getByText(/placementpilot ai analysis/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save Application" }));
    expect(
      await screen.findByText("Company name is required.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Job title / position is required.")
    ).toBeInTheDocument();

    // Attempt duplicate of Microsoft / Software Development Engineer / full_time / Hyderabad
    fireEvent.change(screen.getByLabelText(/company name/i), {
      target: { value: "  microsoft " },
    });
    fireEvent.change(screen.getByLabelText(/job title \/ position/i), {
      target: { value: "software development engineer" },
    });
    fireEvent.change(screen.getByLabelText(/job location/i), {
      target: { value: "hyderabad" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Application" }));
    expect(
      await screen.findByText("Duplicate application detected")
    ).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();

    // Change to unique application, select Work Mode, add skill & round, and save
    fireEvent.change(screen.getByLabelText(/company name/i), {
      target: { value: "Amazon" },
    });
    fireEvent.change(screen.getByLabelText(/job title \/ position/i), {
      target: { value: "SDE 1" },
    });
    fireEvent.change(screen.getByLabelText(/work mode/i), {
      target: { value: "hybrid" },
    });
    fireEvent.change(screen.getByLabelText("Skill Name"), {
      target: { value: "System Design" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add Skill" }));
    expect(screen.getByRole("table")).toHaveTextContent("System Design");

    fireEvent.click(screen.getByRole("button", { name: "Add Round" }));
    expect(screen.getByText("Round 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save Application" }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        "u-1",
        expect.objectContaining({
          companyName: "Amazon",
          jobRole: "SDE 1",
          jobLocation: "hyderabad · Hybrid",
          skills: [
            expect.objectContaining({
              skillName: "System Design",
              requirementType: "required",
              priority: "high",
            }),
          ],
          rounds: [
            expect.objectContaining({
              roundName: "Round 1",
              roundType: "online_assessment",
            }),
          ],
        })
      );
    });
  });

  it("renders detail tabs, updates topic completion & status, and confirms regeneration", async () => {
    const mockDetail = {
      application: {
        id: "app-1",
        companyName: "Microsoft",
        jobRole: "Software Development Engineer",
        applicationStatus: "applied",
        applicationStatusLabel: "Applied",
        applicationStatusVariant: "info",
        applicationDate: "2026-12-20",
        analysisStatus: "analyzed",
        responsibilities: ["Build reliable backend APIs"],
        requiredQualifications: ["BS in CS"],
        preferredQualifications: [],
        analysisAmbiguities: [],
        analysisMetadata: {},
        jobDescription: "Build scalable services with DSA and DBMS.",
      },
      skills: [
        {
          id: "sk-1",
          skillName: "Arrays",
          category: "dsa",
          categoryLabel: "Data Structures and Algorithms",
          requirementType: "required",
          priority: "high",
          technicalCompetencies: ["Two pointers"],
          relevantRounds: ["Online Assessment"],
        },
        {
          id: "sk-2",
          skillName: "Dynamic Programming",
          category: "dsa",
          categoryLabel: "Data Structures and Algorithms",
          requirementType: "required",
          priority: "critical",
          technicalCompetencies: ["Memoization"],
          relevantRounds: ["Online Assessment"],
        },
      ],
      rounds: [
        {
          id: "r-1",
          roundName: "Online Assessment",
          roundType: "online_assessment",
          roundTypeLabel: "Online Assessment",
          roundOrder: 1,
          topicsTested: ["Arrays", "DP"],
          expectedDifficulty: "medium",
        },
      ],
      roundSkills: [{ id: "rs-1", roundId: "r-1", skillId: "sk-2" }],
      assessments: [
        {
          id: "as-1",
          skillId: "sk-1",
          learningStatus: "covered",
          learningStatusLabel: "Covered",
          learningStatusVariant: "success",
          evidenceSummary: "Completed Arrays roadmap",
          evidenceSource: "learning_roadmaps",
          proficiencyScore: null,
          identifiedGap: "None",
          recommendedAction: "Optional quick revision",
        },
        {
          id: "as-2",
          skillId: "sk-2",
          learningStatus: "new",
          learningStatusLabel: "New / Not Covered",
          learningStatusVariant: "primary",
          evidenceSummary: "No verified evidence yet",
          evidenceSource: "none",
          proficiencyScore: null,
          identifiedGap: "Not yet studied",
          recommendedAction: "Learn from fundamentals",
        },
      ],
      roadmap: {
        id: "rm-1",
        generationVersion: 1,
        generatedAt: "2026-12-20T10:00:00Z",
        modules: [
          {
            id: "m-1",
            phaseKey: "existing_knowledge",
            title: "Phase 1: Existing Knowledge",
            description: "Covered topics",
            totalTopics: 1,
            completedTopics: 0,
            completionPercentage: 0,
            coveredCount: 1,
            newCount: 0,
            revisionCount: 0,
            topics: [
              {
                id: "t-1",
                topicName: "Arrays",
                learningStatus: "covered",
                learningStatusLabel: "Covered",
                learningStatusVariant: "success",
                completionStatus: "optional_revision",
                priority: "high",
                priorityLabel: "High",
                priorityVariant: "warning",
                estimatedDurationMinutes: 15,
                isCompleted: false,
                resources: [
                  {
                    id: "res-1",
                    resourceTitle: "Coding Practice",
                    resourceUrl: "/app/practice/coding",
                  },
                ],
                relatedRounds: ["Online Assessment"],
              },
            ],
          },
          {
            id: "m-2",
            phaseKey: "skill_gap_learning",
            title: "Phase 3: Skill Gap Learning",
            description: "New topics",
            totalTopics: 1,
            completedTopics: 0,
            completionPercentage: 0,
            coveredCount: 0,
            newCount: 1,
            revisionCount: 0,
            topics: [
              {
                id: "t-2",
                topicName: "Dynamic Programming",
                learningStatus: "new",
                learningStatusLabel: "New / Not Covered",
                learningStatusVariant: "primary",
                completionStatus: "pending",
                priority: "critical",
                priorityLabel: "Critical",
                priorityVariant: "danger",
                estimatedDurationMinutes: 120,
                isCompleted: false,
                resources: [],
                relatedRounds: ["Online Assessment"],
              },
            ],
          },
        ],
      },
      events: [],
      studentEvidenceSummary: {
        sourcesAvailability: {
          roadmaps: "available",
          codingPractice: "empty",
          assessments: "empty",
          interviewPrep: "empty",
        },
        roadmapCompletedCount: 1,
        roadmapInProgressCount: 0,
        codingSolvedCount: 0,
        codingSubmissionsCount: 0,
        assessmentAttemptCount: 0,
        interviewReviewedCount: 0,
      },
      topicMappingSummary: {
        totalMappedTopics: 2,
        coveredTopicsCount: 1,
        missingTopicsCount: 1,
        unmappedSkillsCount: 1,
        mappedSkillsCount: 2,
        topicCompletionPercentage: 50,
        coveredTopics: [
          {
            id: "ri-1",
            slug: "percentages",
            title: "Percentages",
            directTopicUrl: "/app/practice/aptitude/topics/percentages",
            isCompleted: true,
            status: "completed",
          },
        ],
        missingTopics: [
          {
            id: "ri-2",
            slug: "classes-and-objects",
            title: "Classes and Objects",
            directTopicUrl: "/app/interview/technical/topics/classes-and-objects",
            isCompleted: false,
            status: "not_started",
          },
        ],
        unmappedSkills: [
          {
            id: "sk-unmapped",
            skillName: "SAP Proprietary Module",
            requirementType: "preferred",
            priority: "low",
          },
        ],
      },
      analytics: {
        skillCounts: {
          total: 2,
          covered: 1,
          partiallyMastered: 0,
          needsRevision: 0,
          newSkills: 1,
          unknown: 0,
        },
        roadmapCounts: {
          totalModules: 2,
          completedModules: 0,
          totalTopics: 2,
          completedTopics: 0,
        },
        metrics: {
          skillCoveragePercentage: 50,
          roadmapCompletionPercentage: 0,
          demonstratedProficiencyScore: null,
        },
        methodology: {
          coverageFormula: "Weighted coverage",
          proficiencyFormula: "Verified accuracy",
          readinessDisclaimer: "Evidence based",
        },
        categoryBreakdown: [],
        roundReadiness: [],
        timeline: [],
      },
    };

    vi.spyOn(
      companyService,
      "fetchCompanyApplicationDetail"
    ).mockResolvedValue(mockDetail);
    const topicSpy = vi
      .spyOn(companyService, "updateApplicationTopicProgress")
      .mockResolvedValue({ id: "t-2", is_completed: true });
    const previewSpy = vi
      .spyOn(companyService, "previewRoadmapRegeneration")
      .mockResolvedValue({
        diff: {
          hasExistingRoadmap: true,
          added: [{ topicName: "System Design", priority: "high" }],
          removed: [],
          changed: [],
          preservedCompleted: [],
        },
      });
    const regenSpy = vi
      .spyOn(companyService, "generateOrRegenerateApplicationRoadmap")
      .mockResolvedValue(mockDetail);
    vi.spyOn(aiProvider, "analyzeJobApplicationWithProvider").mockResolvedValue({
      skills: [],
      responsibilities: [],
      ambiguities: [],
    });

    renderWithQuery(
      <Routes>
        <Route
          path="/app/companies/:slug"
          element={<CompanyApplicationDetail />}
        />
      </Routes>,
      ["/app/companies/app-1?tab=roadmap"]
    );

    expect(
      await screen.findByRole("heading", {
        name: /microsoft — software development engineer/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText("Rule-Based Plan")).toBeInTheDocument();

    // Covered topic stays visible alongside new topic
    expect(screen.getByText("Arrays")).toBeInTheDocument();
    expect(screen.getByText("Dynamic Programming")).toBeInTheDocument();

    // Toggle topic completion
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /mark dynamic programming as completed/i,
      })
    );
    await waitFor(() => {
      expect(topicSpy).toHaveBeenCalledWith("u-1", {
        applicationId: "app-1",
        topicId: "t-2",
        isCompleted: true,
      });
    });

    // Request regeneration and confirm diff modal
    fireEvent.click(
      screen.getByRole("button", { name: /regenerate roadmap/i })
    );
    expect(
      await screen.findByText("Confirm Roadmap Regeneration")
    ).toBeInTheDocument();
    expect(screen.getByText("System Design")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /confirm & regenerate roadmap/i })
    );
    await waitFor(() => {
      expect(previewSpy).toHaveBeenCalled();
      expect(regenSpy).toHaveBeenCalledWith("u-1", "app-1", {
        confirmRegenerate: true,
      });
    });

    // Switch to Overview tab and verify Company Preparation Context & Topic Mapping
    fireEvent.click(screen.getByRole("tab", { name: "Overview" }));
    expect(
      await screen.findByText("Company Preparation Context & Topic Mapping")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /classes and objects/i })
    ).toHaveAttribute(
      "href",
      "/app/interview/technical/topics/classes-and-objects?fromCompany=app-1"
    );
    expect(screen.getByRole("link", { name: /percentages/i })).toHaveAttribute(
      "href",
      "/app/practice/aptitude/topics/percentages?fromCompany=app-1"
    );
    expect(
      screen.getByText(/sap proprietary module \(unmapped\)/i)
    ).toBeInTheDocument();
  });

  it("renders redesigned category-grouped roadmap, Technical/Aptitude deep links, fallback state, and Sync Progress action", async () => {
    vi.spyOn(companyService, "fetchCompanyApplicationDetail").mockResolvedValue({
      application: {
        id: "app-2",
        companyName: "Infosys",
        jobRole: "Software Engineer",
        applicationStatus: "applied",
        analysisStatus: "completed",
      },
      skills: [
        { id: "s1", skillName: "Binary Trees", learningStatus: "new" },
        { id: "s2", skillName: "Percentages", learningStatus: "new" },
        { id: "s3", skillName: "REST APIs", learningStatus: "new" },
      ],
      assessments: [],
      rounds: [{ id: "r1", roundOrder: 1, roundName: "Online Assessment", focusSkills: [] }],
      roundSkills: [],
      roadmap: {
        id: "rm-2",
        version: 1,
        generatedAt: "2026-12-24T10:00:00Z",
        updatedAt: "2026-12-24T10:00:00Z",
        modules: [
          {
            id: "mod-1",
            phaseKey: "skill_gap_learning",
            title: "Phase 3: Skill Gap Learning",
            description: "Target gaps.",
            isCompleted: false,
            topics: [
              {
                id: "t-tree",
                topicName: "Binary Trees",
                categoryGroup: "Data Structures and Algorithms",
                difficulty: "medium",
                difficultyLabel: "Medium",
                linkedModule: "technical",
                linkedRoadmapItemId: "ri-tree",
                linkedTopicSlug: "trees",
                moduleUrl: "/app/interview/technical/topics/trees?fromCompany=app-2",
                priority: "high",
                priorityLabel: "High",
                learningStatus: "new",
                learningStatusLabel: "New / Not Covered",
                completionStatus: "pending",
                isCompleted: false,
                estimatedDurationMinutes: 45,
                relatedRounds: ["Online Assessment"],
              },
              {
                id: "t-pct",
                topicName: "Percentages",
                categoryGroup: "Aptitude and Logical Reasoning",
                difficulty: "easy",
                difficultyLabel: "Easy",
                linkedModule: "aptitude",
                linkedRoadmapItemId: "ri-pct",
                linkedTopicSlug: "percentages",
                moduleUrl: "/app/practice/aptitude/topics/percentages?fromCompany=app-2",
                priority: "high",
                priorityLabel: "High",
                learningStatus: "new",
                learningStatusLabel: "New / Not Covered",
                completionStatus: "pending",
                isCompleted: false,
                estimatedDurationMinutes: 30,
                relatedRounds: ["Online Assessment"],
              },
              {
                id: "t-rest",
                topicName: "REST APIs",
                categoryGroup: "Web Development",
                difficulty: "medium",
                difficultyLabel: "Medium",
                linkedModule: null,
                linkedRoadmapItemId: null,
                linkedTopicSlug: null,
                moduleUrl: null,
                priority: "medium",
                priorityLabel: "Medium",
                learningStatus: "new",
                learningStatusLabel: "New / Not Covered",
                completionStatus: "pending",
                isCompleted: false,
                estimatedDurationMinutes: 35,
                relatedRounds: [],
              },
            ],
          },
        ],
      },
      analytics: {
        skillCounts: { covered: 0, partiallyMastered: 0, needsRevision: 0, newSkills: 3, unknown: 0 },
        roadmapCounts: {
          totalTopics: 3,
          completedTopics: 0,
          inProgressTopics: 0,
          pendingTopics: 3,
          totalEstimatedMinutes: 110,
          technicalTotal: 1,
          technicalDone: 0,
          technicalCompletionPercentage: 0,
          aptitudeTotal: 1,
          aptitudeDone: 0,
          aptitudeCompletionPercentage: 0,
          highPriorityTotal: 2,
          highPriorityDone: 0,
          highPriorityCompletionPercentage: 0,
        },
        metrics: { roadmapCompletionPercentage: 0, skillCoveragePercentage: 0 },
        timeline: [],
      },
    });

    const syncSpy = vi
      .spyOn(progressSyncService, "syncGlobalProgressAcrossApplications")
      .mockResolvedValue({ updatedTopicsCount: 1, updatedSkillsCount: 1 });
    const topicSpy = vi
      .spyOn(companyService, "updateApplicationTopicProgress")
      .mockResolvedValue({});

    renderWithQuery(
      <Routes>
        <Route path="/app/companies/:slug" element={<CompanyApplicationDetail />} />
      </Routes>,
      ["/app/companies/app-2?tab=roadmap"]
    );

    expect(
      await screen.findByRole("heading", { name: /personalized preparation roadmap/i })
    ).toBeInTheDocument();

    // Domain KPI cards & category sections
    expect(screen.getAllByText(/data structures and algorithms/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/aptitude and logical reasoning/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/web development/i).length).toBeGreaterThanOrEqual(1);

    // Direct cross-module deep links carry ?fromCompany=app-2
    expect(screen.getByRole("link", { name: /open in technical prep/i })).toHaveAttribute(
      "href",
      "/app/interview/technical/topics/trees?fromCompany=app-2"
    );
    expect(screen.getByRole("link", { name: /practice in aptitude module/i })).toHaveAttribute(
      "href",
      "/app/practice/aptitude/topics/percentages?fromCompany=app-2"
    );

    // Unmapped topic renders explicit honest fallback notice rather than broken link
    expect(
      screen.getByText(/company-specific topic \(track progress directly\)/i)
    ).toBeInTheDocument();

    // 3-state progress update ("Mark In Progress")
    fireEvent.click(screen.getAllByRole("button", { name: /mark in progress/i })[0]);
    await waitFor(() => {
      expect(topicSpy).toHaveBeenCalledWith("u-1", {
        applicationId: "app-2",
        topicId: "t-tree",
        completionStatus: "in_progress",
      });
    });

    // Manual Sync Progress button
    fireEvent.click(screen.getByRole("button", { name: /sync progress/i }));
    await waitFor(() => {
      expect(syncSpy).toHaveBeenCalledWith("u-1", {
        triggerSource: "detail_sync",
      });
    });
  });

  it("displays friendly network error when TypeError: Failed to fetch occurs and recovers on Retry Loading Applications", async () => {
    const spy = vi
      .spyOn(companyService, "fetchCompanyApplicationsList")
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce({
        overview: {
          totalApplications: 1,
          preparingCount: 1,
          upcomingRoundsCount: 0,
          coverageEligibleCount: 1,
          averagePreparationCoverage: 0,
        },
        applications: [
          {
            id: "app-recovered",
            companyName: "Atlassian",
            jobRole: "Software Engineer",
            applicationStatus: "interested",
            applicationStatusLabel: "Interested",
            applicationStatusVariant: "neutral",
            analysisStatus: "not_analyzed",
            requiredSkillsCount: 0,
            skillGapsCount: 0,
            roundsCount: 0,
            hasUpcomingRound: false,
            hasRoadmap: false,
            totalTopicsCount: 0,
            completedTopicsCount: 0,
            roadmapCompletionPercentage: 0,
            preparationCoverage: 0,
            preparationStatus: "not_started",
            preparationStatusLabel: "Not Started",
            preparationStatusVariant: "neutral",
            isRoadmapCompleted: false,
            nextRecommendedActivity: null,
          },
        ],
      });

    renderWithQuery(<CompanyApplications />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/unable to load company applications/i);
    expect(alert).toHaveTextContent(/unable to reach the server/i);
    expect(alert).not.toHaveTextContent(/typeerror/i);

    fireEvent.click(
      screen.getByRole("button", { name: /retry loading applications/i })
    );

    expect(
      await screen.findByRole("heading", { name: "Atlassian" })
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
