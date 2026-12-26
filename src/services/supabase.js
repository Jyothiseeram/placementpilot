import { createClient } from "@supabase/supabase-js";
import { AppError } from "../shared/errors.js";
import { setSupabaseClient } from "../shared/supabaseRegistry.js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabasePublishableKey
);

/**
 * Browser Supabase client instance, or null when required env vars are not set.
 */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        // AuthCallback and ResetPassword own ?code= PKCE exchange explicitly to avoid StrictMode/init races.
        detectSessionInUrl: false,
        flowType: "pkce",
      },
    })
  : null;

if (supabase) {
  setSupabaseClient(supabase);
}

/**
 * Ensures the Supabase client is configured and registered before executing auth requests.
 * @returns {import("@supabase/supabase-js").SupabaseClient}
 */
export function ensureSupabaseConfigured() {
  if (!supabase) {
    throw new AppError(
      "Authentication service is not configured. Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY.",
      { code: "SUPABASE_NOT_CONFIGURED" }
    );
  }
  setSupabaseClient(supabase);
  return supabase;
}
