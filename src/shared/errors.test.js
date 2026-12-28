import { describe, expect, it } from "vitest";
import {
  AppError,
  isNetworkFetchError,
  isNonRetryableQueryError,
  toAppError,
} from "./errors.js";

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

  it("normalizes browser and PostgREST TypeError: Failed to fetch into NETWORK_ERROR", () => {
    const rawTypeError = new TypeError("Failed to fetch");
    expect(isNetworkFetchError(rawTypeError)).toBe(true);

    const fromTypeError = toAppError(rawTypeError);
    expect(fromTypeError.code).toBe("NETWORK_ERROR");
    expect(fromTypeError.status).toBe(0);
    expect(fromTypeError.message).toMatch(/unable to reach the server/i);

    const postgrestFetchError = {
      message: "TypeError: Failed to fetch",
      details: "",
      hint: "",
      code: "",
      status: 0,
    };
    const fromPostgrest = toAppError(postgrestFetchError);
    expect(fromPostgrest.code).toBe("NETWORK_ERROR");
    expect(fromPostgrest.message).not.toMatch(/^TypeError:/);
  });

  it("identifies non-retryable query errors cleanly", () => {
    expect(isNonRetryableQueryError({ code: "NETWORK_ERROR" })).toBe(true);
    expect(isNonRetryableQueryError({ code: "SUPABASE_NOT_CONFIGURED" })).toBe(true);
    expect(isNonRetryableQueryError({ code: "UNAUTHENTICATED", status: 401 })).toBe(true);
    expect(isNonRetryableQueryError({ status: 404 })).toBe(true);
    expect(isNonRetryableQueryError({ status: 500, code: "500" })).toBe(false);
  });
});
