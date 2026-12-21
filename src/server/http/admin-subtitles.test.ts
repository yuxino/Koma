import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

let child: ChildProcessWithoutNullStreams;
let root = "";
let baseUrl = "";
let output = "";
let database: DatabaseSync;
const token = "d".repeat(43);
const githubCookie = `koma_session=${token}`;
const spoken = "40000000-0000-4000-8000-000000000001";
const pending = "40000000-0000-4000-8000-000000000002";
const cached = "40000000-0000-4000-8000-000000000003";
const missing = "40000000-0000-4000-8000-000000000099";
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const byokSecret = "sk-proj-admin-should-ignore-this-key";
const cachedTrack = {
  sourceLanguage: "zh",
  targetLanguage: "en",
  translated: true,
  empty: false,
  cues: [{ startMs: 0, endMs: 1200, text: "cached english cue", originalText: "缓存字幕。" }]
};

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "koma-admin-subtitles-"));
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
  seedJob(spoken, "done", [
    { startMs: 0, endMs: 1200, text: "这是一段演示字幕。" },
    { startMs: 1200, endMs: 2400, text: "请翻译这一句。" }
  ]);
  seedJob(pending, "processing", [{ startMs: 0, endMs: 1200, text: "还没完成。" }]);
  seedJob(cached, "done", [{ startMs: 0, endMs: 1200, text: "缓存字幕。" }], { en: cachedTrack });
  database.prepare("INSERT INTO koma_job_accounts VALUES (?, ?)").run(spoken, "7");
  database.prepare("INSERT INTO koma_job_accounts VALUES (?, ?)").run(pending, "7");
  database.prepare("INSERT INTO koma_job_accounts VALUES (?, ?)").run(cached, "7");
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

function seedJob(
  id: string,
  status: string,
  transcript: Array<{ startMs: number; endMs: number; text: string }>,
  subtitleTracks?: Record<string, typeof cachedTrack>
) {
  const prefix = `koma/jobs/${id}`;
  const result = status === "done"
    ? { title: "Admin subtitle job", summary: "Ready", durationMs: 2400, chapters: [], tags: [], transcript, frames: [], ...(subtitleTracks ? { subtitleTracks } : {}) }
    : null;
  database.prepare("INSERT INTO koma_jobs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
    id, "upload", `${id}.mp4`, status, status === "done" ? "done" : "asr", status === "done" ? 100 : 40, status === "done" ? "Ready" : "Transcribing",
    "zh", "{}", result ? JSON.stringify(result) : null,
    "mock", "mock", "mock", "mock", Date.now(), Date.now(), status === "done" ? Date.now() : null, prefix,
    null, null, 0, null
  );
}

async function adminCookie() {
  const login = await fetch(`${baseUrl}/api/admin/login`, {
    method: "POST", headers: { "content-type": "application/json", "x-koma-admin": "1" }, body: JSON.stringify({ password: "test-admin" })
  });
  return login.headers.get("set-cookie")!.split(";", 1)[0];
}

async function postAdminSubtitles(id: string, body: unknown, headers: Record<string, string> = {}) {
  return fetch(`${baseUrl}/api/admin/jobs/${id}/subtitles`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-koma-admin": "1", origin: "https://koma-admin.yuxino.cn", ...headers },
    body: JSON.stringify(body)
  });
}

describe("admin subtitle translation API", () => {
  it("rejects missing CSRF headers and unauthenticated callers", async () => {
    const admin = await adminCookie();
    expect((await fetch(`${baseUrl}/api/admin/jobs/${spoken}/subtitles`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: admin },
      body: JSON.stringify({ targetLanguage: "en" })
    })).status).toBe(403);
    expect((await postAdminSubtitles(spoken, { targetLanguage: "en" })).status).toBe(401);
    expect((await postAdminSubtitles(spoken, { targetLanguage: "en" }, { cookie: githubCookie })).status).toBe(401);
    expect((await fetch(`${baseUrl}/api/jobs/${spoken}/subtitles`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-koma-client": "1",
        origin: "https://koma-admin.yuxino.cn",
        cookie: githubCookie
      },
      body: JSON.stringify({ targetLanguage: "en" })
    })).status).toBe(403);
  });

  it("returns 404 for a missing job and 409 when subtitles are not ready", async () => {
    const admin = await adminCookie();
    const gone = await postAdminSubtitles(missing, { targetLanguage: "en" }, { cookie: admin });
    expect(gone.status).toBe(404);
    expect(await gone.json()).toEqual({ error: "找不到这次分析。" });

    const notReady = await postAdminSubtitles(pending, { targetLanguage: "en" }, { cookie: admin });
    expect(notReady.status).toBe(409);
    expect(await notReady.json()).toEqual({ error: "字幕还没有准备好。" });
  });

  it("rejects unsupported subtitle languages", async () => {
    const admin = await adminCookie();
    const response = await postAdminSubtitles(spoken, { targetLanguage: "klingon" }, { cookie: admin });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "不支持这个字幕语言。" });
  });

  it("returns a cached subtitle track without translating again", async () => {
    const admin = await adminCookie();
    const response = await postAdminSubtitles(cached, { targetLanguage: "en" }, { cookie: admin });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual(cachedTrack);
  });

  it("translates with the server provider and ignores browser byok keys", async () => {
    const admin = await adminCookie();
    const original = await postAdminSubtitles(spoken, { targetLanguage: "original" }, { cookie: admin });
    expect(original.status).toBe(200);
    expect(original.headers.get("cache-control")).toBe("no-store");
    const originalBody = await original.json() as { targetLanguage: string; translated: boolean; empty: boolean; cues: Array<{ text: string; originalText?: string }> };
    expect(originalBody).toMatchObject({ targetLanguage: "original", translated: false, empty: false });
    expect(originalBody.cues[0]).toMatchObject({ text: "这是一段演示字幕。", originalText: "这是一段演示字幕。" });

    const translated = await postAdminSubtitles(spoken, {
      targetLanguage: "en",
      byok: { apiKey: byokSecret, provider: "openai-compatible", baseUrl: "https://127.0.0.1/v1", model: "local-model" }
    }, { cookie: admin });
    expect(translated.status).toBe(200);
    expect(translated.headers.get("cache-control")).toBe("no-store");
    const body = await translated.json() as { sourceLanguage: string; targetLanguage: string; translated: boolean; empty: boolean; cues: Array<{ text: string; originalText?: string }> };
    expect(body).toMatchObject({ sourceLanguage: "zh", targetLanguage: "en", translated: true, empty: false });
    expect(body.cues[0]).toMatchObject({ text: "[en] 这是一段演示字幕。", originalText: "这是一段演示字幕。" });
    expect(JSON.stringify(body)).not.toContain(byokSecret);

    const cachedAgain = await postAdminSubtitles(spoken, { targetLanguage: "en" }, { cookie: admin });
    expect(cachedAgain.status).toBe(200);
    expect(await cachedAgain.json()).toEqual(body);

    const detail = await (await fetch(`${baseUrl}/api/admin/jobs/${spoken}`, { headers: { cookie: admin } })).json() as {
      result: { subtitleTracks?: Record<string, unknown> }
    };
    expect(detail.result.subtitleTracks?.en).toEqual(body);
    expect(output).not.toContain(byokSecret);
  });
});
