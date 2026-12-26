import { afterEach, describe, expect, it, vi } from "vitest";
import {
  resetSupabaseClient,
  setSupabaseClient,
} from "../shared/supabaseRegistry.js";
import { analyzeJobApplicationWithProvider } from "./aiAnalysisProvider.js";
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
    expect(fallbackRes.notice).toMatch(/deterministic/i);
  });
});
