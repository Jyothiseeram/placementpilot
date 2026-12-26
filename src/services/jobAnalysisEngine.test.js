import { afterEach, describe, expect, it, vi } from "vitest";
import {
  resetSupabaseClient,
  setSupabaseClient,
} from "../shared/supabaseRegistry.js";
import {
  analyzeJobApplicationWithProvider,
  enrichApplicationPreparationWithProvider,
} from "./aiAnalysisProvider.js";
import {
  applyGeminiRoadmapEnrichment,
  generatePersonalizedRoadmapPlan,
} from "./applicationRoadmapGenerator.js";
import {
  runDeterministicJobAnalysis,
  validateAndNormalizeAnalysis,
} from "./jobAnalysisEngine.js";

describe("jobAnalysisEngine & aiAnalysisProvider", () => {
  afterEach(() => {
    resetSupabaseClient();
    vi.restoreAllMocks();
  });

  it("validates AI output, strips invented selection rounds, and preserves manual skills", () => {
    const normalized = validateAndNormalizeAnalysis(
      {
        roleOverview: "Backend SWE role",
        responsibilities: ["Build REST APIs", "Design SQL schemas"],
        requiredQualifications: ["BS in CS"],
        preferredQualifications: ["Docker experience"],
        requiredSkills: [
          {
            skillName: "REST APIs",
            category: "backend",
            priority: "critical",
            relevantRounds: ["Technical Interview 1", "Invented Executive Round"],
          },
        ],
        preferredSkills: [
          {
            skillName: "Docker",
            category: "cloud_devops",
            priority: "medium",
            relevantRounds: ["Technical Interview 1"],
          },
        ],
        ambiguities: [],
      },
      {
        manualSkills: [
          {
            skillName: "Dynamic Programming",
            category: "dsa",
            requirementType: "required",
            priority: "critical",
          },
        ],
        rounds: [
          { roundName: "Online Assessment", roundType: "online_assessment" },
          { roundName: "Technical Interview 1", roundType: "technical_interview_1" },
        ],
      }
    );

    expect(normalized.skills.map((s) => s.skillName)).toEqual([
      "Dynamic Programming",
      "REST APIs",
      "Docker",
    ]);

    const restSkill = normalized.skills.find((s) => s.skillName === "REST APIs");
    expect(restSkill.relevantRounds).toEqual(["Technical Interview 1"]);
    expect(restSkill.technicalCompetencies).toContain(
      "Authentication & authorization"
    );
    expect(restSkill.requirementType).toBe("required");

    const dockerSkill = normalized.skills.find((s) => s.skillName === "Docker");
    expect(dockerSkill.requirementType).toBe("preferred");
  });

  it("rejects malformed non-object AI analysis payloads", () => {
    expect(() => validateAndNormalizeAnalysis(null)).toThrow(
      /invalid payload structure/i
    );
    expect(() => validateAndNormalizeAnalysis(["bad"])).toThrow(
      /invalid payload structure/i
    );
  });

  it("extracts required vs preferred skills and competencies deterministically without matching Java inside JavaScript", () => {
    const result = runDeterministicJobAnalysis({
      jobRole: "Full Stack Engineer",
      jobDescription: `
Responsibilities:
- Design REST APIs and SQL schemas
- Build React user interfaces using JavaScript

Required Qualifications:
- Strong Data Structures and Algorithms and DBMS fundamentals

Preferred Qualifications:
- Familiarity with Docker and Redis caching
      `,
      rounds: [
        { roundName: "Coding Assessment", roundType: "coding_assessment" },
        { roundName: "Technical Interview", roundType: "technical_interview_1" },
      ],
    });

    expect(result.analysisSource).toBe("deterministic_parser");
    const names = result.skills.map((s) => s.skillName);
    expect(names).toContain("JavaScript");
    expect(names).not.toContain("Java");
    expect(names).toContain("React");
    expect(names).toContain("REST APIs");
    expect(names).toContain("Database Management Systems");
    expect(names).toContain("Docker");

    const docker = result.skills.find((s) => s.skillName === "Docker");
    expect(docker.requirementType).toBe("preferred");

    const rest = result.skills.find((s) => s.skillName === "REST APIs");
    expect(rest.requirementType).toBe("required");
    expect(rest.technicalCompetencies).toContain(
      "Authentication & authorization"
    );
  });

  it("uses Edge Function AI response when available and falls back transparently when unconfigured", async () => {
    const invokeMock = vi.fn().mockResolvedValueOnce({
      data: {
        analysisSource: "ai_provider",
        provider: "gemini",
        roleOverview: "SDE role",
        responsibilities: ["Write clean services"],
        requiredQualifications: ["DSA"],
        preferredQualifications: [],
        requiredSkills: [
          {
            skillName: "Data Structures and Algorithms",
            category: "dsa",
            priority: "critical",
            technicalCompetencies: ["Graphs", "Trees"],
            relevantRounds: ["OA"],
          },
        ],
        preferredSkills: [],
        ambiguities: [],
      },
      error: null,
    });

    setSupabaseClient({ functions: { invoke: invokeMock } });

    const aiRes = await analyzeJobApplicationWithProvider({
      applicationId: "app-1",
      companyName: "Acme",
      jobRole: "SDE",
      jobDescription: "DSA required",
      rounds: [{ roundName: "OA", roundType: "online_assessment" }],
    });

    expect(aiRes.fallbackUsed).toBe(false);
    expect(aiRes.analysisSource).toBe("ai_provider");
    expect(aiRes.skills[0].skillName).toBe("Data Structures and Algorithms");

    // Fallback when Edge Function returns 503 AI_PROVIDER_NOT_CONFIGURED
    invokeMock.mockResolvedValueOnce({
      data: { code: "AI_PROVIDER_NOT_CONFIGURED", status: 503 },
      error: { message: "Not configured", status: 503 },
    });

    const fallbackRes = await analyzeJobApplicationWithProvider({
      applicationId: "app-2",
      companyName: "Beta",
      jobRole: "Backend Engineer",
      jobDescription: "Build REST APIs with SQL.",
      rounds: [],
    });

    expect(fallbackRes.fallbackUsed).toBe(true);
    expect(fallbackRes.analysisSource).toBe("deterministic_parser");
    expect(fallbackRes.fallbackReason).toBe("not_configured");
    expect(fallbackRes.notice).toMatch(/deterministic/i);
  });

  it("falls back cleanly on rate limits (429), malformed AI output, and unavailable provider while surfacing 400 validation errors", async () => {
    const invokeMock = vi
      .fn()
      // 1. Rate limit 429
      .mockResolvedValueOnce({
        data: { code: "AI_RATE_LIMITED", error: "Too many requests" },
        error: { message: "Too many requests", status: 429 },
      })
      // 2. Malformed AI output (502)
      .mockResolvedValueOnce({
        data: { code: "AI_MALFORMED_OUTPUT", error: "Invalid JSON" },
        error: { message: "Invalid JSON", status: 502 },
      })
      // 3. Invalid candidate structure returned as 200
      .mockResolvedValueOnce({
        data: ["not-an-object"],
        error: null,
      })
      // 4. Client validation 400 INPUT_TOO_LARGE
      .mockResolvedValueOnce({
        data: { code: "INPUT_TOO_LARGE", error: "jobDescription exceeds limit" },
        error: { message: "jobDescription exceeds limit", status: 400 },
      });

    setSupabaseClient({ functions: { invoke: invokeMock } });

    const rateLimited = await analyzeJobApplicationWithProvider({
      applicationId: "app-rate",
      companyName: "Acme",
      jobRole: "SDE",
      jobDescription: "Python and SQL required.",
    });
    expect(rateLimited.fallbackUsed).toBe(true);
    expect(rateLimited.fallbackReason).toBe("rate_limited");
    expect(rateLimited.skills.map((s) => s.skillName)).toEqual(
      expect.arrayContaining(["Python", "SQL"])
    );

    const malformed = await analyzeJobApplicationWithProvider({
      applicationId: "app-bad-json",
      companyName: "Acme",
      jobRole: "SDE",
      jobDescription: "React and Node.js.",
    });
    expect(malformed.fallbackUsed).toBe(true);
    expect(malformed.fallbackReason).toBe("malformed_output");

    const invalidPayload = await analyzeJobApplicationWithProvider({
      applicationId: "app-invalid-shape",
      companyName: "Acme",
      jobRole: "SDE",
      jobDescription: "Docker required.",
    });
    expect(invalidPayload.fallbackUsed).toBe(true);
    expect(invalidPayload.fallbackReason).toBe("malformed_output");

    await expect(
      analyzeJobApplicationWithProvider({
        applicationId: "app-too-big",
        companyName: "Acme",
        jobRole: "SDE",
        jobDescription: "x",
      })
    ).rejects.toMatchObject({ code: "INPUT_TOO_LARGE", status: 400 });
  });

  it("enriches roadmap plans via Gemini while preserving linked topics, completed progress, and notes", async () => {
    const invokeMock = vi
      .fn()
      .mockResolvedValueOnce({
        data: {
          analysisSource: "ai_provider",
          provider: "gemini",
          model: "gemini-2.5-flash",
          strategySummary: "Focus on Arrays speed before tackling DP patterns for Acme.",
          skillGapInsights: [
            {
              skillName: "Dynamic Programming",
              identifiedGap: "Needs timed practice on 2D state transitions for Acme OA.",
              recommendedAction: "Solve 6 medium DP problems covering knapsack and grids.",
            },
          ],
          topicEnrichments: [
            {
              topicName: "Dynamic Programming",
              description: "Acme-focused DP patterns including memoization and state compression.",
              subtopics: ["1D/2D DP", "0/1 Knapsack", "LCS"],
              assessmentCheckpoints: ["Solve 3 timed DP problems under 45 minutes"],
              estimatedDurationMinutes: 110,
            },
          ],
        },
        error: null,
      })
      .mockRejectedValueOnce(new Error("Network offline"));

    setSupabaseClient({ functions: { invoke: invokeMock } });

    const baselinePlan = generatePersonalizedRoadmapPlan({
      application: { companyName: "Acme", jobRole: "SDE" },
      skills: [
        {
          id: "sk-arr",
          skillName: "Arrays",
          canonicalSkillId: "can-arr",
          category: "dsa",
          requirementType: "required",
          priority: "high",
        },
        {
          id: "sk-dp",
          skillName: "Dynamic Programming",
          canonicalSkillId: "can-dp",
          category: "dsa",
          requirementType: "required",
          priority: "critical",
        },
      ],
      assessments: [
        { skillId: "sk-arr", skillName: "Arrays", learningStatus: "covered" },
        { skillId: "sk-dp", skillName: "Dynamic Programming", learningStatus: "new" },
      ],
      existingRoadmap: {
        modules: [
          {
            phaseKey: "existing_knowledge",
            topics: [
              {
                canonicalSkillId: "can-arr",
                topicName: "Arrays",
                isCompleted: true,
                completedAt: "2026-12-20T10:00:00Z",
                studentNotes: "Keep sliding window fresh",
              },
            ],
          },
        ],
      },
    });

    const enrichment = await enrichApplicationPreparationWithProvider({
      applicationId: "app-enrich-1",
      companyName: "Acme",
      jobRole: "SDE",
      plan: baselinePlan,
    });

    expect(enrichment.enriched).toBe(true);
    expect(enrichment.provider).toBe("gemini");

    const enrichedPlan = applyGeminiRoadmapEnrichment(baselinePlan, enrichment);
    expect(enrichedPlan.summary.aiEnriched).toBe(true);
    expect(enrichedPlan.summary.strategySummary).toMatch(/Acme/);

    const dpTopic = enrichedPlan.modules
      .flatMap((m) => m.topics)
      .find((t) => t.topicName === "Dynamic Programming");
    expect(dpTopic.description).toMatch(/Acme-focused DP patterns/);
    expect(dpTopic.subtopics).toEqual(["1D/2D DP", "0/1 Knapsack", "LCS"]);
    expect(dpTopic.linkedModule).toBe("technical");
    expect(dpTopic.linkedTopicSlug).toBe("dynamic-programming");
    expect(dpTopic.canonicalSkillId).toBe("can-dp");

    const arraysTopic = enrichedPlan.modules
      .flatMap((m) => m.topics)
      .find((t) => t.topicName === "Arrays");
    expect(arraysTopic.isCompleted).toBe(true);
    expect(arraysTopic.studentNotes).toBe("Keep sliding window fresh");

    // Unavailable enrichment falls back cleanly without throwing
    const fallbackEnrich = await enrichApplicationPreparationWithProvider({
      applicationId: "app-enrich-2",
      companyName: "Acme",
      jobRole: "SDE",
      plan: baselinePlan,
    });
    expect(fallbackEnrich.enriched).toBe(false);
    expect(fallbackEnrich.fallbackUsed).toBe(true);
    const fallbackPlan = applyGeminiRoadmapEnrichment(baselinePlan, fallbackEnrich);
    expect(fallbackPlan.summary.aiEnriched).toBe(false);
    expect(fallbackPlan.summary.fallbackUsed).toBe(true);
  });
});
