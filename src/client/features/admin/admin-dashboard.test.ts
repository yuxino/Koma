import { describe, expect, it } from "vitest";
import { adminPage, groupAdminJobs, avatarInitial, classifyVideoProbe, filterAdminJobs, filterAdminUsers, ownerLabel, type AdminJobRecord, type AdminUser } from "./admin-dashboard.js";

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
