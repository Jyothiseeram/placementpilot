import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  buildOpenAiMessages,
  normalizeOrigin,
  parseAllowedOrigins,
  resolveCorsPolicy,
  verifyActiveCallerProfile,
} from "./securityHelpers.js";

describe("analyze-job-application Edge Function security helpers", () => {
  describe("normalizeOrigin & parseAllowedOrigins", () => {
    it("produces an empty allowlist when ALLOWED_ORIGINS is absent or empty", () => {
      expect(parseAllowedOrigins(undefined).size).toBe(0);
      expect(parseAllowedOrigins(null).size).toBe(0);
      expect(parseAllowedOrigins("").size).toBe(0);
      expect(parseAllowedOrigins("   ,  ").size).toBe(0);
    });

    it("builds allowlist exclusively from configured origins without auto-including localhost", () => {
      const allowed = parseAllowedOrigins(
        "https://placementpilot.vercel.app/, https://app.placementpilot.in "
      );

      expect(allowed.size).toBe(2);
      expect(allowed.has("https://placementpilot.vercel.app")).toBe(true);
      expect(allowed.has("https://app.placementpilot.in")).toBe(true);
      expect(allowed.has("http://localhost:5173")).toBe(false);
      expect(allowed.has("http://127.0.0.1:5173")).toBe(false);
    });

    it("accepts explicitly configured localhost origins for local development", () => {
      const allowed = parseAllowedOrigins(
        "http://localhost:5173, http://127.0.0.1:5173/"
      );

      expect(allowed.size).toBe(2);
      expect(allowed.has("http://localhost:5173")).toBe(true);
      expect(allowed.has("http://127.0.0.1:5173")).toBe(true);
    });

    it("rejects wildcard '*', credentials, paths, queries, fragments, and non-HTTP origins", () => {
      expect(normalizeOrigin("*")).toBeNull();
      expect(normalizeOrigin("https://user:pass@evil.example")).toBeNull();
      expect(normalizeOrigin("https://user@evil.example")).toBeNull();
      expect(normalizeOrigin("https://evil.example/path")).toBeNull();
      expect(normalizeOrigin("https://evil.example?a=1")).toBeNull();
      expect(normalizeOrigin("https://evil.example#hash")).toBeNull();
      expect(normalizeOrigin("javascript:alert(1)")).toBeNull();
      expect(normalizeOrigin("file://localhost")).toBeNull();

      const allowed = parseAllowedOrigins(
        "*, https://user:pass@evil.example, https://evil.example/path, https://evil.example?x=1, https://evil.example#frag, ftp://evil.example, https://good.example"
      );
      expect(allowed.size).toBe(1);
      expect(allowed.has("*")).toBe(false);
      expect(allowed.has("https://evil.example")).toBe(false);
      expect(allowed.has("https://good.example")).toBe(true);
    });
  });

  describe("resolveCorsPolicy", () => {
    it("accepts explicitly configured production origins without emitting wildcard '*'", () => {
      const allowed = parseAllowedOrigins("https://placementpilot.vercel.app");

      const prodRes = resolveCorsPolicy(
        "https://placementpilot.vercel.app",
        allowed
      );
      expect(prodRes.allowed).toBe(true);
      expect(prodRes.headers["Access-Control-Allow-Origin"]).toBe(
        "https://placementpilot.vercel.app"
      );
      expect(prodRes.headers.Vary).toBe("Origin");
    });

    it("rejects localhost when not configured and accepts localhost when explicitly configured", () => {
      const prodOnly = parseAllowedOrigins("https://placementpilot.vercel.app");
      const unconfiguredLocal = resolveCorsPolicy(
        "http://localhost:5173",
        prodOnly
      );
      expect(unconfiguredLocal.allowed).toBe(false);
      expect(
        unconfiguredLocal.headers["Access-Control-Allow-Origin"]
      ).toBeUndefined();

      const emptyAllowed = parseAllowedOrigins(undefined);
      const emptyLocal = resolveCorsPolicy(
        "http://127.0.0.1:5173",
        emptyAllowed
      );
      expect(emptyLocal.allowed).toBe(false);
      expect(
        emptyLocal.headers["Access-Control-Allow-Origin"]
      ).toBeUndefined();

      const localConfigured = parseAllowedOrigins(
        "http://localhost:5173, http://127.0.0.1:5173"
      );
      const allowedLocal = resolveCorsPolicy(
        "http://localhost:5173",
        localConfigured
      );
      expect(allowedLocal.allowed).toBe(true);
      expect(allowedLocal.headers["Access-Control-Allow-Origin"]).toBe(
        "http://localhost:5173"
      );
      expect(allowedLocal.headers.Vary).toBe("Origin");
    });

    it("retains existing server-to-server behavior when Origin header is absent", () => {
      const emptyAllowed = parseAllowedOrigins(undefined);
      const serverToServer = resolveCorsPolicy(null, emptyAllowed);

      expect(serverToServer.allowed).toBe(true);
      expect(
        serverToServer.headers["Access-Control-Allow-Origin"]
      ).toBeUndefined();
      expect(serverToServer.headers["Access-Control-Allow-Methods"]).toBe(
        "POST, OPTIONS"
      );
    });

    it("fails closed for unapproved browser origins", () => {
      const allowed = parseAllowedOrigins("https://placementpilot.vercel.app");

      for (const badOrigin of [
        "https://evil.example",
        "https://placementpilot-preview.vercel.app",
        "http://localhost:3000",
        "https://user:pass@placementpilot.vercel.app",
      ]) {
        const res = resolveCorsPolicy(badOrigin, allowed);
        expect(res.allowed).toBe(false);
        expect(res.headers["Access-Control-Allow-Origin"]).toBeUndefined();
      }
    });
  });

  describe("verifyActiveCallerProfile", () => {
    function createMockSupabase({ data = null, error = null } = {}) {
      const maybeSingle = vi.fn().mockResolvedValue({ data, error });
      const eq = vi.fn(() => ({ maybeSingle }));
      const select = vi.fn(() => ({ eq }));
      const from = vi.fn(() => ({ select }));
      return { from, select, eq, maybeSingle };
    }

    it("allows an existing active profile", async () => {
      const mockSb = createMockSupabase({
        data: { id: "u-1", is_active: true },
        error: null,
      });
      const res = await verifyActiveCallerProfile(mockSb, "u-1");
      expect(res.allowed).toBe(true);
      expect(mockSb.from).toHaveBeenCalledWith("profiles");
      expect(mockSb.eq).toHaveBeenCalledWith("id", "u-1");
    });

    it("fails closed when profile is inactive, missing, or query errors", async () => {
      const inactive = await verifyActiveCallerProfile(
        createMockSupabase({ data: { id: "u-1", is_active: false } }),
        "u-1"
      );
      expect(inactive).toMatchObject({
        allowed: false,
        status: 403,
        code: "ACCOUNT_INACTIVE",
      });

      const missing = await verifyActiveCallerProfile(
        createMockSupabase({ data: null }),
        "u-1"
      );
      expect(missing).toMatchObject({
        allowed: false,
        status: 403,
        code: "ACCOUNT_INACTIVE",
      });

      const errored = await verifyActiveCallerProfile(
        createMockSupabase({ error: { message: "DB error" } }),
        "u-1"
      );
      expect(errored).toMatchObject({
        allowed: false,
        status: 403,
        code: "ACCOUNT_INACTIVE",
      });

      const noUser = await verifyActiveCallerProfile(
        createMockSupabase({ data: { id: "u-1", is_active: true } }),
        ""
      );
      expect(noUser.allowed).toBe(false);
    });
  });

  describe("buildOpenAiMessages & Edge Function entrypoint wiring", () => {
    it("passes prompt-safety system instruction to OpenAI messages", () => {
      const messages = buildOpenAiMessages({
        systemInstruction: "UNTRUSTED_JOB_DESCRIPTION security instruction",
        prompt: "Analyze JD",
      });

      expect(messages).toEqual([
        {
          role: "system",
          content: "UNTRUSTED_JOB_DESCRIPTION security instruction",
        },
        {
          role: "user",
          content: "Analyze JD",
        },
      ]);
    });

    it("verifies index.js removes wildcard CORS and wires both system instructions to OpenAI", () => {
      const indexSource = fs.readFileSync(
        path.resolve("supabase/functions/analyze-job-application/index.js"),
        "utf8"
      );
      expect(indexSource).not.toContain('"Access-Control-Allow-Origin": "*"');
      expect(indexSource).toContain("verifyActiveCallerProfile");
      expect(indexSource).toContain("systemInstruction: ROADMAP_SYSTEM_INSTRUCTION");
      expect(indexSource).toContain("systemInstruction: JD_SYSTEM_INSTRUCTION");
    });
  });
});
