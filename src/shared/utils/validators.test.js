import { describe, expect, it } from "vitest";
import {
  evaluatePasswordStrength,
  isValidEmail,
  isValidFullName,
  isValidGraduationYear,
  isValidHttpUrl,
  isValidPassword,
  validateForgotPasswordFields,
  validateLoginFields,
  validatePreferencesFields,
  validateProfileFields,
  validateResetPasswordFields,
  validateSignupFields,
} from "./validators.js";
import { sanitizeFilename } from "./sanitizeFilename.js";
import { calculateCompletionRate, clampPercentage } from "./score.js";

describe("shared utils", () => {
  it("validates names, emails, passwords, and graduation years", () => {
    expect(isValidFullName("Aarav Sharma")).toBe(true);
    expect(isValidFullName("   ")).toBe(false);
    expect(isValidFullName("A".repeat(101))).toBe(false);
    expect(isValidEmail("student@example.com")).toBe(true);
    expect(isValidEmail("invalid-email")).toBe(false);
    expect(isValidPassword("secret123")).toBe(true);
    expect(isValidPassword("short")).toBe(false);
    expect(isValidGraduationYear(2027, 2026)).toBe(true);
    expect(isValidGraduationYear(1990, 2026)).toBe(false);
  });

  it("evaluates password strength levels accurately", () => {
    expect(evaluatePasswordStrength("")).toMatchObject({
      score: 0,
      level: "empty",
      label: "",
    });
    expect(evaluatePasswordStrength("short")).toMatchObject({
      score: 1,
      level: "weak",
      label: "Weak",
    });
    expect(evaluatePasswordStrength("onlylower1")).toMatchObject({
      score: 2,
      level: "fair",
      label: "Fair",
    });
    expect(evaluatePasswordStrength("MixedCase1")).toMatchObject({
      score: 3,
      level: "good",
      label: "Good",
    });
    expect(evaluatePasswordStrength("StrongPass#1")).toMatchObject({
      score: 4,
      level: "strong",
      label: "Strong",
      checks: {
        minLength: true,
        hasLowercase: true,
        hasUppercase: true,
        hasNumber: true,
        hasSymbol: true,
      },
    });
  });

  it("validates login, signup, forgot-password, and reset-password forms", () => {
    expect(validateLoginFields({ email: "bad", password: "" })).toEqual({
      email: "Please enter a valid email address.",
      password: "Please enter your password.",
    });

    expect(
      validateSignupFields({
        fullName: "",
        email: "bad",
        password: "short",
        confirmPassword: "other",
        graduationYear: "1990",
        termsAccepted: false,
      })
    ).toEqual({
      fullName: "Please enter your full name.",
      email: "Please enter a valid email address.",
      password: "Password must be at least 8 characters.",
      confirmPassword: "Passwords do not match.",
      graduationYear: "Please enter a valid graduation year (e.g. 2027).",
      termsAccepted: "Please accept the Terms of Service and Privacy Policy.",
    });

    expect(validateForgotPasswordFields({ email: "" })).toEqual({
      email: "Please enter a valid email address.",
    });

    expect(
      validateResetPasswordFields({ password: "123", confirmPassword: "456" })
    ).toEqual({
      password: "Password must be at least 8 characters.",
      confirmPassword: "Passwords do not match.",
    });
  });

  it("sanitizes filenames safely", () => {
    expect(sanitizeFilename("My Resume (Final)!!.PDF")).toBe("my-resume-final.pdf");
    expect(sanitizeFilename("   ")).toBe("file");
  });

  it("clamps percentages and computes completion rates", () => {
    expect(clampPercentage(140)).toBe(100);
    expect(clampPercentage(-5)).toBe(0);
    expect(calculateCompletionRate(3, 4)).toBe(75);
    expect(calculateCompletionRate(1, 0)).toBe(0);
  });

  it("validates profile fields, safe http(s) avatar URLs, and study preferences", () => {
    expect(isValidHttpUrl("https://cdn.example.edu/avatar.png")).toBe(true);
    expect(isValidHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isValidHttpUrl("not-a-url")).toBe(false);

    expect(
      validateProfileFields({
        fullName: "   ",
        graduationYear: "1800",
        avatarUrl: "javascript:alert(1)",
      })
    ).toEqual({
      fullName: "Please enter your full name.",
      graduationYear: "Graduation year must be a whole year between 1990 and 2100.",
      avatarUrl: "Avatar URL must start with http:// or https://.",
    });

    expect(
      validateProfileFields({
        fullName: "Aarav Verma",
        collegeName: "NIT Test",
        branch: "Computer Science & Engineering",
        graduationYear: "2027",
        avatarUrl: "https://example.edu/a.png",
      })
    ).toEqual({});

    expect(
      validatePreferencesFields({
        targetGraduationMonth: "13",
        preferredDomains: ["coding", "invalid-domain"],
        dailyStudyMinutes: "5",
      })
    ).toEqual({
      targetGraduationMonth: "Please choose a valid graduation month (1–12).",
      preferredDomains: "One or more selected domains are invalid.",
      dailyStudyMinutes:
        "Daily study goal must be a whole number between 10 and 720 minutes.",
    });
  });
});
