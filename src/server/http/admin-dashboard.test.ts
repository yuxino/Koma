import { adminMutation } from "../../client/features/admin/admin-request.js";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

let child: ChildProcessWithoutNullStreams;
let root = "";
let baseUrl = "";
let output = "";
let database: DatabaseSync;
const token = "a".repeat(43);
const cookie = `koma_session=${token}`;
const owned = "20000000-0000-4000-8000-000000000001";
const missing = "20000000-0000-4000-8000-000000000002";
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const videoBytes = Buffer.alloc(1200, 7);

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "koma-admin-dashboard-"));
  const probe = createServer();
  await new Promise<void>((resolve) => probe.listen(0, "127.0.0.1", resolve));
  const address = probe.address();
  if (!address || typeof address === "string") throw new Error("No test port");
  await new Promise<void>((resolve) => probe.close(() => resolve()));
  baseUrl = `http://127.0.0.1:${address.port}`;
  child = spawn(process.execPath, ["--import", "tsx", "src/server/index.ts"], {
    env: {
      ...process.env, PORT: String(address.port), PUBLIC_BASE_URL: baseUrl, TEMP_ROOT: join(root, "tmp"),
      DB_DRIVER: "sqlite", KOMA_DATABASE_PATH: join(root, "koma.sqlite"), STORAGE_DRIVER: "local",
      LOCAL_STORAGE_PATH: join(root, "storage"), ASR_PROVIDER: "mock", VISION_PROVIDER: "mock",
      ANALYSIS_PROVIDER: "mock", DEMO_REQUESTS_PER_IP_PER_DAY: "0", ADMIN_PASSWORD: "test-admin",
      ANALYSIS_REQUIRE_ADMIN: "false", GITHUB_CLIENT_ID: "Iv1.test", GITHUB_CLIENT_SECRET: "test-only-secret",
      GITHUB_CALLBACK_URL: `${baseUrl}/api/auth/github/callback`
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  child.stdout.on("data", (chunk) => { output += chunk; });
  child.stderr.on("data", (chunk) => { output += chunk; });
  for (let n = 0; n < 150; n++) {
    try { if ((await fetch(`${baseUrl}/api/health`, { signal: AbortSignal.timeout(500) })).ok) break; } catch { /* starting */ }
    if (child.exitCode !== null) throw new Error(output);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  database = new DatabaseSync(join(root, "koma.sqlite"));
  database.prepare("INSERT INTO koma_accounts VALUES (?, ?, ?, ?, ?)").run("7", "mimi", "Mimi", "https://avatars.githubusercontent.com/u/7", Date.now());
  database.prepare("INSERT INTO koma_account_sessions VALUES (?, ?, ?)").run(hash(token), "7", Date.now() + 3600000);
  await seedJob(owned, true);
  await seedJob(missing, false);
  database.prepare("INSERT INTO koma_job_accounts VALUES (?, ?)").run(owned, "7");
  database.prepare("INSERT INTO koma_job_accounts VALUES (?, ?)").run(missing, "7");
}, 20_000);

afterAll(async () => {
  database?.close();
  if (child && child.exitCode === null) {
    child.kill("SIGTERM");
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => { child.kill("SIGKILL"); resolve(); }, 2000);
      child.once("exit", () => { clearTimeout(timer); resolve(); });
    });
  }
  await rm(root, { recursive: true, force: true });
});

async function seedJob(id: string, mediaAvailable: boolean) {
  const prefix = `koma/jobs/${id}`;
  const result = { title: "Admin playback", summary: "Ready", durationMs: 2400, chapters: [], tags: [], transcript: [], frames: [] };
  database.prepare("INSERT INTO koma_jobs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
    id, "upload", `${id}.mp4`, "done", "done", 100, "Ready", "zh", "{}", JSON.stringify(result),
    "mock", "mock", "mock", "mock", Date.now(), Date.now(), Date.now(), prefix,
    mediaAvailable ? `${prefix}/video/source.mp4` : null, mediaAvailable ? "video/mp4" : null, mediaAvailable ? 1 : 0, null
  );
  if (!mediaAvailable) return;
  const target = join(root, "storage", prefix, "video", "source.mp4");
  await mkdir(join(target, ".."), { recursive: true });
  await writeFile(target, videoBytes);
}

async function adminCookie() {
  const login = await fetch(`${baseUrl}/api/admin/login`, {
    method: "POST", headers: { "content-type": "application/json", "x-koma-admin": "1" }, body: JSON.stringify({ password: "test-admin" })
  });
  return login.headers.get("set-cookie")!.split(";", 1)[0];
}

describe("admin dashboard APIs", () => {
  it("sends JSON only with a payload, then logs out and revokes the session", async () => {
    const login = await fetch(baseUrl + "/api/admin/login", adminMutation("POST", { password: "test-admin" }));
    expect(login.status).toBe(200);
    const cookie = login.headers.get("set-cookie")!.split(";", 1)[0];
    const request = adminMutation("DELETE");
    const reset = adminMutation("POST");
    expect(new Headers(reset.headers).has("content-type")).toBe(false);
    expect(new Headers(reset.headers).get("x-koma-admin")).toBe("1");
    const logout = await fetch(baseUrl + "/api/admin/session", { ...request, headers: { ...request.headers, cookie } });
    expect(logout.status).toBe(204);
    expect((await fetch(baseUrl + "/api/admin/jobs", { headers: { cookie } })).status).toBe(401);
  });

  it("rejects GitHub users and anonymous callers from admin user and video routes", async () => {
    expect((await fetch(`${baseUrl}/api/admin/users`)).status).toBe(401);
    expect((await fetch(`${baseUrl}/api/admin/users`, { headers: { cookie } })).status).toBe(401);
    expect((await fetch(`${baseUrl}/api/admin/jobs/${owned}/video`)).status).toBe(401);
    expect((await fetch(`${baseUrl}/api/admin/jobs/${owned}/video`, { headers: { cookie } })).status).toBe(401);
    expect((await fetch(`${baseUrl}/api/admin/jobs`, { headers: { cookie } })).status).toBe(401);
  });

  it("returns account avatars, activity, and job owner metadata to administrators", async () => {
    const admin = await adminCookie();
    const users = await (await fetch(`${baseUrl}/api/admin/users`, { headers: { cookie: admin } })).json() as { users: Array<Record<string, unknown>> };
    expect(users.users).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "7", login: "mimi", name: "Mimi", avatarUrl: "https://avatars.githubusercontent.com/u/7", jobCount: 2, videoCount: 1, hasActiveSession: true })
    ]));
    const jobs = await (await fetch(`${baseUrl}/api/admin/jobs`, { headers: { cookie: admin } })).json() as { jobs: Array<Record<string, unknown>> };
    expect(jobs.jobs.find((job) => job.id === owned)).toMatchObject({
      durationMs: 2400, mediaAvailable: true, inputMimeType: "video/mp4", videoUrl: `/api/admin/jobs/${owned}/video`,
      owner: { id: "7", login: "mimi", avatarUrl: "https://avatars.githubusercontent.com/u/7" }
    });
    const detail = await (await fetch(`${baseUrl}/api/admin/jobs/${owned}`, { headers: { cookie: admin } })).json() as Record<string, unknown>;
    expect(detail).toMatchObject({ mediaAvailable: true, sizeBytes: videoBytes.length, videoUrl: `/api/admin/jobs/${owned}/video`, owner: { login: "mimi" } });
  });

  it("streams stored video with range support and hides missing files", async () => {
    const admin = await adminCookie();
    const full = await fetch(`${baseUrl}/api/admin/jobs/${owned}/video`, { headers: { cookie: admin } });
    expect(full.status).toBe(200);
    expect(full.headers.get("accept-ranges")).toBe("bytes");
    expect(full.headers.get("content-type")).toMatch(/^video\/mp4/);
    expect(Buffer.from(await full.arrayBuffer()).equals(videoBytes)).toBe(true);

    const partial = await fetch(`${baseUrl}/api/admin/jobs/${owned}/video`, { headers: { cookie: admin, Range: "bytes=10-19" } });
    expect(partial.status).toBe(206);
    expect(partial.headers.get("content-range")).toBe(`bytes 10-19/${videoBytes.length}`);
    expect(Buffer.from(await partial.arrayBuffer()).equals(videoBytes.subarray(10, 20))).toBe(true);

    const gone = await fetch(`${baseUrl}/api/admin/jobs/${missing}/video`, { headers: { cookie: admin } });
    expect(gone.status).toBe(404);
    expect(await gone.json()).toEqual({ error: "找不到这段视频。" });
  });
});
