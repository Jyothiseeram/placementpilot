import { describe, expect, it } from "vitest";
import { AppError, toAppError } from "./errors.js";

describe("errors", () => {
  it("preserves an existing AppError instance", () => {
    const original = new AppError("Custom failure", { code: "E_CUSTOM", status: 400 });
    expect(toAppError(original)).toBe(original);
  });

  it("normalizes plain error objects and strings", () => {
    const fromObject = toAppError({ message: "Unauthorized", code: "401", status: 401 });
    expect(fromObject).toBeInstanceOf(AppError);
    expect(fromObject.message).toBe("Unauthorized");
    expect(fromObject.code).toBe("401");
    expect(fromObject.status).toBe(401);

    const fromString = toAppError("Network timeout");
    expect(fromString.message).toBe("Network timeout");
  });
});
