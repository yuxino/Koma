import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bindRepositoryStars } from "./repositoryStars.js";

const now = Date.parse("2026-09-08T18:00:00.000Z");
const data = (message: string, extra = {}) => new Response(JSON.stringify({ label: "stars", message, ...extra }));
const request = vi.fn<typeof fetch>();
const tab = new Map<string, string>();

beforeEach(() => {
  vi.useFakeTimers({ now });
  vi.resetModules();
  tab.clear();
  request.mockReset();
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("document", Object.assign(new EventTarget(), { hidden: false }));
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => tab.get(key),
    setItem: (key: string, value: string) => tab.set(key, value)
  });
});

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("public repository count", () => {
  it("shares zero across React and the guide without a direct API request or a private referrer", async () => {
    const { komaStars, repositoryLabel } = await import("./github-stars.js");
    expect(request).not.toHaveBeenCalled();
    request.mockResolvedValueOnce(data("0"));
    const stop = komaStars.subscribe(vi.fn());
    const count = { textContent: "" };
    const link = {
      href: "https://github.com/yuxino/Koma", dataset: { productStars: "" },
      querySelector: () => count, hasAttribute: () => true, setAttribute: vi.fn()
    };
    const unbind = bindRepositoryStars(link as unknown as HTMLAnchorElement, komaStars, "zh", repositoryLabel("zh"));
    expect(count.textContent).toBe("—");
    await vi.advanceTimersByTimeAsync(0);
    expect(count.textContent).toBe("0");
    expect(link.dataset.productStars).toBe("current");
    expect(link.setAttribute).toHaveBeenCalledWith("aria-label", expect.stringContaining("0 Stars"));
    expect(komaStars.getSnapshot()?.count).toBe(0);
    expect(request).toHaveBeenCalledTimes(1);
    const [url, options] = request.mock.calls[0];
    expect(new URL(String(url)).origin).toBe("https://img.shields.io");
    expect(new URL(String(url)).searchParams.get("url")).toBe("https://api.github.com/repos/yuxino/Koma");
    expect(options).toMatchObject({ method: "GET", redirect: "error", credentials: "omit", referrerPolicy: "no-referrer" });
    stop();
    unbind();
    await Promise.resolve();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("respects the later limit across a document change, then recovers once", async () => {
    request.mockResolvedValueOnce(new Response(null, { status: 429, headers: {
      "Retry-After": "900", "X-RateLimit-Reset": String(now / 1000 + 1800)
    } })).mockResolvedValueOnce(data("12345"));
    const first = (await import("./github-stars.js")).komaStars;
    const stop = first.subscribe(vi.fn());
    await vi.advanceTimersByTimeAsync(0);
    expect(first.getSnapshot()).toBeNull();
    stop();
    vi.resetModules();
    const second = (await import("./github-stars.js")).komaStars;
    const leave = second.subscribe(vi.fn());
    await vi.advanceTimersByTimeAsync(1_799_999);
    window.dispatchEvent(new Event("focus"));
    expect(request).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(second.getSnapshot()?.count).toBe(12345);
    expect(request).toHaveBeenCalledTimes(2);
    leave();
  });

  it.each([
    { message: "-2" }, { message: "2.5" }, { message: "" }, { message: "NaN" },
    { label: "issues" }, { isError: true }, { link: ["https://github.com/other/repository"] }
  ])("keeps an unverifiable reply unknown: %j", async extra => {
    request.mockImplementation(async () => data("4", extra));
    const { komaStars } = await import("./github-stars.js");
    const stop = komaStars.subscribe(vi.fn());
    await vi.advanceTimersByTimeAsync(0);
    expect(komaStars.getSnapshot()).toBeNull();
    expect(request).toHaveBeenCalledTimes(2);
    stop();
  });

  it("labels a fallback approximation and never stores it as an exact count", async () => {
    request.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(data("1.3k"));
    const { komaStars } = await import("./github-stars.js");
    const stop = komaStars.subscribe(vi.fn());
    await vi.advanceTimersByTimeAsync(0);
    expect(komaStars.describe(komaStars.getSnapshot(), "en", "Koma")).toMatchObject({ text: "≈1.3k", state: "approximate" });
    expect([...tab.values()].join("")).not.toContain("1.3k");
    stop();
  });

  it("aborts stalled requests at five seconds and keeps the link usable without storage", async () => {
    vi.stubGlobal("sessionStorage", new Proxy({}, { get() { throw new Error("blocked"); } }));
    request.mockImplementation(() => new Promise(() => {}));
    const { komaStars } = await import("./github-stars.js");
    const stop = komaStars.subscribe(vi.fn());
    await vi.advanceTimersByTimeAsync(4_999);
    expect(request.mock.calls[1][1]?.signal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(request.mock.calls[1][1]?.signal?.aborted).toBe(true);
    expect(komaStars.getSnapshot()).toBeNull();
    request.mockResolvedValueOnce(data("12"));
    await vi.advanceTimersByTimeAsync(30_000);
    expect(komaStars.getSnapshot()?.count).toBe(12);
    stop();
  });

  it("marks an older observation and pauses in a hidden tab until the page returns", async () => {
    request.mockResolvedValueOnce(data("12")).mockResolvedValueOnce(new Response(null, { status: 403 }))
      .mockResolvedValueOnce(data("13"));
    const { komaStars } = await import("./github-stars.js");
    const stop = komaStars.subscribe(vi.fn());
    await vi.advanceTimersByTimeAsync(180_000);
    expect(komaStars.getSnapshot()).toMatchObject({ count: 12, stale: true });
    window.dispatchEvent(new Event("pagehide"));
    await vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
    expect(komaStars.getSnapshot()).toBeNull();
    expect(request).toHaveBeenCalledTimes(2);
    window.dispatchEvent(new Event("pageshow"));
    window.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(0);
    expect(komaStars.getSnapshot()?.count).toBe(13);
    expect(request).toHaveBeenCalledTimes(3);
    stop();
  });
});
