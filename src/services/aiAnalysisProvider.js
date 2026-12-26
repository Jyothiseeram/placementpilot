import { AppError } from "../shared/errors.js";
import { getSupabase } from "../shared/supabaseRegistry.js";
import {
  runDeterministicJobAnalysis,
  validateAndNormalizeAnalysis,
} from "./jobAnalysisEngine.js";

const inFlightRequests = new Map();
const inFlightEnrichments = new Map();
const DEFAULT_TIMEOUT_MS = 25000;

function classifyEdgeError({ error, data, caughtError }) {
  const errObj = caughtError || error || {};
  const status = errObj?.status || data?.status || null;
  const errCode = data?.code || errObj?.code || "";
  const errMsg = String(data?.error || errObj?.message || "");

  if (
    errCode === "AI_TIMEOUT" ||
    status === 504 ||
    /timed out|timeout/i.test(errMsg)
  ) {
    return {
      reason: "timeout",
      status: 504,
      code: "AI_TIMEOUT",
      isClientValidation: false,
      notice:
        "Gemini AI request timed out; deterministic analysis was used instead. Please review extracted skills.",
    };
  }

  if (
    errCode === "AI_RATE_LIMITED" ||
    status === 429 ||
    /rate limit|too many/i.test(errMsg)
  ) {
    return {
      reason: "rate_limited",
      status: 429,
      code: "AI_RATE_LIMITED",
      isClientValidation: false,
      notice:
        "Gemini AI rate limit was reached; deterministic analysis was applied so you can continue without waiting.",
    };
  }

  if (
    errCode === "AI_PROVIDER_NOT_CONFIGURED" ||
    status === 503 ||
    status === 404 ||
    /not configured|functionsfetcherror|failed to send a request|unavailable/i.test(
      errMsg
    )
  ) {
    return {
      reason: "not_configured",
      status: status || 503,
      code: errCode || "AI_PROVIDER_NOT_CONFIGURED",
      isClientValidation: false,
      notice:
        "Analyzed using PlacementPilot's deterministic JD extractor because no external AI API key is configured or the Edge Function is offline. Review and refine extracted skills before generating your roadmap.",
    };
  }

  if (
    errCode === "AI_MALFORMED_OUTPUT" ||
    errCode === "INVALID_ANALYSIS_PAYLOAD" ||
    errCode === "AI_BLOCKED_OR_INCOMPLETE"
  ) {
    return {
      reason: "malformed_output",
      status: 502,
      code: errCode,
      isClientValidation: false,
      notice:
        "AI provider returned an invalid or incomplete response; deterministic JD extraction was applied instead.",
    };
  }

  if (
    errCode === "VALIDATION_ERROR" ||
    errCode === "INPUT_TOO_LARGE" ||
    errCode === "UNAUTHENTICATED" ||
    (status && status >= 400 && status < 500 && status !== 404 && status !== 429)
  ) {
    return {
      reason: "validation_error",
      status: status || 400,
      code: errCode || "AI_ANALYSIS_ERROR",
      isClientValidation: true,
      notice: errMsg || "Job analysis failed validation.",
    };
  }

  return {
    reason: "unavailable",
    status: status || 502,
    code: errCode || "AI_ANALYSIS_ERROR",
    isClientValidation: false,
    notice:
      "External AI provider was unreachable; deterministic JD extraction was applied instead. Please review extracted skills.",
  };
}

async function invokeEdgeWithTimeout(supabase, body, timeoutMs) {
  const invokePromise = supabase?.functions?.invoke
    ? supabase.functions.invoke("analyze-job-application", { body })
    : Promise.resolve({
        data: null,
        error: {
          message: "Edge Functions client unavailable",
          status: 503,
        },
      });

  let timerId = null;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      reject(
        new AppError("Job analysis request timed out. Please try again.", {
          code: "AI_TIMEOUT",
          status: 504,
        })
      );
    }, timeoutMs);
  });

  try {
    return await Promise.race([invokePromise, timeoutPromise]);
  } finally {
    if (timerId !== null) {
      clearTimeout(timerId);
    }
  }
}

/**
 * Invokes the Supabase Edge Function `analyze-job-application` with timeout and
 * duplicate-request protection. Falls back transparently to deterministic JD
 * extraction when Gemini is unconfigured, rate-limited, unreachable, times out,
 * or returns malformed output.
 */
export async function analyzeJobApplicationWithProvider(
  applicationInput,
  { timeoutMs = DEFAULT_TIMEOUT_MS } = {}
) {
  const dedupeKey =
    applicationInput?.applicationId ||
    `${applicationInput?.companyName || ""}:${applicationInput?.jobRole || ""}`;

  if (inFlightRequests.has(dedupeKey)) {
    return inFlightRequests.get(dedupeKey);
  }

  const runPromise = (async () => {
    const supabase = getSupabase();
    const requestPayload = {
      action: "analyze_jd",
      companyName: applicationInput.companyName,
      jobRole: applicationInput.jobRole,
      jobDescription: applicationInput.jobDescription || "",
      manualSkills: applicationInput.manualSkills || [],
      rounds: applicationInput.rounds || [],
    };

    try {
      const { data, error } = await invokeEdgeWithTimeout(
        supabase,
        requestPayload,
        timeoutMs
      );

      if (!error && data && !data.error) {
        return {
          ...validateAndNormalizeAnalysis(data, {
            manualSkills: applicationInput.manualSkills || [],
            rounds: applicationInput.rounds || [],
          }),
          fallbackUsed: false,
          fallbackReason: null,
          notice: null,
        };
      }

      const classified = classifyEdgeError({ error, data });
      if (classified.isClientValidation) {
        throw new AppError(classified.notice, {
          code: classified.code,
          status: classified.status,
        });
      }

      const deterministic = runDeterministicJobAnalysis(applicationInput);
      return {
        ...deterministic,
        fallbackUsed: true,
        fallbackReason: classified.reason,
        notice: classified.notice,
      };
    } catch (err) {
      const classified = classifyEdgeError({ caughtError: err });
      if (classified.isClientValidation) {
        throw err instanceof AppError
          ? err
          : new AppError(classified.notice, {
              code: classified.code,
              status: classified.status,
            });
      }

      const deterministic = runDeterministicJobAnalysis(applicationInput);
      return {
        ...deterministic,
        fallbackUsed: true,
        fallbackReason: classified.reason,
        notice: classified.notice,
      };
    }
  })();

  inFlightRequests.set(dedupeKey, runPromise);
  try {
    return await runPromise;
  } finally {
    inFlightRequests.delete(dedupeKey);
  }
}

/**
 * Invokes `analyze-job-application` (action: "enrich_roadmap") to obtain
 * Gemini-enriched skill-gap explanations, recommendations, and topic enrichments.
 * Never throws on AI unavailability or malformed output; returns a clean fallback
 * descriptor so deterministic roadmap generation always succeeds.
 */
export async function enrichApplicationPreparationWithProvider(
  {
    applicationId,
    companyName,
    jobRole,
    jobDescription = "",
    skills = [],
    assessments = [],
    rounds = [],
    plan = null,
  } = {},
  { timeoutMs = DEFAULT_TIMEOUT_MS } = {}
) {
  const dedupeKey =
    applicationId || `enrich:${companyName || ""}:${jobRole || ""}`;

  if (inFlightEnrichments.has(dedupeKey)) {
    return inFlightEnrichments.get(dedupeKey);
  }

  const runPromise = (async () => {
    const fallbackResult = (reason, notice) => ({
      enriched: false,
      provider: null,
      model: null,
      fallbackUsed: true,
      fallbackReason: reason,
      notice,
      strategySummary: null,
      skillGapInsights: [],
      topicEnrichments: [],
    });

    try {
      const supabase = getSupabase();
      const assessmentBySkillId = new Map(
        (Array.isArray(assessments) ? assessments : []).map((a) => [
          a.skillId || a.skill_id,
          a,
        ])
      );

      const compactSkills = (Array.isArray(skills) ? skills : [])
        .slice(0, 40)
        .map((s) => {
          const a = assessmentBySkillId.get(s.id);
          return {
            skillName: s.skillName || s.skill_name,
            category: s.category,
            requirementType: s.requirementType || s.requirement_type || "required",
            priority: s.priority || "high",
            learningStatus: a?.learningStatus || "unknown",
            evidenceSummary: a?.evidenceSummary || "",
          };
        });

      const compactTopics = (plan?.modules || [])
        .flatMap((m) =>
          (m.topics || []).map((t) => ({
            topicName: t.topicName,
            phaseKey: m.phaseKey,
            learningStatus: t.learningStatus,
            priority: t.priority,
            relatedRounds: Array.isArray(t.relatedRounds) ? t.relatedRounds : [],
          }))
        )
        .slice(0, 45);

      const { data, error } = await invokeEdgeWithTimeout(
        supabase,
        {
          action: "enrich_roadmap",
          companyName,
          jobRole,
          jobDescription: String(jobDescription || "").slice(0, 6000),
          skills: compactSkills,
          rounds: (Array.isArray(rounds) ? rounds : []).slice(0, 20).map((r) => ({
            roundName: r.roundName || r.round_name,
            roundType: r.roundType || r.round_type,
            expectedDifficulty: r.expectedDifficulty || "medium",
          })),
          topics: compactTopics,
        },
        timeoutMs
      );

      if (error || !data || data.error) {
        const classified = classifyEdgeError({ error, data });
        return fallbackResult(
          classified.reason,
          "Generated using PlacementPilot's rule-based roadmap engine because Gemini AI enrichment was unavailable."
        );
      }

      if (
        typeof data !== "object" ||
        Array.isArray(data) ||
        (!Array.isArray(data.topicEnrichments) &&
          !Array.isArray(data.skillGapInsights) &&
          typeof data.strategySummary !== "string")
      ) {
        return fallbackResult(
          "malformed_output",
          "Generated using PlacementPilot's rule-based roadmap engine because AI enrichment returned malformed data."
        );
      }

      return {
        enriched: true,
        provider: data.provider || "gemini",
        model: data.model || null,
        fallbackUsed: false,
        fallbackReason: null,
        notice: null,
        strategySummary:
          typeof data.strategySummary === "string" && data.strategySummary.trim()
            ? data.strategySummary.trim()
            : null,
        skillGapInsights: Array.isArray(data.skillGapInsights)
          ? data.skillGapInsights
          : [],
        topicEnrichments: Array.isArray(data.topicEnrichments)
          ? data.topicEnrichments
          : [],
      };
    } catch (err) {
      const classified = classifyEdgeError({ caughtError: err });
      return fallbackResult(
        classified.reason,
        "Generated using PlacementPilot's rule-based roadmap engine because Gemini AI enrichment could not complete."
      );
    }
  })();

  inFlightEnrichments.set(dedupeKey, runPromise);
  try {
    return await runPromise;
  } finally {
    inFlightEnrichments.delete(dedupeKey);
  }
}
