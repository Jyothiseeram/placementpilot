import { afterEach, describe, expect, it } from "vitest";
import {
  getSupabase,
  resetSupabaseClient,
  setSupabaseClient,
} from "./supabaseRegistry.js";

describe("supabaseRegistry", () => {
  afterEach(() => {
    resetSupabaseClient();
  });

  it("throws a clear error if getSupabase is called before registration", () => {
    expect(() => getSupabase()).toThrow(/not registered/i);
  });

  it("returns the registered client after setSupabaseClient", () => {
    const fakeClient = { auth: {}, from: () => {} };
    setSupabaseClient(fakeClient);
    expect(getSupabase()).toBe(fakeClient);
  });

  it("rejects invalid client values", () => {
    expect(() => setSupabaseClient(null)).toThrow(/valid Supabase client/i);
  });
});
