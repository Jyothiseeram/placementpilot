export const BASE_CORS_HEADERS = {
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

/**
 * Normalizes a single HTTP/HTTPS origin string without allowing wildcards,
 * embedded credentials, paths, queries, or fragments.
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeOrigin(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().replace(/\/+$/, "");
  if (!trimmed || trimmed === "*" || /\s/.test(trimmed)) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    if (
      (parsed.pathname && parsed.pathname !== "/") ||
      parsed.search ||
      parsed.hash
    ) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Builds an exact-match origin allowlist exclusively from comma-separated
 * ALLOWED_ORIGINS. Absent or empty values yield an empty allowlist.
 * @param {string | undefined | null} rawEnvValue
 * @returns {Set<string>}
 */
export function parseAllowedOrigins(rawEnvValue) {
  const allowed = new Set();
  if (typeof rawEnvValue !== "string" || !rawEnvValue.trim()) {
    return allowed;
  }

  for (const part of rawEnvValue.split(",")) {
    const normalized = normalizeOrigin(part);
    if (normalized) {
      allowed.add(normalized);
    }
  }

  return allowed;
}

/**
 * Resolves CORS headers for an incoming request without ever emitting wildcard '*'.
 * Browser requests carrying an untrusted Origin fail closed.
 * @param {string | null | undefined} requestOrigin
 * @param {Set<string>} allowedOrigins
 * @returns {{ allowed: boolean, origin: string | null, headers: Record<string, string> }}
 */
export function resolveCorsPolicy(requestOrigin, allowedOrigins) {
  if (!requestOrigin) {
    return {
      allowed: true,
      origin: null,
      headers: { ...BASE_CORS_HEADERS },
    };
  }

  const normalized = normalizeOrigin(requestOrigin);
  if (normalized && allowedOrigins instanceof Set && allowedOrigins.has(normalized)) {
    return {
      allowed: true,
      origin: normalized,
      headers: {
        ...BASE_CORS_HEADERS,
        "Access-Control-Allow-Origin": normalized,
        Vary: "Origin",
      },
    };
  }

  return {
    allowed: false,
    origin: null,
    headers: { Vary: "Origin" },
  };
}

/**
 * Verifies the authenticated caller has an existing, active profile row.
 * Fails closed on query errors, missing profile, or is_active !== true.
 * @param {object} supabaseClient
 * @param {string} userId
 * @returns {Promise<{ allowed: boolean, status?: number, code?: string, error?: string, profile?: object }>}
 */
export async function verifyActiveCallerProfile(supabaseClient, userId) {
  if (!supabaseClient || !userId) {
    return {
      allowed: false,
      status: 403,
      code: "ACCOUNT_INACTIVE",
      error: "Account is inactive or unavailable.",
    };
  }

  try {
    const { data, error } = await supabaseClient
      .from("profiles")
      .select("id, is_active")
      .eq("id", userId)
      .maybeSingle();

    if (error || !data || data.is_active !== true) {
      return {
        allowed: false,
        status: 403,
        code: "ACCOUNT_INACTIVE",
        error: "Account is inactive or unavailable.",
      };
    }

    return { allowed: true, profile: data };
  } catch {
    return {
      allowed: false,
      status: 403,
      code: "ACCOUNT_INACTIVE",
      error: "Account is inactive or unavailable.",
    };
  }
}

/**
 * Builds the OpenAI chat-completions messages array including the prompt-safety
 * system instruction used for Gemini.
 * @param {{ systemInstruction?: string, prompt: string }} params
 */
export function buildOpenAiMessages({ systemInstruction, prompt }) {
  const safeSystemInstruction =
    typeof systemInstruction === "string" && systemInstruction.trim()
      ? systemInstruction.trim()
      : "Return strictly valid JSON matching the requested schema.";

  return [
    {
      role: "system",
      content: safeSystemInstruction,
    },
    {
      role: "user",
      content: prompt,
    },
  ];
}
