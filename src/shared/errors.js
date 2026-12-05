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
