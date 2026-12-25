import { afterEach, describe, expect, it, vi } from "vitest";
import { readSessionResponse, startSessionRequest } from "./session-request.js";

const account = "/api/auth/session";
const admin = "/api/admin/session";

afterEach(() => vi.unstubAllGlobals());

describe("initial session request", () => {
  it.each([account, admin] as const)("starts %s immediately, consumes it once and refreshes independently", async endpoint => {
    const initial = new Response("initial");
    const fresh = new Response("fresh");
    const fetch = vi.fn().mockResolvedValueOnce(initial).mockResolvedValueOnce(fresh);
    vi.stubGlobal("fetch", fetch);
    startSessionRequest(endpoint);
    expect(fetch).toHaveBeenCalledWith(endpoint, {
      cache: "no-store", credentials: "same-origin", signal: expect.any(AbortSignal)
    });
    const { signal } = new AbortController();
    expect(await readSessionResponse(endpoint, signal)).toBe(initial);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(await readSessionResponse(endpoint, signal)).toBe(fresh);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("does not consume an account response in the admin route", async () => {
    vi.stubGlobal("fetch", vi.fn(async (path: string) => new Response(path)));
    startSessionRequest(account);
    const { signal } = new AbortController();
    expect(await (await readSessionResponse(admin, signal)).text()).toBe(admin);
    expect(await (await readSessionResponse(account, signal)).text()).toBe(account);
  });

  it("ignores a discarded StrictMode effect without losing the pending response", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response());
    vi.stubGlobal("fetch", fetch);
    startSessionRequest(account);
    const controller = new AbortController();
    const discarded = readSessionResponse(account, controller.signal);
    controller.abort();
    await expect(discarded).rejects.toMatchObject({ name: "AbortError" });
    await readSessionResponse(account, new AbortController().signal);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("surfaces a failed request and leaves a retry uncached", async () => {
    const fetch = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(new Response());
    vi.stubGlobal("fetch", fetch);
    startSessionRequest(admin);
    const { signal } = new AbortController();
    await expect(readSessionResponse(admin, signal)).rejects.toThrow("Session unavailable");
    expect((await readSessionResponse(admin, signal)).ok).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
