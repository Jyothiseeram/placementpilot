import { DOMAINS } from "../constants/domains.js";
import { LIMITS } from "../constants/limits.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_DOMAIN_IDS = new Set(DOMAINS.map((domain) => domain.id));

/**
 * Checks whether a value is a non-empty string after trimming.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Validates a full name against non-empty and max-length rules.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidFullName(value) {
  return (
    isNonEmptyString(value) &&
    value.trim().length <= LIMITS.NAME_MAX_LENGTH
  );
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

/**
 * Evaluates client-side password strength for UX feedback only.
 * Server-side password policy is enforced independently by Supabase Auth.
 * @param {string} password
 * @returns {{
 *   score: number,
 *   maxScore: number,
 *   percentage: number,
 *   label: string,
 *   level: "empty" | "weak" | "fair" | "good" | "strong",
 *   checks: {
 *     minLength: boolean,
 *     hasLowercase: boolean,
 *     hasUppercase: boolean,
 *     hasNumber: boolean,
 *     hasSymbol: boolean,
 *   }
 * }}
 */
export function evaluatePasswordStrength(password) {
  const value = typeof password === "string" ? password : "";
  const checks = {
    minLength: value.length >= LIMITS.PASSWORD_MIN_LENGTH,
    hasLowercase: /[a-z]/.test(value),
    hasUppercase: /[A-Z]/.test(value),
    hasNumber: /\d/.test(value),
    hasSymbol: /[^A-Za-z0-9]/.test(value),
  };

  if (!value) {
    return {
      score: 0,
      maxScore: 4,
      percentage: 0,
      label: "",
      level: "empty",
      checks,
    };
  }

  const varietyCount = [
    checks.hasLowercase && checks.hasUppercase,
    checks.hasNumber,
    checks.hasSymbol,
  ].filter(Boolean).length;

  let score = 1;
  if (checks.minLength) {
    if (varietyCount >= 3 || (value.length >= 12 && varietyCount >= 2)) {
      score = 4;
    } else if (varietyCount === 2) {
      score = 3;
    } else if (varietyCount >= 1 || checks.hasLowercase || checks.hasUppercase) {
      score = 2;
    }
  }

  const labels = {
    1: { label: "Weak", level: "weak", percentage: 25 },
    2: { label: "Fair", level: "fair", percentage: 50 },
    3: { label: "Good", level: "good", percentage: 75 },
    4: { label: "Strong", level: "strong", percentage: 100 },
  };

  const meta = labels[score];
  return {
    score,
    maxScore: 4,
    percentage: meta.percentage,
    label: meta.label,
    level: meta.level,
    checks,
  };
}

/**
 * Validates login form inputs.
 * @param {{ email?: string, password?: string }} values
 */
export function validateLoginFields(values = {}) {
  const errors = {};

  if (!isValidEmail(values.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!isNonEmptyString(values.password)) {
    errors.password = "Please enter your password.";
  }

  return errors;
}

/**
 * Validates registration form inputs.
 * @param {{
 *   fullName?: string,
 *   email?: string,
 *   password?: string,
 *   confirmPassword?: string,
 *   graduationYear?: string | number,
 *   termsAccepted?: boolean
 * }} values
 */
export function validateSignupFields(values = {}) {
  const errors = {};

  if (!isNonEmptyString(values.fullName)) {
    errors.fullName = "Please enter your full name.";
  } else if (!isValidFullName(values.fullName)) {
    errors.fullName = `Full name must be ${LIMITS.NAME_MAX_LENGTH} characters or fewer.`;
  }

  if (!isValidEmail(values.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!isValidPassword(values.password)) {
    errors.password = `Password must be at least ${LIMITS.PASSWORD_MIN_LENGTH} characters.`;
  }

  if (!values.confirmPassword || values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  if (
    isNonEmptyString(values.graduationYear) &&
    !isValidGraduationYear(values.graduationYear)
  ) {
    errors.graduationYear = "Please enter a valid graduation year (e.g. 2027).";
  }

  if (!values.termsAccepted) {
    errors.termsAccepted = "Please accept the Terms of Service and Privacy Policy.";
  }

  return errors;
}

/**
 * Validates forgot-password form inputs.
 * @param {{ email?: string }} values
 */
export function validateForgotPasswordFields(values = {}) {
  const errors = {};
  if (!isValidEmail(values.email)) {
    errors.email = "Please enter a valid email address.";
  }
  return errors;
}

/**
 * Validates reset-password form inputs.
 * @param {{ password?: string, confirmPassword?: string }} values
 */
export function validateResetPasswordFields(values = {}) {
  const errors = {};

  if (!isValidPassword(values.password)) {
    errors.password = `Password must be at least ${LIMITS.PASSWORD_MIN_LENGTH} characters.`;
  }

  if (!values.confirmPassword || values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

/**
 * Checks whether a value is a safe http:// or https:// URL.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidHttpUrl(value) {
  if (!isNonEmptyString(value)) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Validates student academic/identity profile fields before updating public.profiles.
 * @param {{
 *   fullName?: string,
 *   collegeName?: string,
 *   branch?: string,
 *   graduationYear?: string | number | null,
 *   avatarUrl?: string
 * }} values
 */
export function validateProfileFields(values = {}) {
  const errors = {};

  if (!isNonEmptyString(values.fullName)) {
    errors.fullName = "Please enter your full name.";
  } else if (!isValidFullName(values.fullName)) {
    errors.fullName = `Full name must be ${LIMITS.NAME_MAX_LENGTH} characters or fewer.`;
  }

  if (isNonEmptyString(values.collegeName) && values.collegeName.trim().length > 150) {
    errors.collegeName = "College name must be 150 characters or fewer.";
  }

  if (isNonEmptyString(values.branch) && values.branch.trim().length > 100) {
    errors.branch = "Branch must be 100 characters or fewer.";
  }

  if (
    values.graduationYear !== undefined &&
    values.graduationYear !== null &&
    String(values.graduationYear).trim() !== ""
  ) {
    const numericYear = Number(String(values.graduationYear).trim());
    if (!Number.isInteger(numericYear) || numericYear < 1990 || numericYear > 2100) {
      errors.graduationYear = "Graduation year must be a whole year between 1990 and 2100.";
    }
  }

  if (isNonEmptyString(values.avatarUrl)) {
    const trimmedUrl = values.avatarUrl.trim();
    if (!isValidHttpUrl(trimmedUrl)) {
      errors.avatarUrl = "Avatar URL must start with http:// or https://.";
    } else if (trimmedUrl.length > 500) {
      errors.avatarUrl = "Avatar URL must be 500 characters or fewer.";
    }
  }

  return errors;
}

/**
 * Validates student preparation preferences matching public.student_preferences constraints.
 * @param {{
 *   targetRole?: string,
 *   targetGraduationMonth?: string | number | null,
 *   preferredDomains?: string[],
 *   dailyStudyMinutes?: string | number
 * }} values
 */
export function validatePreferencesFields(values = {}) {
  const errors = {};

  if (isNonEmptyString(values.targetRole) && values.targetRole.trim().length > 100) {
    errors.targetRole = "Target role must be 100 characters or fewer.";
  }

  if (
    values.targetGraduationMonth !== undefined &&
    values.targetGraduationMonth !== null &&
    String(values.targetGraduationMonth).trim() !== ""
  ) {
    const numericMonth = Number(String(values.targetGraduationMonth).trim());
    if (!Number.isInteger(numericMonth) || numericMonth < 1 || numericMonth > 12) {
      errors.targetGraduationMonth = "Please choose a valid graduation month (1–12).";
    }
  }

  const domains = Array.isArray(values.preferredDomains)
    ? values.preferredDomains
    : [];
  const hasInvalidDomain = domains.some((domain) => !VALID_DOMAIN_IDS.has(domain));
  if (hasInvalidDomain) {
    errors.preferredDomains = "One or more selected domains are invalid.";
  }

  const minutesRaw =
    values.dailyStudyMinutes === undefined || values.dailyStudyMinutes === null
      ? ""
      : String(values.dailyStudyMinutes).trim();
  const numericMinutes = Number(minutesRaw);
  if (
    minutesRaw === "" ||
    !Number.isInteger(numericMinutes) ||
    numericMinutes < 10 ||
    numericMinutes > 720
  ) {
    errors.dailyStudyMinutes =
      "Daily study goal must be a whole number between 10 and 720 minutes.";
  }

  return errors;
}

/**
 * Validates company application form inputs before submission.
 * @param {{
 *   companyName?: string,
 *   companyWebsite?: string,
 *   companyLogoUrl?: string,
 *   jobRole?: string,
 *   jobLocation?: string,
 *   applicationUrl?: string,
 *   applicationDate?: string,
 *   applicationDeadline?: string
 * }} values
 */
export function validateCompanyApplicationFields(values = {}) {
  const errors = {};

  if (!isNonEmptyString(values.companyName)) {
    errors.companyName = "Company name is required.";
  } else if (values.companyName.trim().length > 150) {
    errors.companyName = "Company name must be 150 characters or fewer.";
  }

  if (!isNonEmptyString(values.jobRole)) {
    errors.jobRole = "Job title / position is required.";
  } else if (values.jobRole.trim().length > 150) {
    errors.jobRole = "Job title / position must be 150 characters or fewer.";
  }

  if (isNonEmptyString(values.jobLocation) && values.jobLocation.trim().length > 150) {
    errors.jobLocation = "Job location must be 150 characters or fewer.";
  }

  const urlFields = [
    ["companyWebsite", "Company website"],
    ["companyLogoUrl", "Company logo URL"],
    ["applicationUrl", "Job application URL"],
  ];

  for (const [field, label] of urlFields) {
    if (isNonEmptyString(values[field])) {
      const trimmed = values[field].trim();
      if (!isValidHttpUrl(trimmed)) {
        errors[field] = `${label} must start with http:// or https://.`;
      } else if (trimmed.length > 500) {
        errors[field] = `${label} must be 500 characters or fewer.`;
      }
    }
  }

  if (
    isNonEmptyString(values.applicationDate) &&
    isNonEmptyString(values.applicationDeadline)
  ) {
    const applied = new Date(values.applicationDate);
    const deadline = new Date(values.applicationDeadline);
    if (
      !Number.isNaN(applied.getTime()) &&
      !Number.isNaN(deadline.getTime()) &&
      deadline < applied
    ) {
      errors.applicationDeadline =
        "Application deadline cannot be earlier than the application date.";
    }
  }

  return errors;
}
