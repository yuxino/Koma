import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildStatusFaviconSvg,
  createTabStatusController,
  deriveTabActivity,
  faviconDataUrl,
  formatCompletionTitle,
  formatRunningTitle,
  resolveTabPresentation,
  startForegroundPolling,
  type TabStatusSnapshot
} from "./tab-status.js";

afterEach(() => {
  vi.useRealTimers();
});

describe("tab title copy", () => {
  it.each([
    ["zh", { kind: "running", work: "analyze", percent: 45, stage: "transcribing" }, "⏳ 听写 (45%) · Koma"],
    ["en", { kind: "running", work: "analyze", percent: 45, stage: "transcribing" }, "⏳ Transcribing (45%) · Koma"],
    ["zh", { kind: "running", work: "analyze", percent: 45 }, "⏳ 分析中 (45%) · Koma"],
    ["en", { kind: "running", work: "analyze", percent: 45 }, "⏳ Analyzing (45%) · Koma"],
    ["zh", { kind: "running", work: "generate" }, "⏳ 生成字段中 · Koma"],
    ["en", { kind: "running", work: "upload", percent: 18 }, "⏳ Uploading (18%) · Koma"],
    ["zh", { kind: "running", work: "retry" }, "⏳ 重试中 · Koma"],
    ["en", { kind: "running", work: "translate" }, "⏳ Translating subtitles · Koma"],
    ["zh", { kind: "running", work: "translate" }, "⏳ 翻译字幕中 · Koma"]
  ] as const)("formats a running %s title", (language, activity, expected) => {
    expect(formatRunningTitle(activity, language)).toBe(expected);
  });

  it("animates the running mark when progress is not discrete", () => {
    expect(formatRunningTitle({ kind: "running", work: "generate" }, "en", 0)).toBe("⏳ Generating fields · Koma");
    expect(formatRunningTitle({ kind: "running", work: "generate" }, "zh", 1)).toBe("⌛ 生成字段中 · Koma");
  });

  it.each([
    ["zh", { kind: "done", work: "analyze" }, "✓ 分析完成 · Koma"],
    ["en", { kind: "done", work: "analyze" }, "✓ Analysis complete · Koma"],
    ["zh", { kind: "failed", work: "analyze" }, "✕ 分析失败 · Koma"],
    ["en", { kind: "failed", work: "analyze" }, "✕ Analysis failed · Koma"],
    ["zh", { kind: "failed", work: "generate" }, "✕ 生成失败 · Koma"],
    ["en", { kind: "done", work: "generate" }, "✓ Fields ready · Koma"],
    ["zh", { kind: "done", work: "translate" }, "✓ 字幕已翻译 · Koma"],
    ["en", { kind: "failed", work: "translate" }, "✕ Subtitle translation failed · Koma"]
  ] as const)("formats a completion %s title", (language, activity, expected) => {
    expect(formatCompletionTitle(activity, language)).toBe(expected);
  });
});

describe("tab activity derivation", () => {
  it("prefers in-flight generation, upload, retry, and analysis over idle states", () => {
    expect(deriveTabActivity({ generatingSchema: true, jobStatus: "processing", jobPercent: 20 })).toEqual({ kind: "running", work: "generate" });
    expect(deriveTabActivity({ uploadPercent: 62, busy: true })).toEqual({ kind: "running", work: "upload", percent: 62 });
    expect(deriveTabActivity({ busy: true, jobStatus: "failed" })).toEqual({ kind: "running", work: "retry" });
    expect(deriveTabActivity({ jobStatus: "processing", jobPercent: 45.4, jobStage: "interpreting" })).toEqual({ kind: "running", work: "analyze", percent: 45, stage: "interpreting" });
    expect(deriveTabActivity({ busy: true })).toEqual({ kind: "running", work: "start" });
    expect(deriveTabActivity({ jobStatus: "done", translatingSubtitles: true })).toEqual({ kind: "running", work: "translate" });
  });

  it("reports analysis and generation completion after work stops", () => {
    expect(deriveTabActivity({ jobStatus: "done" })).toEqual({ kind: "done", work: "analyze" });
    expect(deriveTabActivity({ jobStatus: "failed" })).toEqual({ kind: "failed", work: "analyze" });
    expect(deriveTabActivity({ schemaOutcome: "done" })).toEqual({ kind: "done", work: "generate" });
    expect(deriveTabActivity({ schemaOutcome: "failed" })).toEqual({ kind: "failed", work: "generate" });
    expect(deriveTabActivity({ jobStatus: "done", subtitleOutcome: "done" })).toEqual({ kind: "done", work: "translate" });
    expect(deriveTabActivity({ jobStatus: "done", subtitleOutcome: "failed" })).toEqual({ kind: "failed", work: "translate" });
    expect(deriveTabActivity({})).toEqual({ kind: "idle" });
  });
});

describe("tab presentation", () => {
  const snapshot = (activity: TabStatusSnapshot["activity"], language: TabStatusSnapshot["language"] = "zh"): TabStatusSnapshot => ({
    language,
    baseTitle: "Koma — AI 视频总结、字幕提取与关键帧分析",
    activity
  });

  it("keeps a running title and badge even while the tab is visible", () => {
    expect(resolveTabPresentation(snapshot({ kind: "running", work: "analyze", percent: 45, stage: "queued" }), { hidden: false })).toEqual({
      title: "⏳ 排队中 (45%) · Koma",
      badge: "running",
      attention: false
    });
  });

  it("shows completion only while hidden or while attention is held", () => {
    const done = snapshot({ kind: "done", work: "analyze" }, "en");
    expect(resolveTabPresentation(done, { hidden: false })).toEqual({
      title: done.baseTitle,
      badge: null,
      attention: false
    });
    expect(resolveTabPresentation(done, { hidden: true })).toEqual({
      title: "✓ Analysis complete · Koma",
      badge: "done",
      attention: true
    });
    expect(resolveTabPresentation(snapshot({ kind: "failed", work: "analyze" }), { hidden: false, holdAttention: true })).toEqual({
      title: "✕ 分析失败 · Koma",
      badge: "failed",
      attention: true
    });
  });

  it("restores the base title when idle", () => {
    expect(resolveTabPresentation(snapshot({ kind: "idle" }), { hidden: true })).toEqual({
      title: "Koma — AI 视频总结、字幕提取与关键帧分析",
      badge: null,
      attention: false
    });
  });
});

describe("status favicon", () => {
  it("draws a distinct badge for running, completed, and failed tabs", () => {
    const running = buildStatusFaviconSvg({ imageHref: "/favicon-48.png", badge: "running", pulse: 0 });
    const pulsed = buildStatusFaviconSvg({ imageHref: "/favicon-48.png", badge: "running", pulse: 1 });
    const done = buildStatusFaviconSvg({ imageHref: "data:image/png;base64,abc", badge: "done" });
    const failed = buildStatusFaviconSvg({ imageHref: "/favicon-48.png", badge: "failed" });
    expect(running).toContain('href="/favicon-48.png"');
    expect(running).toContain("#d97706");
    expect(pulsed).toContain("#1d4ed8");
    expect(done).toContain("#15803d");
    expect(done).toContain("M18.2 22.1");
    expect(failed).toContain("#b91c1c");
    expect(faviconDataUrl(done).startsWith("data:image/svg+xml,")).toBe(true);
  });
});

interface FakeLink {
  id: string;
  rel: string;
  type: string;
  href: string;
  getAttribute: (name: string) => string | null;
  setAttribute: (name: string, value: string) => void;
  removeAttribute: (name: string) => void;
  remove: () => void;
}

function createFakeBrowser(hidden = false) {
  const listeners = new Map<string, Set<EventListener>>();
  const links: FakeLink[] = [];
  const originalIcon: FakeLink = {
    id: "",
    rel: "icon",
    type: "image/png",
    href: "/favicon-48.png?v=family-4",
    getAttribute(name: string) { return name === "href" ? this.href : name === "type" ? this.type : name === "rel" ? this.rel : null; },
    setAttribute(name: string, value: string) { if (name === "href") this.href = value; if (name === "type") this.type = value; if (name === "rel") this.rel = value; },
    removeAttribute(name: string) { if (name === "type") this.type = ""; },
    remove() {
      const index = links.indexOf(originalIcon);
      if (index >= 0) links.splice(index, 1);
    }
  };
  links.push(originalIcon);
  const add = (type: string, listener: EventListener) => {
    const bucket = listeners.get(type) ?? new Set();
    bucket.add(listener);
    listeners.set(type, bucket);
  };
  const remove = (type: string, listener: EventListener) => { listeners.get(type)?.delete(listener); };
  const dispatch = (type: string) => { for (const listener of listeners.get(type) ?? []) listener(new Event(type)); };
  const doc = {
    title: "Koma — AI Video Understanding",
    hidden,
    visibilityState: hidden ? "hidden" : "visible",
    head: {
      appendChild(link: FakeLink) { links.push(link); return link; }
    },
    getElementById(id: string) { return links.find((link) => link.id === id) ?? null; },
    querySelectorAll(selector: string) { return selector.includes("icon") ? links.filter((link) => link.rel.includes("icon")) : []; },
    createElement() {
      const link: FakeLink = {
        id: "",
        rel: "",
        type: "",
        href: "",
        getAttribute(name: string) { return name === "href" ? this.href : name === "type" ? this.type : name === "rel" ? this.rel : null; },
        setAttribute(name: string, value: string) { if (name === "href") this.href = value; if (name === "type") this.type = value; if (name === "rel") this.rel = value; },
        removeAttribute(name: string) { if (name === "type") this.type = ""; },
        remove() {
          const index = links.indexOf(link);
          if (index >= 0) links.splice(index, 1);
        }
      };
      return link;
    },
    addEventListener: add,
    removeEventListener: remove
  };
  const win = {
    Notification: undefined as unknown,
    matchMedia: () => ({ matches: false }),
    setInterval,
    clearInterval,
    setTimeout,
    clearTimeout,
    addEventListener: add,
    removeEventListener: remove
  };
  return {
    document: doc as unknown as Document,
    window: win as unknown as Window,
    links,
    dispatch,
    setHidden(next: boolean) {
      doc.hidden = next;
      doc.visibilityState = next ? "hidden" : "visible";
      dispatch("visibilitychange");
    }
  };
}

describe("tab status controller", () => {
  it("updates the title and favicon while a job is running, then restores them when idle", async () => {
    const browser = createFakeBrowser();
    const controller = createTabStatusController({
      document: browser.document,
      window: browser.window,
      loadFavicon: async () => "data:image/png;base64,abc"
    });
    controller.update({ language: "en", baseTitle: "Result title", activity: { kind: "running", work: "analyze", percent: 45, stage: "transcribing" } });
    expect(browser.document.title).toBe("⏳ Transcribing (45%) · Koma");
    expect(browser.links[0]?.href).toContain("data:image/svg+xml,");
    controller.update({ language: "en", baseTitle: "Result title", activity: { kind: "idle" } });
    expect(browser.document.title).toBe("Result title");
    expect(browser.links[0]?.href).toBe("/favicon-48.png?v=family-4");
    controller.stop();
  });

  it("holds a hidden completion title until the tab is visible again", () => {
    const browser = createFakeBrowser(true);
    const notify = vi.fn();
    const controller = createTabStatusController({
      document: browser.document,
      window: browser.window,
      loadFavicon: async () => "/favicon-48.png",
      notify
    });
    controller.update({ language: "zh", baseTitle: "视频标题", activity: { kind: "running", work: "analyze", percent: 90 } });
    controller.update({ language: "zh", baseTitle: "视频标题", activity: { kind: "done", work: "analyze" } });
    expect(browser.document.title).toBe("✓ 分析完成 · Koma");
    expect(notify).toHaveBeenCalledOnce();
    expect(browser.links[0]?.href).toContain(encodeURIComponent("#15803d"));
    browser.setHidden(false);
    expect(browser.document.title).toBe("视频标题");
    expect(browser.links[0]?.href).toBe("/favicon-48.png?v=family-4");
    controller.stop();
  });

  it("shows a hidden failure state and restores the original favicon on stop", () => {
    const browser = createFakeBrowser(true);
    const controller = createTabStatusController({
      document: browser.document,
      window: browser.window,
      loadFavicon: async () => "/favicon-48.png",
      notify: vi.fn()
    });
    controller.update({ language: "en", baseTitle: "Koma", activity: { kind: "running", work: "analyze", percent: 12 } });
    controller.update({ language: "en", baseTitle: "Koma", activity: { kind: "failed", work: "analyze" } });
    expect(browser.document.title).toBe("✕ Analysis failed · Koma");
    expect(browser.links[0]?.href).toContain(encodeURIComponent("#b91c1c"));
    controller.stop();
    expect(browser.document.title).toBe("Koma");
    expect(browser.links[0]?.href).toBe("/favicon-48.png?v=family-4");
  });

  it("does not keep a completion badge when the job finishes on a visible tab", () => {
    const browser = createFakeBrowser(false);
    const notify = vi.fn();
    const controller = createTabStatusController({
      document: browser.document,
      window: browser.window,
      loadFavicon: async () => "/favicon-48.png",
      notify
    });
    controller.update({ language: "en", baseTitle: "Clip title", activity: { kind: "running", work: "analyze", percent: 99 } });
    controller.update({ language: "en", baseTitle: "Clip title", activity: { kind: "done", work: "analyze" } });
    expect(browser.document.title).toBe("Clip title");
    expect(browser.links[0]?.href).toBe("/favicon-48.png?v=family-4");
    expect(notify).not.toHaveBeenCalled();
    controller.stop();
  });
});

describe("foreground polling", () => {
  it("adapts subsequent polling intervals without losing immediate focus refresh", () => {
    vi.useFakeTimers();
    const browser = createFakeBrowser(false);
    let interval = 8000;
    const poll = vi.fn(() => { interval = 60000; });
    const stop = startForegroundPolling({ poll, intervalMs: () => interval, window: browser.window, document: browser.document, immediate: false });
    vi.advanceTimersByTime(8000);
    expect(poll).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(59000);
    expect(poll).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1000);
    expect(poll).toHaveBeenCalledTimes(2);
    stop();
  });

  it("keeps polling in the background and immediately resyncs when the tab is shown", () => {
    vi.useFakeTimers();
    const browser = createFakeBrowser(true);
    const poll = vi.fn();
    const stop = startForegroundPolling({
      poll,
      intervalMs: 1200,
      window: browser.window,
      document: browser.document
    });
    expect(poll).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1200);
    expect(poll).toHaveBeenCalledTimes(2);
    browser.setHidden(false);
    expect(poll).toHaveBeenCalledTimes(3);
    stop();
    vi.advanceTimersByTime(2400);
    expect(poll).toHaveBeenCalledTimes(3);
  });
});
