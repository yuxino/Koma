import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

let child: ChildProcessWithoutNullStreams;
let root = "";
let baseUrl = "";
let output = "";
let database: DatabaseSync;
const token = "b".repeat(43);
const otherToken = "c".repeat(43);
const cookie = `koma_session=${token}`;
const otherCookie = `koma_session=${otherToken}`;
const spoken = "30000000-0000-4000-8000-000000000001";
const silent = "30000000-0000-4000-8000-000000000002";
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const byokSecret = "sk-proj-browser-only-secret-9999";

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "koma-subtitles-"));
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
  database.prepare("INSERT INTO koma_accounts VALUES (?, ?, ?, ?, ?)").run("8", "kiri", "Kiri", "https://avatars.githubusercontent.com/u/8", Date.now());
  database.prepare("INSERT INTO koma_account_sessions VALUES (?, ?, ?)").run(hash(token), "7", Date.now() + 3600000);
  database.prepare("INSERT INTO koma_account_sessions VALUES (?, ?, ?)").run(hash(otherToken), "8", Date.now() + 3600000);
  seedJob(spoken, [
    { startMs: 0, endMs: 1200, text: "这是一段演示字幕。" },
    { startMs: 1200, endMs: 2400, text: "请翻译这一句。" }
  ]);
  seedJob(silent, []);
  database.prepare("INSERT INTO koma_job_accounts VALUES (?, ?)").run(spoken, "7");
  database.prepare("INSERT INTO koma_job_accounts VALUES (?, ?)").run(silent, "7");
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

function seedJob(id: string, transcript: Array<{ startMs: number; endMs: number; text: string }>) {
  const prefix = `koma/jobs/${id}`;
  const result = { title: "Subtitle job", summary: "Ready", durationMs: 2400, chapters: [], tags: [], transcript, frames: [] };
  database.prepare("INSERT INTO koma_jobs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
    id, "upload", `${id}.mp4`, "done", "done", 100, "Ready", "zh", "{}", JSON.stringify(result),
    "mock", "mock", "mock", "mock", Date.now(), Date.now(), Date.now(), prefix,
    null, null, 0, null
  );
}

async function postSubtitles(id: string, body: unknown, headers: Record<string, string> = {}) {
  return fetch(`${baseUrl}/api/jobs/${id}/subtitles`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-koma-client": "1", ...headers },
    body: JSON.stringify(body)
  });
}

describe("subtitle translation API", () => {
  it("rejects missing mutation headers and other accounts", async () => {
    expect((await fetch(`${baseUrl}/api/jobs/${spoken}/subtitles`, { method: "POST", headers: { "content-type": "application/json", cookie }, body: JSON.stringify({ targetLanguage: "en" }) })).status).toBe(403);
    expect((await postSubtitles(spoken, { targetLanguage: "en" })).status).toBe(404);
    expect((await postSubtitles(spoken, { targetLanguage: "en" }, { cookie: otherCookie })).status).toBe(404);
  });

  it("returns original cues and mock translations without storing browser keys", async () => {
    const original = await postSubtitles(spoken, { targetLanguage: "original" }, { cookie });
    expect(original.status).toBe(200);
    const originalBody = await original.json() as { targetLanguage: string; translated: boolean; empty: boolean; cues: Array<{ text: string; originalText?: string }> };
    expect(originalBody).toMatchObject({ targetLanguage: "original", translated: false, empty: false });
    expect(originalBody.cues[0]).toMatchObject({ text: "这是一段演示字幕。", originalText: "这是一段演示字幕。" });

    const translated = await postSubtitles(spoken, { targetLanguage: "en" }, { cookie });
    expect(translated.status).toBe(200);
    const body = await translated.json() as { cues: Array<{ text: string }>; translated: boolean };
    expect(body.translated).toBe(true);
    expect(body.cues[0]?.text).toBe("[en] 这是一段演示字幕。");

    const originalWithKey = await postSubtitles(spoken, {
      targetLanguage: "original",
      byok: { apiKey: byokSecret, provider: "openai", model: "gpt-6-luna" }
    }, { cookie });
    expect(originalWithKey.status).toBe(200);
    expect(JSON.stringify(await originalWithKey.json())).not.toContain(byokSecret);

    const failedByok = await postSubtitles(spoken, {
      targetLanguage: "ja",
      byok: { apiKey: byokSecret, provider: "openai-compatible", baseUrl: "https://127.0.0.1/v1", model: "local-model" }
    }, { cookie });
    expect(failedByok.status).toBeGreaterThanOrEqual(400);
    expect(JSON.stringify(await failedByok.json())).not.toContain(byokSecret);

    const sqlite = await readFile(join(root, "koma.sqlite"));
    expect(sqlite.toString("utf8")).not.toContain(byokSecret);
    expect(output).not.toContain(byokSecret);
  });

  it("returns an empty track when the video has no speech", async () => {
    const response = await postSubtitles(silent, { targetLanguage: "ja" }, { cookie });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      sourceLanguage: null,
      targetLanguage: "ja",
      translated: false,
      empty: true,
      cues: []
    });
  });

  it("rejects unsupported subtitle languages", async () => {
    const response = await postSubtitles(spoken, { targetLanguage: "klingon" }, { cookie });
    expect(response.status).toBe(400);
  });
});
