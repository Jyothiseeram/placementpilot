/**
 * Native Intl date and number formatting helpers (no external date library).
 */

/**
 * Formats an ISO date or Date instance using Intl.DateTimeFormat.
 * @param {string | number | Date | null | undefined} value
 * @param {Intl.DateTimeFormatOptions} [options]
 * @param {string} [locale]
 * @returns {string}
 */
export function formatDate(
  value,
  options = { year: "numeric", month: "short", day: "numeric" },
  locale = "en-IN"
) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat(locale, options).format(date);
}

/**
 * Formats a numeric value using Intl.NumberFormat.
 * @param {number | null | undefined} value
 * @param {Intl.NumberFormatOptions} [options]
 * @param {string} [locale]
 * @returns {string}
 */
export function formatNumber(value, options = {}, locale = "en-IN") {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "0";
  }
  return new Intl.NumberFormat(locale, options).format(value);
}

/**
 * Formats a ratio or percentage number (0–100) as a percentage string.
 * @param {number | null | undefined} percent
 * @returns {string}
 */
export function formatPercent(percent) {
  const safe = typeof percent === "number" && !Number.isNaN(percent) ? percent : 0;
  return `${Math.round(safe)}%`;
}
