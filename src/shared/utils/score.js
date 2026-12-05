/**
 * Clamps a numeric score into the inclusive [0, 100] range.
 * @param {number} value
 * @returns {number}
 */
export function clampPercentage(value) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Computes completion percentage from completed and total counts.
 * @param {number} completed
 * @param {number} total
 * @returns {number}
 */
export function calculateCompletionRate(completed, total) {
  if (typeof total !== "number" || total <= 0 || typeof completed !== "number") {
    return 0;
  }
  return clampPercentage((completed / total) * 100);
}
