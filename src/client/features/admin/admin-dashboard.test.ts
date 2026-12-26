import { describe, expect, it } from "vitest";
import { sameDeleteTarget, diagnosticText, jobOwners, jobProgress, adminPage, groupAdminJobs, avatarInitial, classifyVideoProbe, filterAdminJobs, filterAdminUsers, ownerLabel, type AdminJobRecord, type AdminUser } from "./admin-dashboard.js";

const users: AdminUser[] = [
  { id: "1", login: "mimi", name: "Mimi", avatarUrl: "https://example.com/a.png", updatedAt: 1, jobCount: 2, activeJobCount: 0, failedJobCount: 0, videoCount: 2, lastJobAt: 2, lastActiveAt: 2, hasActiveSession: true },
  { id: "2", login: "kiri", name: null, avatarUrl: "", updatedAt: 1, jobCount: 0, activeJobCount: 0, failedJobCount: 0, videoCount: 0, lastJobAt: null, lastActiveAt: 1, hasActiveSession: false }
];

const jobs: AdminJobRecord[] = [
  { id: "job-a", title: "Interview.mp4", status: "done", source: "upload", error: null, asrProvider: "mock", visionProvider: "mock", visionModel: "demo", owner: users[0] },
  { id: "job-b", title: "Broken clip", status: "failed", source: "url", error: "download failed", asrProvider: "groq", visionProvider: "openai", visionModel: "gpt", owner: users[0] },
  { id: "job-c", title: "Legacy tape", status: "processing", source: "upload", error: null, asrProvider: "mock", visionProvider: "mock", visionModel: "", owner: null }
];

describe("admin dashboard helpers", () => {
  it("builds a fallback initial from the display name or login", () => {
    expect(avatarInitial("Mimi", "mimi")).toBe("M");
    expect(avatarInitial(null, "kiri")).toBe("K");
    expect(avatarInitial("  ", "")).toBe("K");
  });

  it("filters users and jobs by query, status, and owner", () => {
    expect(filterAdminUsers(users, "kir").map((user) => user.id)).toEqual(["2"]);
    expect(filterAdminJobs(jobs, { query: "mimi", status: "all", userId: null }).map((job) => job.id)).toEqual(["job-a", "job-b"]);
    expect(filterAdminJobs(jobs, { query: "", status: "failed", userId: "1" }).map((job) => job.id)).toEqual(["job-b"]);
    expect(filterAdminJobs(jobs, { query: "legacy", status: "active", userId: "unowned" }).map((job) => job.id)).toEqual(["job-c"]);
    expect(ownerLabel(null, "Unclaimed")).toBe("Unclaimed");
  });

  it("classifies admin video probe responses for playback states", () => {
    expect(classifyVideoProbe(206, "basic")).toBe("ready");
    expect(classifyVideoProbe(0, "opaqueredirect")).toBe("ready");
    expect(classifyVideoProbe(404, "basic")).toBe("missing");
    expect(classifyVideoProbe(401, "basic")).toBe("unauthorized");
    expect(classifyVideoProbe(500, "basic")).toBe("failed");
  });
});

describe("admin navigation and status filters", () => {
  it("opens the requested view and defaults to jobs", () => {
    expect(adminPage("#admin-jobs")).toBe("jobs");
    expect(adminPage("#admin-providers")).toBe("providers");
    expect(adminPage("#admin-users")).toBe("users");
    expect(adminPage("#unknown")).toBe("jobs");
  });

  it("keeps owner, text and both model filters when counting jobs", () => {
    const found = groupAdminJobs(jobs, "mimi", "1");
    expect(found.all).toEqual(jobs.slice(0, 2));
    expect(found.failed).toEqual([jobs[1]]);
    expect(found.done).toEqual([jobs[0]]);
    expect(found.active).toEqual([]);
    expect(groupAdminJobs(jobs, "", "unowned").active).toEqual([jobs[2]]);
    const asrJob = { ...jobs[0], asrModel: "Whisper-1" };
    expect(groupAdminJobs([asrJob], "whisper", null).done).toEqual([asrJob]);
    expect(groupAdminJobs(jobs, "GPT", null).failed).toEqual([jobs[1]]);
  });
});

describe("admin triage", () => {
  it("counts queued and processing independently inside the same owner and query", () => {
    const pair = ["processing", "queued"].map((status) => ({ ...jobs[0], status, stage: "transcribing" }));
    const grouped = groupAdminJobs([...pair, jobs[2]], "transcrib", "1");
    expect(grouped.processing).toEqual([pair[0]]);
    expect(grouped.queued).toEqual([pair[1]]);
    expect(grouped.active).toEqual(pair);
    expect(grouped.failed).toHaveLength(0);
  });

  it("can find translated labels without broadening the account scope", () => {
    const state = (job: AdminJobRecord) => job.status === "failed" ? "服务重启" : "";
    expect(groupAdminJobs(jobs, "服务重启", "1", state).failed).toEqual([jobs[1]]);
    expect(groupAdminJobs(jobs, "服务重启", "unowned", state).all).toEqual([]);
  });

  it("keeps the selected account visible even when no recent jobs belong to it", () => {
    expect(jobOwners(jobs, users[1]).map((user) => user.id)).toEqual(["2", "1"]);
    expect(jobOwners(jobs, users[0])).toHaveLength(1);
    expect(jobOwners([], null)).toEqual([]);
  });

  it("only describes a known stage when the job is running", () => {
    expect(jobProgress("processing", "transcribing", 43, "en")).toEqual({ stage: "Transcribing", percent: 43 });
    expect(jobProgress("processing", "transcribing", 0, "zh")).toEqual({ stage: "语音转写", percent: 0 });
    expect(jobProgress("processing", "unknown", NaN, "en")).toEqual({ stage: null, percent: null });
    expect(jobProgress("processing", "__proto__", 101, "en")).toEqual({ stage: null, percent: null });
    for (const status of ["queued", "done", "failed"]) expect(jobProgress(status, status, 100, "en")).toBeNull();
  });

  it("omits private upstream diagnostics while retaining concise failure reasons", () => {
    for (const message of ["GET https://invalid.test/?x=1", "Bearer sample", "Cookie: value", "API_KEY: value",
      "secret: sample", "JSON { raw }", "Error\n at line", "read /private/file", "sk-example", "a".repeat(36)]) {
      expect(diagnosticText(message)).toBe("");
    }
    expect(diagnosticText("  服务重启中断了这次分析。 ")).toBe("服务重启中断了这次分析。");
    expect(diagnosticText(null)).toBe("");
  });
});

it("requires a fresh confirmation when a task disappears, moves or changes state", () => {
  const job = jobs[0];
  expect(sameDeleteTarget(job, { ...job })).toBe(true);
  expect(sameDeleteTarget(job, undefined)).toBe(false);
  expect(sameDeleteTarget(job, { ...job, id: "other" })).toBe(false);
  expect(sameDeleteTarget(job, { ...job, owner: users[1] })).toBe(false);
  expect(sameDeleteTarget(job, { ...job, status: "processing" })).toBe(false);
  expect(sameDeleteTarget(job, { ...job, title: "New title" })).toBe(false);
});
