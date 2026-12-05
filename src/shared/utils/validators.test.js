import { describe, expect, it } from "vitest";
import {
  isValidEmail,
  isValidGraduationYear,
  isValidPassword,
} from "./validators.js";
import { sanitizeFilename } from "./sanitizeFilename.js";
import { calculateCompletionRate, clampPercentage } from "./score.js";

describe("shared utils", () => {
  it("validates emails, passwords, and graduation years", () => {
    expect(isValidEmail("student@example.com")).toBe(true);
    expect(isValidEmail("invalid-email")).toBe(false);
    expect(isValidPassword("secret123")).toBe(true);
    expect(isValidPassword("short")).toBe(false);
    expect(isValidGraduationYear(2027, 2026)).toBe(true);
    expect(isValidGraduationYear(1990, 2026)).toBe(false);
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
});
