import { createClient } from "@supabase/supabase-js";
import { AppError } from "../shared/errors.js";
import { setSupabaseClient } from "../shared/supabaseRegistry.js";

function normalizeEnvValue(value) {
  return typeof value === "string" ? value.trim() : "";
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Validates public Supabase environment variables from Vite's environment.
 * Supports VITE_SUPABASE_PUBLISHABLE_KEY and VITE_SUPABASE_ANON_KEY.
 * Never reads or accepts secret/service-role keys in browser code.
 * @param {Record<string, unknown>} [env]
 * @returns {{ isValid: boolean, url: string, key: string, error: AppError | null }}
 */
export function validateSupabaseEnv(env = import.meta.env) {
  const url = normalizeEnvValue(env?.VITE_SUPABASE_URL);
  const publishableKey = normalizeEnvValue(env?.VITE_SUPABASE_PUBLISHABLE_KEY);
  const anonKey = normalizeEnvValue(env?.VITE_SUPABASE_ANON_KEY);
  const key = publishableKey || anonKey;

  if (!url && !key) {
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

  if (!url) {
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

  if (!isValidHttpUrl(url)) {
    return {
      isValid: false,
      url,
      key,
      error: new AppError(
        "Authentication service is misconfigured. VITE_SUPABASE_URL must be a valid http(s) URL.",
        { code: "SUPABASE_NOT_CONFIGURED" }
      ),
    };
  }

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
