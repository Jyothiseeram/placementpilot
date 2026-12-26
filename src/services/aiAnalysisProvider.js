import { AppError } from "../shared/errors.js";
import { getSupabase } from "../shared/supabaseRegistry.js";
import {
  runDeterministicJobAnalysis,
  validateAndNormalizeAnalysis,
} from "./jobAnalysisEngine.js";

const inFlightRequests = new Map();
const DEFAULT_TIMEOUT_MS = 25000;

/**
 * Invokes the Supabase Edge Function `analyze-job-application` with timeout and
 * duplicate-request protection. Falls back transparently to deterministic JD
 * extraction ONLY when no external AI provider key is configured on the Edge Function
 * or the Edge Function runtime is unavailable in local dev.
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
      companyName: applicationInput.companyName,
      jobRole: applicationInput.jobRole,
      jobDescription: applicationInput.jobDescription || "",
      manualSkills: applicationInput.manualSkills || [],
      rounds: applicationInput.rounds || [],
    };

    try {
      const invokePromise = supabase.functions?.invoke
        ? supabase.functions.invoke("analyze-job-application", {
            body: requestPayload,
          })
        : Promise.resolve({
            data: null,
            error: {
              message: "Edge Functions client unavailable",
              status: 503,
            },
          });

      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => {
          reject(
            new AppError("Job analysis request timed out. Please try again.", {
              code: "AI_TIMEOUT",
              status: 504,
            })
          );
        }, timeoutMs);
      });

      const { data, error } = await Promise.race([invokePromise, timeoutPromise]);

      if (!error && data && !data.error) {
        return {
          ...validateAndNormalizeAnalysis(data, {
            manualSkills: applicationInput.manualSkills || [],
            rounds: applicationInput.rounds || [],
          }),
          fallbackUsed: false,
          notice: null,
        };
      }

      // Check if Edge Function is unconfigured or unavailable locally
      const status = error?.status || data?.status;
      const errCode = data?.code || error?.code;
      const errMsg = String(error?.message || data?.error || "");
      const isUnavailable =
        errCode === "AI_PROVIDER_NOT_CONFIGURED" ||
        status === 503 ||
        status === 404 ||
        /not configured|functionsfetcherror|failed to send a request|unavailable/i.test(
          errMsg
        );

      if (!isUnavailable && status && status >= 400 && status < 500 && status !== 404) {
        throw new AppError(errMsg || "Job analysis failed validation.", {
          code: errCode || "AI_ANALYSIS_ERROR",
          status,
        });
      }

      const deterministic = runDeterministicJobAnalysis(applicationInput);
      return {
        ...deterministic,
        fallbackUsed: true,
        notice:
          "Analyzed using PlacementPilot's deterministic JD extractor because no external AI API key is configured on the Edge Function. Review and refine extracted skills before generating your roadmap.",
      };
    } catch (err) {
      if (err instanceof AppError && err.code === "AI_TIMEOUT") {
        throw err;
      }
      if (err instanceof AppError && err.code === "INVALID_ANALYSIS_PAYLOAD") {
        throw err;
      }

      const deterministic = runDeterministicJobAnalysis(applicationInput);
      return {
        ...deterministic,
        fallbackUsed: true,
        notice:
          "External AI provider was unreachable; deterministic JD extraction was applied instead. Please review extracted skills.",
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
