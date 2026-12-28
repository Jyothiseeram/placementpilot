import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("supabase initialization & startup registration", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("creates exactly one client and registers it via setSupabaseClient using VITE_SUPABASE_PUBLISHABLE_KEY", async () => {
    const fakeClient = { auth: { getSession: vi.fn() }, from: vi.fn() };
    const createClientMock = vi.fn(() => fakeClient);

    vi.stubEnv("VITE_SUPABASE_URL", "https://example-project.supabase.co");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test_key");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "");
    vi.doMock("@supabase/supabase-js", () => ({
      createClient: createClientMock,
    }));

    const registry = await import("../shared/supabaseRegistry.js");
    registry.resetSupabaseClient();

    const supaModule = await import("./supabase.js");
    expect(supaModule.isSupabaseConfigured).toBe(true);
    expect(supaModule.supabase).toBe(fakeClient);
    expect(supaModule.getSupabaseConfigError()).toBeNull();
    expect(registry.hasSupabaseClient()).toBe(true);
    expect(registry.getSupabase()).toBe(fakeClient);

    // Calling initializeSupabase / ensureSupabaseConfigured again reuses the singleton
    registry.resetSupabaseClient();
    expect(registry.hasSupabaseClient()).toBe(false);
    expect(supaModule.initializeSupabase()).toBe(fakeClient);
    expect(supaModule.ensureSupabaseConfigured()).toBe(fakeClient);
    expect(createClientMock).toHaveBeenCalledTimes(1);
    expect(createClientMock).toHaveBeenCalledWith(
      "https://example-project.supabase.co",
      "sb_publishable_test_key",
      expect.objectContaining({
        auth: expect.objectContaining({
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          flowType: "pkce",
        }),
      })
    );
    expect(registry.getSupabase()).toBe(fakeClient);
  });

  it("supports VITE_SUPABASE_ANON_KEY fallback when VITE_SUPABASE_PUBLISHABLE_KEY is unset", async () => {
    const fakeClient = { auth: {}, from: vi.fn() };
    const createClientMock = vi.fn(() => fakeClient);

    vi.stubEnv("VITE_SUPABASE_URL", "https://example-project.supabase.co");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.anon");
    vi.doMock("@supabase/supabase-js", () => ({
      createClient: createClientMock,
    }));

    const registry = await import("../shared/supabaseRegistry.js");
    const supaModule = await import("./supabase.js");

    expect(supaModule.isSupabaseConfigured).toBe(true);
    expect(supaModule.supabase).toBe(fakeClient);
    expect(registry.getSupabase()).toBe(fakeClient);
    expect(createClientMock).toHaveBeenCalledWith(
      "https://example-project.supabase.co",
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.anon",
      expect.any(Object)
    );
  });

  it("does not create an invalid client and throws clear errors when env vars are missing or invalid", async () => {
    const createClientMock = vi.fn();

    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "");
    vi.doMock("@supabase/supabase-js", () => ({
      createClient: createClientMock,
    }));

    const registry = await import("../shared/supabaseRegistry.js");
    registry.resetSupabaseClient();
    const supaModule = await import("./supabase.js");

    expect(createClientMock).not.toHaveBeenCalled();
    expect(supaModule.isSupabaseConfigured).toBe(false);
    expect(supaModule.supabase).toBeNull();
    expect(registry.hasSupabaseClient()).toBe(false);

    const configError = supaModule.getSupabaseConfigError();
    expect(configError).toMatchObject({
      code: "SUPABASE_NOT_CONFIGURED",
    });
    expect(configError.message).toMatch(/VITE_SUPABASE_URL/);
    expect(() => supaModule.initializeSupabase()).toThrow(
      /VITE_SUPABASE_URL/
    );
    expect(() => supaModule.ensureSupabaseConfigured()).toThrow(
      /VITE_SUPABASE_URL/
    );

    expect(
      supaModule.validateSupabaseEnv({
        VITE_SUPABASE_URL: "not-a-valid-url",
        VITE_SUPABASE_ANON_KEY: "anon-key",
      }).error?.message
    ).toMatch(/valid http\(s\) URL/i);

    expect(
      supaModule.validateSupabaseEnv({
        VITE_SUPABASE_URL: "https://example.supabase.co",
        VITE_SUPABASE_PUBLISHABLE_KEY: "sb_secret_should_never_be_in_browser",
      }).error?.message
    ).toMatch(/secret or service-role key/i);

    expect(
      supaModule.validateSupabaseEnv(
        {
          VITE_SUPABASE_URL: "http://127.0.0.1:54321",
          VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_key",
        },
        { hostname: "placementpilot.vercel.app", protocol: "https:" }
      ).error
    ).toMatchObject({
      code: "SUPABASE_NOT_CONFIGURED",
      message: expect.stringMatching(/localhost address/i),
    });

    expect(
      supaModule.validateSupabaseEnv(
        {
          VITE_SUPABASE_URL: "http://example-project.supabase.co",
          VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_key",
        },
        { hostname: "placementpilot.vercel.app", protocol: "https:" }
      ).error
    ).toMatchObject({
      code: "SUPABASE_NOT_CONFIGURED",
      message: expect.stringMatching(/must use https:\/\//i),
    });

    expect(
      supaModule.validateSupabaseEnv({
        VITE_SUPABASE_URL: ' "https://example-project.supabase.co/" ',
        VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_key",
      })
    ).toMatchObject({
      isValid: true,
      url: "https://example-project.supabase.co",
    });
  });

  it("registers the Supabase client during bootstrapApp before React renders", async () => {
    const fakeClient = { auth: {}, from: vi.fn() };
    const createClientMock = vi.fn(() => fakeClient);

    vi.stubEnv("VITE_SUPABASE_URL", "https://example-project.supabase.co");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon-key-value");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    vi.doMock("@supabase/supabase-js", () => ({
      createClient: createClientMock,
    }));

    const registry = await import("../shared/supabaseRegistry.js");
    const { bootstrapApp } = await import("../main.jsx");

    // Simulate pre-render cleared state and verify bootstrapApp registers before renderApp runs
    registry.resetSupabaseClient();
    expect(registry.hasSupabaseClient()).toBe(false);

    const callOrder = [];
    bootstrapApp({
      renderApp: () => {
        callOrder.push("render");
        expect(registry.hasSupabaseClient()).toBe(true);
        expect(registry.getSupabase()).toBe(fakeClient);
      },
    });

    expect(callOrder).toEqual(["render"]);
    expect(createClientMock).toHaveBeenCalledTimes(1);
  });

  it("reports startup configuration errors via onError without crashing renderApp", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "");
    vi.doMock("@supabase/supabase-js", () => ({
      createClient: vi.fn(),
    }));

    const { bootstrapApp } = await import("../main.jsx");
    const onError = vi.fn();
    const renderApp = vi.fn();

    bootstrapApp({ onError, renderApp });

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0]).toMatchObject({
      code: "SUPABASE_NOT_CONFIGURED",
    });
    expect(renderApp).toHaveBeenCalledTimes(1);
  });
});
