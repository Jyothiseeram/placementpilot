/**
 * Parses Supabase auth callback parameters from both URL query string and hash fragment.
 * Never persists tokens or passwords; returns transient values only for callback handling.
 * @param {string} search
 * @param {string} hash
 * @returns {{
 *   code: string,
 *   tokenHash: string,
 *   type: string,
 *   error: string,
 *   errorDescription: string,
 *   accessToken: string,
 *   refreshToken: string,
 *   hasRecoveryHashToken: boolean
 * }}
 */
export function parseAuthCallbackParams(search = "", hash = "") {
  const searchParams = new URLSearchParams(search);
  const normalizedHash = hash.startsWith("#") ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(normalizedHash);

  const code = searchParams.get("code") || "";
  const tokenHash =
    searchParams.get("token_hash") || hashParams.get("token_hash") || "";
  const type = searchParams.get("type") || hashParams.get("type") || "";
  const error = searchParams.get("error") || hashParams.get("error") || "";
  const errorDescription =
    searchParams.get("error_description") ||
    hashParams.get("error_description") ||
    "";
  const accessToken = hashParams.get("access_token") || "";
  const refreshToken = hashParams.get("refresh_token") || "";
  const hasRecoveryHashToken =
    type === "recovery" && Boolean(accessToken && refreshToken);

  return {
    code,
    tokenHash,
    type,
    error,
    errorDescription,
    accessToken,
    refreshToken,
    hasRecoveryHashToken,
  };
}
