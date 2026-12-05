/**
 * Sanitizes an uploaded filename into a safe ASCII slug.
 * @param {string} filename
 * @returns {string}
 */
export function sanitizeFilename(filename) {
  if (typeof filename !== "string" || !filename.trim()) {
    return "file";
  }

  const trimmed = filename.trim();
  const lastDot = trimmed.lastIndexOf(".");
  const hasExt = lastDot > 0 && lastDot < trimmed.length - 1;
  const rawBase = hasExt ? trimmed.slice(0, lastDot) : trimmed;
  const rawExt = hasExt ? trimmed.slice(lastDot + 1) : "";

  const cleanBase = rawBase
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);

  const cleanExt = rawExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 12);

  const base = cleanBase || "file";
  return cleanExt ? `${base}.${cleanExt}` : base;
}
