/**
 * Normalized application error used across shared services and UI error states.
 */
export class AppError extends Error {
  /**
   * @param {string} message
   * @param {{ code?: string, status?: number, cause?: unknown, details?: unknown }} [options]
   */
  constructor(message, options = {}) {
    super(message || "An unexpected error occurred.");
    this.name = "AppError";
    this.code = options.code || "UNKNOWN_ERROR";
    this.status = options.status ?? null;
    this.cause = options.cause;
    this.details = options.details ?? null;
  }
}

const NETWORK_FETCH_ERROR_PATTERN =
  /^(?:typeerror:\s*)?failed to fetch$|networkerror when attempting to fetch resource|load failed|failed to send a request to the edge function|network request failed/i;

const NON_RETRYABLE_ERROR_CODES = new Set([
  "SUPABASE_NOT_CONFIGURED",
  "UNAUTHENTICATED",
  "SESSION_EXPIRED",
  "FORBIDDEN",
  "NOT_FOUND",
  "VALIDATION_ERROR",
  "DUPLICATE_APPLICATION",
  "CONFIRMATION_REQUIRED",
  "INVALID_CREDENTIALS",
  "EMAIL_NOT_CONFIRMED",
]);

/**
 * Returns true when an error represents a browser/SDK network fetch failure
 * (e.g., TypeError: Failed to fetch, offline, CORS failure, or unreachable backend).
 * @param {unknown} error
 * @returns {boolean}
 */
export function isNetworkFetchError(error) {
  if (!error || typeof error !== "object") {
    return typeof error === "string" && NETWORK_FETCH_ERROR_PATTERN.test(error.trim());
  }

  const maybeErr = /** @type {Record<string, unknown>} */ (error);
  const name = typeof maybeErr.name === "string" ? maybeErr.name : "";
  const message =
    typeof maybeErr.message === "string" ? maybeErr.message.trim() : "";

  if (
    name === "AuthRetryableFetchError" ||
    name === "FunctionsFetchError" ||
    (error instanceof TypeError && /fetch/i.test(message))
  ) {
    return true;
  }

  return NETWORK_FETCH_ERROR_PATTERN.test(message);
}

/**
 * Returns true when retrying a failed query is futile or already handled downstream
 * (e.g., configuration errors, auth failures, client validation errors, or transport errors
 * already retried by the Supabase PostgREST client).
 * @param {unknown} error
 * @returns {boolean}
 */
export function isNonRetryableQueryError(error) {
  if (!error || typeof error !== "object") return false;
  const maybeErr = /** @type {Record<string, unknown>} */ (error);
  const code = typeof maybeErr.code === "string" ? maybeErr.code : "";
  const status = typeof maybeErr.status === "number" ? maybeErr.status : null;

  if (NON_RETRYABLE_ERROR_CODES.has(code) || code === "NETWORK_ERROR") {
    return true;
  }

  if (isNetworkFetchError(error)) {
    return true;
  }

  if (status !== null && status >= 400 && status < 500 && status !== 408 && status !== 429) {
    return true;
  }

  return false;
}

/**
 * Converts an unknown thrown value or Supabase-style error object into an AppError.
 * @param {unknown} error
 * @param {string} [fallbackMessage]
 * @returns {AppError}
 */
export function toAppError(error, fallbackMessage = "Something went wrong. Please try again.") {
  if (error instanceof AppError) {
    return error;
  }

  if (isNetworkFetchError(error)) {
    return new AppError(
      "Unable to reach the server. Please check your internet connection and verify that your Supabase deployment configuration is reachable, then try again.",
      {
        code: "NETWORK_ERROR",
        status: 0,
        cause: error,
      }
    );
  }

  if (error && typeof error === "object") {
    const maybeErr = /** @type {Record<string, unknown>} */ (error);
    const message =
      typeof maybeErr.message === "string" && maybeErr.message.trim()
        ? maybeErr.message
        : fallbackMessage;
    const code =
      typeof maybeErr.code === "string" && maybeErr.code.trim()
        ? maybeErr.code
        : "UNKNOWN_ERROR";
    const status = typeof maybeErr.status === "number" ? maybeErr.status : null;

    return new AppError(message, {
      code,
      status,
      cause: error,
      details: maybeErr.details ?? null,
    });
  }

  if (typeof error === "string" && error.trim()) {
    return new AppError(error, { cause: error });
  }

  return new AppError(fallbackMessage, { cause: error });
}
