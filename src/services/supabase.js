import { createClient } from "@supabase/supabase-js";
import { AppError } from "../shared/errors.js";
import { setSupabaseClient } from "../shared/supabaseRegistry.js";

function normalizeEnvValue(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function isLocalHostname(hostname = "") {
  const normalized = String(hostname).toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "0.0.0.0" ||
    normalized === "[::1]" ||
    normalized === "::1"
  );
}

function parseHttpUrl(value) {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function getRuntimeLocation(runtimeLocation) {
  if (runtimeLocation && typeof runtimeLocation === "object") {
    return runtimeLocation;
  }
  if (typeof window !== "undefined" && window.location) {
    return {
      hostname: window.location.hostname || "",
      protocol: window.location.protocol || "",
    };
  }
  return null;
}

/**
 * Validates public Supabase environment variables from Vite's environment.
 * Supports VITE_SUPABASE_PUBLISHABLE_KEY and VITE_SUPABASE_ANON_KEY.
 * Never reads or accepts secret/service-role keys in browser code.
 * @param {Record<string, unknown>} [env]
 * @param {{ hostname?: string, protocol?: string } | null} [runtimeLocation]
 * @returns {{ isValid: boolean, url: string, key: string, error: AppError | null }}
 */
export function validateSupabaseEnv(env = import.meta.env, runtimeLocation = null) {
  const rawUrl = normalizeEnvValue(env?.VITE_SUPABASE_URL).replace(/\/+$/, "");
  const publishableKey = normalizeEnvValue(env?.VITE_SUPABASE_PUBLISHABLE_KEY);
  const anonKey = normalizeEnvValue(env?.VITE_SUPABASE_ANON_KEY);
  const key = publishableKey || anonKey;

  if (!rawUrl && !key) {
    return {
      isValid: false,
      url: "",
      key: "",
      error: new AppError(
        "Authentication service is not configured. Missing VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY).",
        { code: "SUPABASE_NOT_CONFIGURED" }
      ),
    };
  }

  if (!rawUrl) {
    return {
      isValid: false,
      url: "",
      key,
      error: new AppError(
        "Authentication service is not configured. Missing VITE_SUPABASE_URL.",
        { code: "SUPABASE_NOT_CONFIGURED" }
      ),
    };
  }

  const parsedUrl = parseHttpUrl(rawUrl);
  if (!parsedUrl) {
    return {
      isValid: false,
      url: rawUrl,
      key,
      error: new AppError(
        "Authentication service is misconfigured. VITE_SUPABASE_URL must be a valid http(s) URL.",
        { code: "SUPABASE_NOT_CONFIGURED" }
      ),
    };
  }

  const loc = getRuntimeLocation(runtimeLocation);
  const runningOnNonLocalOrigin = Boolean(loc?.hostname && !isLocalHostname(loc.hostname));
  if (runningOnNonLocalOrigin && isLocalHostname(parsedUrl.hostname)) {
    return {
      isValid: false,
      url: rawUrl,
      key,
      error: new AppError(
        "Supabase is misconfigured for production: VITE_SUPABASE_URL points to a localhost address. Configure your cloud Supabase project URL in Vercel environment variables.",
        { code: "SUPABASE_NOT_CONFIGURED" }
      ),
    };
  }

  if (
    runningOnNonLocalOrigin &&
    loc?.protocol === "https:" &&
    parsedUrl.protocol !== "https:"
  ) {
    return {
      isValid: false,
      url: rawUrl,
      key,
      error: new AppError(
        "Supabase is misconfigured for production: VITE_SUPABASE_URL must use https:// when served over HTTPS.",
        { code: "SUPABASE_NOT_CONFIGURED" }
      ),
    };
  }

  const url = rawUrl;

  if (!key) {
    return {
      isValid: false,
      url,
      key: "",
      error: new AppError(
        "Authentication service is not configured. Missing VITE_SUPABASE_PUBLISHABLE_KEY or VITE_SUPABASE_ANON_KEY.",
        { code: "SUPABASE_NOT_CONFIGURED" }
      ),
    };
  }

  if (key.startsWith("sb_secret_") || key.toLowerCase().includes("service_role")) {
    return {
      isValid: false,
      url,
      key: "",
      error: new AppError(
        "Invalid Supabase frontend configuration. Do not use a secret or service-role key in browser code.",
        { code: "SUPABASE_NOT_CONFIGURED" }
      ),
    };
  }

  return {
    isValid: true,
    url,
    key,
    error: null,
  };
}

let supabaseClient = null;
let supabaseConfigError = null;

function createOrGetSupabaseClient() {
  const validation = validateSupabaseEnv(import.meta.env);
  if (!validation.isValid) {
    supabaseConfigError = validation.error;
    throw validation.error;
  }

  supabaseConfigError = null;

  if (!supabaseClient) {
    supabaseClient = createClient(validation.url, validation.key, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        // AuthCallback and ResetPassword own ?code= PKCE exchange explicitly to avoid StrictMode/init races.
        detectSessionInUrl: false,
        flowType: "pkce",
      },
    });
  }

  return supabaseClient;
}

const initialValidation = validateSupabaseEnv(import.meta.env);
if (initialValidation.isValid) {
  supabaseClient = createOrGetSupabaseClient();
  setSupabaseClient(supabaseClient);
} else {
  supabaseConfigError = initialValidation.error;
}

export const isSupabaseConfigured = initialValidation.isValid;

/**
 * Single browser Supabase client instance, or null when required env vars are missing/invalid.
 */
export const supabase = supabaseClient;

/**
 * Returns the initialization configuration error if Supabase env vars are missing or invalid.
 * @returns {AppError | null}
 */
export function getSupabaseConfigError() {
  return supabaseConfigError;
}

/**
 * Initializes the singleton Supabase client (if configured) and registers it
 * in the shared registry before React renders or shared services execute.
 * @returns {import("@supabase/supabase-js").SupabaseClient}
 */
export function initializeSupabase() {
  const client = createOrGetSupabaseClient();
  setSupabaseClient(client);
  return client;
}

/**
 * Ensures the Supabase client is configured and registered before executing auth requests.
 * @returns {import("@supabase/supabase-js").SupabaseClient}
 */
export function ensureSupabaseConfigured() {
  return initializeSupabase();
}
