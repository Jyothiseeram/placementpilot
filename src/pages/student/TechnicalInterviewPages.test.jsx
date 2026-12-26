import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../hooks/useAuth.js";
import * as interviewService from "../../services/interviewService.js";
import { queryKeys } from "../../shared/constants/queryKeys.js";
import InterviewQuestionWorkspace from "./InterviewQuestionWorkspace.jsx";
import TechnicalInterview from "./TechnicalInterview.jsx";
import TechnicalTopicWorkspace from "./TechnicalTopicWorkspace.jsx";

function renderWithQuery(ui, initialEntries = ["/app/interview/technical"]) {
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

describe("Phase 12 Stage 3 Technical Interview Pages", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders skeleton loader, error + retry, and honest empty bank on /app/interview/technical", async () => {
    const spy = vi
      .spyOn(interviewService, "fetchTechnicalInterviewData")
      .mockRejectedValueOnce(new Error("Database offline"))
      .mockResolvedValueOnce({
        stats: {
          availableQuestions: 0,
          attemptedQuestions: 0,
          reviewedQuestions: 0,
          bookmarkedQuestions: 0,
          completionPercentage: 0,
        },
        categoryGroups: [
          {
            id: "programming-cs",
            title: "Programming and Computer Science",
            description: "Core CS.",
            totalQuestions: 0,
            reviewedQuestions: 0,
            topics: [{ topic: "Operating Systems", totalCount: 0, reviewedCount: 0 }],
          },
        ],
        availableTopics: [],
        nextQuestionSlug: null,
        questions: [],
      });

    renderWithQuery(<TechnicalInterview />);

    expect(
      screen.getByRole("status", { name: /loading technical interview preparation/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/database offline/i);
    });

    fireEvent.click(
      screen.getByRole("button", { name: /retry loading questions/i })
    );

    expect(
      await screen.findByText("No published technical interview questions available yet")
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("filters technical questions by topic card, search, difficulty, status, and bookmarks", async () => {
    vi.spyOn(interviewService, "fetchTechnicalInterviewData").mockResolvedValue({
      stats: {
        availableQuestions: 2,
        attemptedQuestions: 1,
        reviewedQuestions: 1,
        bookmarkedQuestions: 1,
        completionPercentage: 50,
      },
      categoryGroups: [
        {
          id: "programming-cs",
          title: "Programming and Computer Science",
          description: "Core CS.",
          totalQuestions: 1,
          reviewedQuestions: 1,
          topics: [{ topic: "Operating Systems", totalCount: 1, reviewedCount: 1 }],
        },
        {
          id: "development-engineering",
          title: "Development and Engineering",
          description: "Web engineering.",
          totalQuestions: 1,
          reviewedQuestions: 0,
          topics: [{ topic: "React", totalCount: 1, reviewedCount: 0 }],
        },
      ],
      availableTopics: ["Operating Systems", "React"],
      nextQuestionSlug: "react-reconciliation",
      questions: [
        {
          id: "q-1",
          slug: "os-deadlock",
          title: "Deadlock Conditions",
          prompt: "Explain Coffman deadlock conditions.",
          domain: "technical",
          difficulty: "medium",
          difficultyLabel: "Medium",
          topic: "Operating Systems",
          categoryGroup: "Programming and Computer Science",
          questionType: "Conceptual",
          estimatedMinutes: 10,
          concepts: ["Mutex", "Scheduling"],
          isBookmarked: false,
          practiceStatus: "reviewed",
          attemptCount: 1,
          latestUpdatedAt: "2026-12-20T09:00:00Z",
        },
        {
          id: "q-2",
          slug: "react-reconciliation",
          title: "React Fiber Reconciliation",
          prompt: "How does React Fiber prioritize renders?",
          domain: "technical",
          difficulty: "hard",
          difficultyLabel: "Hard",
          topic: "React",
          categoryGroup: "Development and Engineering",
          questionType: "Architecture & Design",
          estimatedMinutes: 15,
          concepts: ["Fiber", "Virtual DOM"],
          isBookmarked: true,
          practiceStatus: "not_started",
          attemptCount: 0,
          latestUpdatedAt: null,
        },
      ],
    });

    renderWithQuery(<TechnicalInterview />);

    expect(
      await screen.findByRole("link", { name: "Deadlock Conditions" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "React Fiber Reconciliation" })
    ).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();

    // Click topic pill in category card
    fireEvent.click(
      screen.getByRole("button", { name: /Operating Systems \(1\)/i })
    );
    expect(
      screen.getByRole("link", { name: "Deadlock Conditions" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "React Fiber Reconciliation" })
    ).not.toBeInTheDocument();

    // Combine with Bookmarked -> 0 results, then reset
    fireEvent.click(screen.getByRole("button", { name: "Bookmarked" }));
    expect(
      await screen.findByText("No questions match your filters")
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getAllByRole("button", { name: "Reset Filters" })[0]
    );
    expect(
      await screen.findByRole("link", { name: "React Fiber Reconciliation" })
    ).toBeInTheDocument();
  });

  it("keeps reference answer hidden until revealed, saves personal response, marks reviewed, and bookmarks", async () => {
    vi.spyOn(interviewService, "fetchInterviewQuestionWorkspace")
      .mockResolvedValueOnce(null)
      .mockResolvedValue({
        question: {
          id: "q-1",
          slug: "os-deadlock",
          title: "Deadlock Conditions",
          prompt: "Explain the four Coffman conditions.",
          domain: "technical",
          difficulty: "medium",
          difficultyLabel: "Medium",
          topic: "Operating Systems",
          categoryGroup: "Programming and Computer Science",
          questionType: "Conceptual",
          estimatedMinutes: 10,
          concepts: ["Mutex", "Resource Allocation"],
          codeExample: { language: "c", code: "pthread_mutex_lock(&m);" },
        },
        practiceStatus: "not_started",
        isBookmarked: false,
        latestAttempt: null,
        responseHistory: [],
        relatedQuestions: [
          {
            id: "q-rel",
            slug: "os-semaphore",
            title: "Mutex vs Semaphore",
            topic: "Operating Systems",
            difficulty: "easy",
            difficultyLabel: "Easy",
          },
        ],
        previousSlug: null,
        nextSlug: "react-reconciliation",
      });

    const missing = renderWithQuery(
      <Routes>
        <Route
          path="/app/interview/technical/:slug"
          element={<InterviewQuestionWorkspace />}
        />
      </Routes>,
      ["/app/interview/technical/unknown-q"]
    );
    expect(
      await screen.findByText("Interview question not found")
    ).toBeInTheDocument();
    missing.unmount();

    const refSpy = vi
      .spyOn(interviewService, "fetchInterviewQuestionReference")
      .mockResolvedValue({
        questionId: "q-1",
        domain: "technical",
        referenceAnswer:
          "Mutual exclusion, Hold and wait, No preemption, and Circular wait.",
        keyPoints: ["Breaking any condition prevents deadlock"],
        sampleCode: null,
        starSample: null,
      });

    const saveSpy = vi
      .spyOn(interviewService, "saveInterviewResponse")
      .mockResolvedValue({ id: "att-1", status: "attempted", score: null });

    const bmSpy = vi
      .spyOn(interviewService, "toggleInterviewQuestionBookmark")
      .mockResolvedValue({ bookmarked: true, bookmark: { id: "bm-1" } });

    const { queryClient } = renderWithQuery(
      <Routes>
        <Route
          path="/app/interview/technical/:slug"
          element={<InterviewQuestionWorkspace />}
        />
      </Routes>,
      ["/app/interview/technical/os-deadlock"]
    );
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    expect(
      await screen.findByRole("heading", { name: "Deadlock Conditions" })
    ).toBeInTheDocument();

    // Reference answer is NOT fetched or rendered until explicitly revealed
    expect(refSpy).not.toHaveBeenCalled();
    expect(screen.queryByText(/Circular wait/i)).not.toBeInTheDocument();

    // Validation rejects blank draft save
    fireEvent.click(screen.getByRole("button", { name: /save draft/i }));
    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(/please write your response notes/i);

    // Draft personal answer and save
    fireEvent.change(
      screen.getByLabelText(/personal answer & talking points/i),
      { target: { value: "Four necessary conditions for deadlock." } }
    );
    fireEvent.click(screen.getByRole("button", { name: /save draft/i }));

    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledWith("u-1", {
        attemptId: null,
        questionId: "q-1",
        mode: "text",
        answer: "Four necessary conditions for deadlock.",
        status: "attempted",
        timeSpentSeconds: expect.any(Number),
        saveAsNewRevision: false,
      });
    });

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: queryKeys.dashboard.summary("u-1"),
      });
    });

    // Reveal reference answer -> fetches via RPC
    fireEvent.click(
      screen.getByRole("button", { name: /compare with reference answer/i })
    );
    expect(
      await screen.findByText(/Mutual exclusion, Hold and wait/i)
    ).toBeInTheDocument();
    expect(refSpy).toHaveBeenCalledWith("u-1", "q-1");

    // Bookmark toggle works
    fireEvent.click(screen.getByRole("button", { name: /bookmark question/i }));
    await waitFor(() => {
      expect(bmSpy).toHaveBeenCalledWith("u-1", { questionId: "q-1" });
    });
  });

  it("renders 4 KPI cards, module-relative topic numbering (Module.Topic) preserved under filters, expand/collapse, and Continue Learning CTA", async () => {
    vi.spyOn(interviewService, "fetchTechnicalInterviewData").mockResolvedValue({
      stats: {
        availableQuestions: 12,
        attemptedQuestions: 4,
        reviewedQuestions: 3,
        bookmarkedQuestions: 1,
        bookmarkedTopics: 2,
        completionPercentage: 25,
      },
      categoryGroups: [],
      availableTopics: [],
      nextQuestionSlug: null,
      questions: [],
      roadmapSummary: {
        roadmapId: "rm-tech-1",
        title: "Technical Preparation Roadmap",
        totalTopics: 3,
        completedTopics: 1,
        inProgressTopics: 1,
        notStartedTopics: 1,
        completionPercentage: 33,
        nextTopicSlug: "arrays",
        nextTopicTitle: "Arrays",
        topics: [],
        categories: [
          {
            title: "Programming Fundamentals",
            moduleNumber: 1,
            description: "Core variables, functions, and control flow.",
            totalTopics: 2,
            completedTopics: 1,
            inProgressTopics: 0,
            completionPercentage: 50,
            topics: [
              {
                id: "t-1",
                slug: "variables-and-data-types",
                title: "Variables and Data Types",
                description: "Primitives and scope.",
                learningObjectives: ["Compare primitive value vs reference types"],
                category: "Programming Fundamentals",
                moduleNumber: 1,
                topicNumber: 1,
                topicCode: "1.1",
                difficulty: "easy",
                difficultyLabel: "Easy",
                estimatedMinutes: 25,
                stepNumber: 1,
                status: "completed",
                isBookmarked: true,
                questionCount: 1,
                attemptedCount: 1,
                reviewedCount: 1,
              },
              {
                id: "t-2",
                slug: "functions",
                title: "Functions",
                description: "Stack frames and recursion.",
                learningObjectives: ["Trace recursion call stacks"],
                category: "Programming Fundamentals",
                moduleNumber: 1,
                topicNumber: 2,
                topicCode: "1.2",
                difficulty: "easy",
                difficultyLabel: "Easy",
                estimatedMinutes: 30,
                stepNumber: 2,
                status: "not_started",
                isBookmarked: false,
                questionCount: 1,
                attemptedCount: 0,
                reviewedCount: 0,
              },
            ],
          },
          {
            title: "Data Structures and Algorithms",
            moduleNumber: 3,
            description: "Arrays, trees, graphs, and dynamic programming.",
            totalTopics: 1,
            completedTopics: 0,
            inProgressTopics: 1,
            completionPercentage: 0,
            topics: [
              {
                id: "t-3",
                slug: "arrays",
                title: "Arrays",
                description: "Contiguous memory and two pointers.",
                learningObjectives: ["Apply sliding window over linear arrays"],
                category: "Data Structures and Algorithms",
                moduleNumber: 3,
                topicNumber: 1,
                topicCode: "3.1",
                difficulty: "medium",
                difficultyLabel: "Medium",
                estimatedMinutes: 40,
                stepNumber: 11,
                status: "in_progress",
                isBookmarked: true,
                questionCount: 2,
                attemptedCount: 1,
                reviewedCount: 1,
              },
            ],
          },
        ],
      },
    });

    renderWithQuery(<TechnicalInterview />);

    expect(
      await screen.findByRole("heading", { name: "Technical Preparation" })
    ).toBeInTheDocument();

    // Four KPI cards present
    expect(screen.getByText("Available Questions")).toBeInTheDocument();
    expect(screen.getByText("Unique Questions Attempted")).toBeInTheDocument();
    expect(screen.getByText("Questions Reviewed")).toBeInTheDocument();
    expect(screen.getByText("Bookmarked Topics")).toBeInTheDocument();

    // Continue Learning navigates dynamically to next incomplete topic (Arrays)
    expect(
      screen.getByRole("link", { name: /continue learning/i })
    ).toHaveAttribute("href", "/app/interview/technical/topics/arrays");

    // Verify exact module-relative topic codes & learning objectives
    expect(
      screen.getByRole("link", { name: "1.1 Variables and Data Types" })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "1.2 Functions" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "3.1 Arrays" })).toBeInTheDocument();
    expect(
      screen.getByText(/objective: apply sliding window over linear arrays/i)
    ).toBeInTheDocument();

    // Filter by Medium difficulty: Arrays must stay "3.1 Arrays" (never renumbered to "1.1")
    fireEvent.change(screen.getByLabelText("Difficulty"), {
      target: { value: "medium" },
    });
    expect(screen.queryByRole("link", { name: "1.1 Variables and Data Types" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "3.1 Arrays" })).toBeInTheDocument();

    // Combine with Saved Topics Only -> Clear Filters works
    fireEvent.click(screen.getByRole("button", { name: /saved topics only/i }));
    expect(screen.getByRole("link", { name: "3.1 Arrays" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Topic status"), {
      target: { value: "completed" },
    });
    expect(
      await screen.findByText("No technical topics match your filters")
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: /clear filters/i })[0]);
    expect(
      await screen.findByRole("link", { name: "1.2 Functions" })
    ).toBeInTheDocument();

    // Mobile Filters drawer button toggles aria-expanded cleanly
    const filterToggle = screen.getByLabelText("Toggle filters");
    expect(filterToggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(filterToggle);
    expect(filterToggle).toHaveAttribute("aria-expanded", "true");

    // Module expand/collapse toggles cleanly
    fireEvent.click(
      screen.getByRole("button", { name: /module 3/i })
    );
    expect(screen.queryByRole("link", { name: "3.1 Arrays" })).not.toBeInTheDocument();
  });

  it("renders TechnicalTopicWorkspace overview, recommended spotlight, collapsible sections, and persists resource completion & bookmarks", async () => {
    vi.spyOn(interviewService, "fetchTechnicalTopicWorkspace").mockResolvedValue({
      topic: {
        id: "t-11",
        roadmapId: "rm-tech-1",
        slug: "arrays",
        title: "Arrays",
        description: "Contiguous linear storage.",
        whyImportant: "Tested in >40% of online coding rounds.",
        prerequisites: ["Programming Fundamentals"],
        category: "Data Structures and Algorithms",
        moduleNumber: 3,
        topicNumber: 1,
        topicCode: "3.1",
        difficulty: "easy",
        difficultyLabel: "Easy",
        estimatedMinutes: 40,
        stepNumber: 11,
        totalSteps: 35,
        learningObjectives: ["Apply two pointers and sliding window"],
        learningContent: "Random access in O(1).",
        status: "not_started",
        completedAt: null,
        notes: "",
        isBookmarked: false,
      },
      previousTopic: { slug: "abstraction", title: "Abstraction", category: "Object-Oriented Programming" },
      nextTopic: { slug: "strings", title: "Strings", category: "Data Structures and Algorithms" },
      recommendedResource: {
        id: "res-1",
        slug: "arr-start-gfg",
        title: "Complete Guide to Array Data Structure",
        provider: "GeeksforGeeks",
        description: "Foundational array walkthrough.",
        resourceType: "Article",
        category: "Start Learning",
        externalUrl: "https://www.geeksforgeeks.org/dsa/array-data-structure-guide/",
        estimatedDuration: "18 min read",
        isRecommended: true,
        isCompleted: false,
        isBookmarked: false,
        openedAt: null,
      },
      lastAccessedResource: null,
      resources: [
        {
          id: "res-1",
          slug: "arr-start-gfg",
          title: "Complete Guide to Array Data Structure",
          provider: "GeeksforGeeks",
          description: "Foundational array walkthrough.",
          resourceType: "Article",
          category: "Start Learning",
          externalUrl: "https://www.geeksforgeeks.org/dsa/array-data-structure-guide/",
          estimatedDuration: "18 min read",
          isRecommended: true,
          isCompleted: false,
          isBookmarked: false,
          openedAt: null,
        },
        {
          id: "res-2",
          slug: "arr-prac-neet",
          title: "NeetCode Arrays Track",
          provider: "NeetCode",
          description: "Interactive practice.",
          resourceType: "Practice",
          category: "Practice",
          externalUrl: "https://neetcode.io/practice",
          estimatedDuration: "45 min practice",
          isRecommended: false,
          isCompleted: false,
          isBookmarked: false,
          openedAt: null,
        },
      ],
      questions: [],
      relatedCodingProblems: [],
      progressStats: {
        totalQuestions: 0,
        attemptedQuestions: 0,
        reviewedQuestions: 0,
        completionPercentage: 0,
        totalResources: 2,
        completedResources: 0,
        openedResources: 0,
        bookmarkedResources: 0,
        resourceCompletionPercentage: 0,
      },
    });

    const trackSpy = vi
      .spyOn(interviewService, "trackTechnicalResourceInteraction")
      .mockResolvedValue({ id: "srp-1", is_completed: true });

    renderWithQuery(
      <Routes>
        <Route
          path="/app/interview/technical/topics/:topicSlug"
          element={<TechnicalTopicWorkspace />}
        />
      </Routes>,
      ["/app/interview/technical/topics/arrays"]
    );

    expect(await screen.findByRole("heading", { name: "Arrays" })).toBeInTheDocument();
    expect(screen.getByText(/why this matters in interviews/i)).toBeInTheDocument();
    expect(screen.getByText(/programming fundamentals/i)).toBeInTheDocument();
    expect(screen.getByText(/recommended starting resource/i)).toBeInTheDocument();

    // Practice section is collapsed by default; expanding shows NeetCode resource card
    expect(screen.queryByText("NeetCode Arrays Track")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /practice/i }));
    expect(await screen.findByText("NeetCode Arrays Track")).toBeInTheDocument();

    // Open Resource links use safe external attributes and record markOpened
    const openLinks = screen.getAllByRole("link", { name: /open resource/i });
    expect(openLinks[0]).toHaveAttribute("target", "_blank");
    expect(openLinks[0]).toHaveAttribute("rel", "noopener noreferrer");

    fireEvent.click(openLinks[0]);
    await waitFor(() => {
      expect(trackSpy).toHaveBeenCalledWith("u-1", {
        topicId: "t-11",
        resourceId: "res-1",
        markOpened: true,
      });
    });

    // Mark resource complete & save resource bookmark persist cleanly
    fireEvent.click(screen.getAllByRole("button", { name: /mark complete/i })[0]);
    await waitFor(() => {
      expect(trackSpy).toHaveBeenCalledWith("u-1", {
        topicId: "t-11",
        resourceId: "res-1",
        isCompleted: true,
      });
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: /bookmark resource complete guide to array data structure/i,
      })
    );
    await waitFor(() => {
      expect(trackSpy).toHaveBeenCalledWith("u-1", {
        topicId: "t-11",
        resourceId: "res-1",
        isBookmarked: true,
      });
    });
  });

  it("renders Company Roadmap context banner and returns to roadmap tab when fromCompany is provided", async () => {
    vi.spyOn(interviewService, "fetchTechnicalTopicWorkspace").mockResolvedValue({
      topic: {
        id: "t-11",
        roadmapId: "rm-tech",
        slug: "arrays",
        topicCode: "2.1",
        moduleNumber: 2,
        categoryNumber: 1,
        title: "Arrays",
        description: "Contiguous arrays and algorithms.",
        category: "Data Structures & Algorithms",
        difficulty: "easy",
        estimatedMinutes: 35,
        stepNumber: 1,
        totalSteps: 1,
        learningObjectives: [],
        learningContent: "",
        resources: [],
        status: "not_started",
        completedAt: null,
        notes: "",
        isBookmarked: false,
      },
      previousTopic: null,
      nextTopic: { slug: "strings", title: "Strings" },
      questions: [],
      relatedCodingProblems: [],
      progressStats: {
        totalQuestions: 0,
        reviewedQuestions: 0,
        bookmarkedQuestions: 0,
        completionPercentage: 0,
      },
    });

    renderWithQuery(
      <Routes>
        <Route
          path="/app/interview/technical/topics/:topicSlug"
          element={<TechnicalTopicWorkspace />}
        />
      </Routes>,
      ["/app/interview/technical/topics/arrays?fromCompany=app-42"]
    );

    expect(await screen.findByText(/company roadmap context:/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to company application/i })).toHaveAttribute(
      "href",
      "/app/companies/app-42?tab=roadmap"
    );
    expect(screen.getByRole("link", { name: /return to roadmap/i })).toHaveAttribute(
      "href",
      "/app/companies/app-42?tab=roadmap"
    );
    expect(screen.getByRole("link", { name: /next: strings/i })).toHaveAttribute(
      "href",
      "/app/interview/technical/topics/strings?fromCompany=app-42"
    );
  });

  it("supports inline answer drafting, saving, and revealing model answer inside TechnicalTopicWorkspace", async () => {
    const saveSpy = vi
      .spyOn(interviewService, "saveInterviewResponse")
      .mockResolvedValue({
        id: "att-1",
        status: "attempted",
        answer: "Arrays store elements in contiguous memory.",
      });
    const refSpy = vi
      .spyOn(interviewService, "fetchInterviewQuestionReference")
      .mockResolvedValue({
        referenceAnswer: "Contiguous memory allows O(1) index access.",
        keyPoints: ["Contiguous storage", "O(1) indexing"],
        evaluationRubric: "Mention memory layout and complexity.",
      });

    vi.spyOn(interviewService, "fetchTechnicalTopicWorkspace").mockResolvedValue({
      topic: {
        id: "t-11",
        roadmapId: "rm-tech",
        slug: "arrays",
        topicCode: "2.1",
        moduleNumber: 2,
        categoryNumber: 1,
        title: "Arrays",
        description: "Contiguous arrays and algorithms.",
        category: "Data Structures & Algorithms",
        difficulty: "easy",
        estimatedMinutes: 35,
        stepNumber: 1,
        totalSteps: 1,
        learningObjectives: [],
        learningContent: "",
        resources: [],
        status: "in_progress",
        completedAt: null,
        notes: "",
        isBookmarked: false,
      },
      previousTopic: null,
      nextTopic: null,
      questions: [
        {
          id: "q-arr-1",
          slug: "array-memory-layout",
          title: "Array Memory Layout",
          prompt: "How do arrays achieve O(1) random access?",
          difficulty: "easy",
          difficultyLabel: "Easy",
          estimatedMinutes: 5,
          practiceStatus: "not_started",
          isBookmarked: false,
          latestAttempt: null,
        },
      ],
      relatedCodingProblems: [],
      progressStats: {
        totalQuestions: 1,
        reviewedQuestions: 0,
        bookmarkedQuestions: 0,
        completionPercentage: 0,
      },
    });

    renderWithQuery(
      <Routes>
        <Route
          path="/app/interview/technical/topics/:topicSlug"
          element={<TechnicalTopicWorkspace />}
        />
      </Routes>,
      ["/app/interview/technical/topics/arrays"]
    );

    expect(await screen.findByText("Array Memory Layout")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /practice & compare answer/i })
    );

    const editor = await screen.findByLabelText(/personal answer & talking points/i);
    fireEvent.change(editor, {
      target: { value: "Arrays store elements in contiguous memory." },
    });

    fireEvent.click(screen.getByRole("button", { name: /save draft/i }));
    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledWith("u-1", {
        attemptId: null,
        questionId: "q-arr-1",
        mode: "text",
        answer: "Arrays store elements in contiguous memory.",
        status: "attempted",
        saveAsNewRevision: false,
      });
    });

    fireEvent.click(
      screen.getByRole("button", { name: /compare with reference answer/i })
    );
    await waitFor(() => {
      expect(refSpy).toHaveBeenCalledWith("u-1", "q-arr-1");
    });
    expect(
      await screen.findByText(/contiguous memory allows o\(1\) index access\./i)
    ).toBeInTheDocument();
  });
});
