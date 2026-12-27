let registeredClient = null;

/**
 * Registers the platform-specific Supabase client (web or mobile).
 * Must be called once at app startup before any shared service runs.
 * @param {object} client
 */
export function setSupabaseClient(client) {
  if (!client || typeof client !== "object") {
    throw new Error("setSupabaseClient requires a valid Supabase client instance.");
  }
  registeredClient = client;
}

/**
 * Returns the registered Supabase client or throws a clear setup error.
 * @returns {object}
 */
export function getSupabase() {
  if (!registeredClient) {
    throw new Error(
      "Supabase client is not registered. Call setSupabaseClient(client) during application startup before invoking shared services."
    );
  }
  return registeredClient;
}

/**
 * Returns whether a Supabase client instance is currently registered.
 * @returns {boolean}
 */
export function hasSupabaseClient() {
  return Boolean(registeredClient);
}

/**
 * Clears the registered client (intended for isolated unit tests).
 */
export function resetSupabaseClient() {
  registeredClient = null;
}
