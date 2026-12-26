/**
 * Computes 1–2 uppercase initials from a student's name or email.
 * @param {string} nameOrEmail
 * @returns {string}
 */
export function getProfileInitials(nameOrEmail) {
  const clean = typeof nameOrEmail === "string" ? nameOrEmail.trim() : "";
  if (!clean) return "ST";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}
