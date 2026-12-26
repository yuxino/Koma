import { describe, expect, it } from "vitest";
import { originalCues } from "../../../server/shared/subtitles.js";
import { activeTranscriptCueIndexes, filterJobs, resultToMarkdown, transcriptMatches, transcriptToSrt, momentOffset, localizeWorkspace, navigateWorkspace, workspaceView } from "./workspace-utils.js";

describe("workspace tools", () => {
  it("preserves overlapping active cues in source order and uses half-open time intervals", () => {
    const cues = [{ startMs: 1000, endMs: 1500 }, { startMs: 0, endMs: 1500 }, { startMs: 1500, endMs: 2000 }];
    expect(activeTranscriptCueIndexes(cues, 0)).toEqual([1]);
    expect(activeTranscriptCueIndexes(cues, 1000)).toEqual([0, 1]);
    expect(activeTranscriptCueIndexes(cues, 1499)).toEqual([0, 1]);
    expect(activeTranscriptCueIndexes(cues, 1500)).toEqual([2]);
    expect(activeTranscriptCueIndexes(cues, 2000)).toEqual([]);
    expect(activeTranscriptCueIndexes([], 1000)).toEqual([]);
  });
  it("returns only relevant indexes after a long transcript seek", () => {
    const cues = Array.from({ length: 10_000 }, (_, index) => ({ startMs: index * 1000, endMs: index * 1000 + 1250 }));
    expect(activeTranscriptCueIndexes(cues, 9_999_000)).toEqual([9998, 9999]);
    expect(activeTranscriptCueIndexes(cues, 9_999_250)).toEqual([9999]);
    expect(activeTranscriptCueIndexes(cues, 0)).toEqual([0]);
  });
  it("matches all query words across a title and summary within the selected status", () => {
    const jobs = [{ title: "Lecture 01", summary: "React state", status: "done" }, { title: "React", summary: "Lecture", status: "processing" }];
    expect(filterJobs(jobs, " REACT lecture ", "done")).toEqual([jobs[0]]);
    expect(filterJobs(jobs, "", "active")).toEqual([jobs[1]]);
    expect(filterJobs(jobs, "missing", "all")).toEqual([]);
  });
  it("finds the completed analysis title and the original filename independently or together", () => {
    const jobs = [
      { title: "KOMA Workspace Check Verification", sourceTitle: "koma-verification.mp4", summary: "Upload, search, and export.", status: "done" },
      { title: "lecture.mp4", status: "processing" }
    ];
    expect(filterJobs(jobs, "KOMA Workspace Check", "done")).toEqual([jobs[0]]);
    expect(filterJobs(jobs, "KOMA-VERIFICATION.MP4", "all")).toEqual([jobs[0]]);
    expect(filterJobs(jobs, "workspace mp4", "done")).toEqual([jobs[0]]);
    expect(filterJobs(jobs, "koma-verification.mp4", "active")).toEqual([]);
    expect(filterJobs(jobs, "lecture.mp4", "active")).toEqual([jobs[1]]);
  });

  it("exports valid SRT indices, hour boundaries, nonempty cues, and normalized line endings", () => {
    expect(transcriptToSrt([{ startMs: 3599999, endMs: 3601002, text: "Hello\r\n\r\nworld" }, { startMs: 0, endMs: 5, text: " " }, { startMs: -3, endMs: 0, text: "你好" }]))
      .toBe("1\n00:59:59,999 --> 01:00:01,002\nHello\nworld\n\n2\n00:00:00,000 --> 00:00:00,001\n你好\n");
    expect(transcriptToSrt([])).toBe("");
  });
  it("retains result sections and protects generated JSON with an adequate Markdown fence", () => {
    const md = resultToMarkdown({ title: "Video\nTitle", summary: "A summary", durationMs: 5000, chapters: [{ startMs: 1000, title: "Topic", summary: "Notes" }], transcript: [{ startMs: 1000, endMs: 2000, text: "Hi", speaker: "A" }], extractedData: { code: "```" } }, "en");
    expect(md).toContain("# Video Title");
    expect(md).toContain("### 00:00:01 · Topic");
    expect(md).toContain("**00:00:01 · A** Hi");
    expect(md).toContain("````json");
  });
  it("does not invent repetitions when the original transcript is displayed", () => {
    const lines = originalCues([
      { startMs: 4000, endMs: 5000, text: "Thank you" },
      { startMs: 7000, endMs: 8000, text: "Thank you thank you" }
    ]);
    expect(transcriptMatches(lines, "thank you thank you")).toEqual([1]);
  });

  it("searches both languages without matching across their boundary", () => {
    const lines = [
      { startMs: 0, endMs: 1000, text: "电车", originalText: "Train" },
      { startMs: 4000, endMs: 5000, text: "电车 train", originalText: "Train" }
    ];
    expect(transcriptMatches(lines, " 电车 TRAIN ")).toEqual([1]);
    expect(transcriptMatches(lines, "train")).toEqual([0, 1]);
    expect(transcriptMatches(lines, "电车")).toEqual([0, 1]);
  });

  it("finds literal subtitle text without treating input as a regular expression", () => {
    const lines = [{ startMs: 0, endMs: 1, text: "React [state]" }, { startMs: 1, endMs: 2, text: "状态" }];
    expect(transcriptMatches(lines, "[STATE]")).toEqual([0]);
    expect(transcriptMatches(lines, "状")).toEqual([1]);
    expect(transcriptMatches(lines, " ")).toEqual([]);
  });
});

it("parses private replay moment only as a bounded millisecond offset", () => {
  expect(momentOffset("?t=4000", 12000)).toBe(4000);
  expect(momentOffset("?t=99999", 12000)).toBe(12000);
  for (const search of ["?t=-1", "?t=NaN", "?t=1e8", "?t=1.5", "?t=abc", ""]) expect(momentOffset(search, 12000)).toBe(0);
});

describe("workspace history", () => {
  function makeBrowser(path = "/zh/") {
    const entries = [{ path, state: {} as unknown }];
    let index = 0;
    return {
      location: { get pathname() { return entries[index].path.split("?")[0]; } },
      history: {
        get state() { return entries[index].state; },
        pushState(state: unknown, _unused: string, url?: string | URL | null) {
          entries.splice(++index, entries.length, { path: String(url), state });
        },
        replaceState(state: unknown, _unused: string, url?: string | URL | null) {
          entries[index] = { path: String(url), state };
        }
      },
      entries,
      back() { index--; },
      forward() { index++; }
    };
  }

  it("keeps the active form and the current history entry on a repeated click", () => {
    const browser = makeBrowser();
    expect(navigateWorkspace(browser, "/zh/", "analysis")).toBe(false);
    expect(browser.entries).toHaveLength(1);
    expect(navigateWorkspace(browser, "/zh/", "library")).toBe(true);
    expect(navigateWorkspace(browser, "/zh/", "library")).toBe(false);
    expect(browser.entries).toHaveLength(2);
  });

  it("restores the matching view on back and forward, including after a language switch", () => {
    const browser = makeBrowser();
    navigateWorkspace(browser, "/zh/", "library");
    localizeWorkspace(browser, "/");
    navigateWorkspace(browser, "/", "providers");
    expect(workspaceView(browser)).toBe("providers");
    browser.back();
    expect(workspaceView(browser)).toBe("library");
    expect(browser.location.pathname).toBe("/");
    browser.back();
    expect(workspaceView(browser)).toBe("analysis");
    browser.forward();
    expect(workspaceView(browser)).toBe("library");
    browser.forward();
    expect(workspaceView(browser)).toBe("providers");
  });

  it("preserves a freshly opened result and replay time when changing languages", () => {
    const path = "/jobs/10000000-0000-4000-8000-000000000012";
    const browser = makeBrowser();
    browser.history.replaceState({}, "", path + "?t=4000");
    expect(localizeWorkspace(browser, "/")).toBe(path);
    expect(browser.entries).toEqual([{ path: path + "?t=4000", state: {} }]);
    expect(workspaceView(browser)).toBeNull();
    expect(navigateWorkspace(browser, "/", "analysis")).toBe(true);
  });

  it("copies only a valid view name into a translated entry", () => {
    const browser = makeBrowser();
    browser.history.replaceState({ komaView: "unexpected", other: "unrelated" }, "", "/zh/");
    expect(localizeWorkspace(browser, "/")).toBe("/");
    expect(browser.history.state).toEqual({ komaView: "analysis" });
  });
});
