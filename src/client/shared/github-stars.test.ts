import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { watchGithubStars, refreshGithubStars } from "./github-stars";

const NOW = Date.parse("2026-09-08T18:00:00.000Z");
beforeEach(() => { vi.useFakeTimers({ now: NOW }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

function snapshot(count: number) { return { count, checkedAt: new Date(NOW).toISOString() }; }
function fetcher(data: unknown = { full_name: "yuxino/Koma", stargazers_count: 9 }) {
  return vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(data), { status: 200 }));
}

describe("uncached GitHub star requests", () => {
  it("imports without window and leaves storage untouched during requests", async () => {
    const blocked = new Proxy({}, { get: () => { throw new Error("Storage must not be accessed"); } });
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("localStorage", blocked);
    vi.stubGlobal("sessionStorage", blocked);
    const request = fetcher(); vi.stubGlobal("fetch", request);
    vi.resetModules();
    const stars = await import("./github-stars");
    expect(request).not.toHaveBeenCalled();
    expect(await stars.refreshGithubStars()).toEqual(snapshot(9));
  });

  it("accepts the transferred repository response and requests fresh counts including zero", async () => {
    const request = fetcher({ full_name: "yuxino/Koma", stargazers_count: 0 });
    request.mockResolvedValueOnce(new Response(JSON.stringify({ full_name: "yuxino/Koma", stargazers_count: 7 })));
    expect(await refreshGithubStars({ fetcher: request, now: NOW })).toEqual(snapshot(7));
    expect(await refreshGithubStars({ fetcher: request, now: NOW })).toEqual(snapshot(0));
    expect(request).toHaveBeenCalledTimes(2);
    for (const call of request.mock.calls) expect(call).toEqual(["https://api.github.com/repos/yuxino/Koma", {
      headers: { Accept: "application/vnd.github+json" }, credentials: "omit", cache: "no-store", signal: expect.any(AbortSignal)
    }]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("rejects an absent repository name", async () => {
    expect(await refreshGithubStars({ fetcher: fetcher({ stargazers_count: 12 }) })).toBeNull();
  });

  it.each([
    { full_name: "somebody/else", stargazers_count: 20 },
    { full_name: null, stargazers_count: 20 },
    { full_name: "yuxino/Koma", stargazers_count: -1 },
    { full_name: "yuxino/Koma", stargazers_count: 2.2 },
    { full_name: "yuxino/Koma", stargazers_count: Number.MAX_SAFE_INTEGER + 1 },
    { full_name: "yuxino/Koma", stargazers_count: "20" },
    {}, null
  ])("returns unknown after an invalid response: %j", async data => {
    expect(await refreshGithubStars({ fetcher: fetcher(data) })).toBeNull();
  });

  it.each(["403", "network", "malformed-json"])("returns unknown on %s even after success, and never polls", async failure => {
    const request = fetcher();
    expect(await refreshGithubStars({ fetcher: request })).toEqual(snapshot(9));
    if (failure === "403") request.mockResolvedValue(new Response(null, { status: 403 }));
    if (failure === "network") request.mockRejectedValue(new Error("Offline"));
    if (failure === "malformed-json") request.mockResolvedValue(new Response("not-json"));
    expect(await refreshGithubStars({ fetcher: request })).toBeNull();
    await vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
    expect(request).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("bounds even a fetcher that ignores abort to five seconds", async () => {
    const request = vi.fn<typeof fetch>().mockImplementation(() => new Promise(() => {}));
    const pending = refreshGithubStars({ fetcher: request });
    await vi.advanceTimersByTimeAsync(4_999);
    expect(request.mock.calls[0][1]?.signal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await pending).toBeNull();
    expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("also times out a stalled response body and ignores its late success", async () => {
    let finish!: (value: unknown) => void;
    const request = vi.fn<typeof fetch>().mockResolvedValue({ ok: true, json: () => new Promise(resolve => { finish = resolve; }) } as Response);
    const pending = refreshGithubStars({ fetcher: request });
    await vi.advanceTimersByTimeAsync(5_000);
    expect(await pending).toBeNull();
    finish({ full_name: "yuxino/Koma", stargazers_count: 999 });
    await Promise.resolve(); await Promise.resolve();
    request.mockRejectedValue(new Error("Offline"));
    expect(await refreshGithubStars({ fetcher: request })).toBeNull();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("handles external cancellation immediately and cleans up its timer", async () => {
    const controller = new AbortController();
    const request = vi.fn<typeof fetch>().mockImplementation(() => new Promise(() => {}));
    const pending = refreshGithubStars({ fetcher: request, signal: controller.signal });
    controller.abort();
    expect(await pending).toBeNull();
    expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    request.mockClear();
    expect(await refreshGithubStars({ fetcher: request, signal: controller.signal })).toBeNull();
    expect(request).not.toHaveBeenCalled();
  });
});

it("accepts repository name casing and displays exact counts in the guide and in the app", async () => {
  const { describeStars } = await import("./github-stars");
  const stars = await refreshGithubStars({ fetcher: fetcher({ full_name: "YUXINO/koma", stargazers_count: 1262 }) });
  expect(stars).toEqual(snapshot(1262));
  expect(describeStars(stars, "en").count).toBe("1,262");
  expect(describeStars(stars, "zh").label).toContain("1,262");
});

it("shares zero across navigation, cools down on failure and recovers when visible", async () => {
  const doc = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal("document", doc);
  let value = "";
  vi.stubGlobal("sessionStorage", { getItem: () => value, setItem: (_: string, data: string) => { value = data; } });
  const request = fetcher({ full_name: "Yuxino/KOMA", stargazers_count: 0 });
  vi.stubGlobal("fetch", request);
  const render = vi.fn();
  const stop = watchGithubStars(render);
  await vi.advanceTimersByTimeAsync(0);
  expect(render).toHaveBeenLastCalledWith(snapshot(0));
  stop();
  const next = watchGithubStars(render);
  expect(render).toHaveBeenCalledTimes(2);
  expect(request).toHaveBeenCalledTimes(1);
  request.mockRejectedValueOnce(new Error("offline"));
  await vi.advanceTimersByTimeAsync(600_000);
  expect(render).toHaveBeenLastCalledWith(null);
  next();
  const finish = watchGithubStars(render);
  doc.hidden = true;
  await vi.advanceTimersByTimeAsync(300_000);
  expect(request).toHaveBeenCalledTimes(2);
  doc.hidden = false;
  request.mockResolvedValue(Response.json({ full_name: "yuxino/Koma", stargazers_count: 42 }));
  doc.dispatchEvent(new Event("visibilitychange"));
  await vi.advanceTimersByTimeAsync(0);
  expect(render).toHaveBeenLastCalledWith(expect.objectContaining({ count: 42 }));
  finish();
  expect(vi.getTimerCount()).toBe(0);
});
