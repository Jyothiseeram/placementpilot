import { LIMITS } from "../constants/limits.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Checks whether a value is a non-empty string after trimming.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Validates an email address format.
 * @param {string} email
 * @returns {boolean}
 */
export function isValidEmail(email) {
  return isNonEmptyString(email) && EMAIL_PATTERN.test(email.trim());
}

/**
 * Validates password minimum length against shared LIMITS.
 * @param {string} password
 * @returns {boolean}
 */
export function isValidPassword(password) {
  return typeof password === "string" && password.length >= LIMITS.PASSWORD_MIN_LENGTH;
}

/**
 * Validates a student graduation year within a sensible range.
 * @param {number | string} year
 * @param {number} [currentYear]
 * @returns {boolean}
 */
export function isValidGraduationYear(year, currentYear = new Date().getFullYear()) {
  const numericYear = Number(year);
  return (
    Number.isInteger(numericYear) &&
    numericYear >= currentYear - 10 &&
    numericYear <= currentYear + 8
  );
}
