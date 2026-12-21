import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const cleanup: string[] = [];
const publicLookup = (async () => [{ address: "1.1.1.1", family: 4 }]) as never;

afterEach(async () => {
  await (await import("../persistence/database.js")).closeDatabase();
  vi.unstubAllEnvs();
  vi.resetModules();
  await Promise.all(cleanup.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

async function prepare() {
  const root = await mkdtemp(join(os.tmpdir(), "koma-account-provider-"));
  cleanup.push(root);
  vi.stubEnv("DB_DRIVER", "sqlite");
  vi.stubEnv("KOMA_DATABASE_PATH", join(root, "koma.sqlite"));
  vi.stubEnv("KOMA_CONFIG_SECRET", "stable-encryption-secret");
  vi.stubEnv("ASR_PROVIDER", "mock");
  vi.stubEnv("VISION_PROVIDER", "mock");
  vi.resetModules();
  await (await import("../persistence/database.js")).initializeDatabase();
  const runtime = await import("./provider-runtime.js");
  await runtime.initializeProviderSettings();
  const accounts = await import("./account-providers.js");
  return { root, accounts, runtime };
}

describe("request-time BYOK providers", () => {
  it("lets a pasted OpenAI project key configure vision and transcription without writing the key to disk", async () => {
    const { root, accounts, runtime } = await prepare();
    const providers = await accounts.resolveProvidersFromByok({ apiKey: "sk-proj-user-secret-1234" }, publicLookup);
    expect(providers).toMatchObject({
      vision: { provider: "openai", apiKey: "sk-proj-user-secret-1234", baseUrl: "https://api.openai.com/v1", model: "gpt-6-luna" },
      asr: { provider: "openai", model: "whisper-1" }
    });
    expect(runtime.getRuntimeProviders().vision.provider).toBe("mock");
    const catalog = accounts.getPublicProviderCatalog();
    expect(JSON.stringify(catalog)).not.toContain("sk-proj-user-secret-1234");
    expect(catalog.site.vision.provider).toBe("mock");
    const bytes = await readFile(join(root, "koma.sqlite"));
    expect(bytes.toString("utf8")).not.toContain("sk-proj-user-secret-1234");
  });

  it("uses a vision-only Claude key and keeps the site default transcription provider", async () => {
    const { accounts } = await prepare();
    const providers = await accounts.resolveProvidersFromByok({ apiKey: "sk-ant-user-secret-9999" }, publicLookup);
    expect(providers.vision).toMatchObject({ provider: "anthropic", model: "claude-sonnet-5-5" });
    expect(providers.asr.provider).toBe("mock");
  });

  it("requires a provider choice for ambiguous sk- keys and rejects private custom URLs", async () => {
    const { accounts } = await prepare();
    await expect(accounts.resolveProvidersFromByok({ apiKey: "sk-ambiguous-key" }, publicLookup))
      .rejects.toThrow("请选择对应服务商");
    const providers = await accounts.resolveProvidersFromByok({ apiKey: "sk-ambiguous-key", provider: "deepseek" }, publicLookup);
    expect(providers.vision).toMatchObject({ provider: "deepseek", model: "deepseek-flash", baseUrl: "https://api.deepseek.com" });
    await expect(accounts.resolveProvidersFromByok({
      apiKey: "custom-secret",
      provider: "openai-compatible",
      baseUrl: "https://127.0.0.1/v1",
      model: "local-model"
    }, publicLookup)).rejects.toThrow("内网");
  });

  it("falls back to the site default when no browser key is sent", async () => {
    const { accounts } = await prepare();
    expect((await accounts.resolveProvidersFromByok(undefined)).vision.provider).toBe("mock");
    expect(accounts.scrubSecrets("bad credential sk-proj-user-secret-1234", ["sk-proj-user-secret-1234"])).not.toContain("sk-proj-user-secret-1234");
  });
});
