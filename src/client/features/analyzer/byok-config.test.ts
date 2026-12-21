import { describe, expect, it } from "vitest";
import { byokRequestPayload, byokStorageKey, byokVisionConfigured, clearByokConfig, loadByokConfig, saveByokConfig } from "./byok-config.js";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => { data[key] = value; },
    removeItem: (key: string) => { delete data[key]; },
    data
  };
}

describe("browser BYOK storage", () => {
  it("keeps the key in local storage for one GitHub account only", () => {
    const storage = memoryStorage();
    expect(saveByokConfig(storage, "42", {
      version: 1,
      apiKey: "sk-proj-browser-secret",
      provider: "openai",
      visionModel: "gpt-6-luna",
      baseUrl: "",
      model: "",
      asrProvider: "",
      asrModel: "",
      asrApiKey: ""
    })).toBe(true);
    expect(loadByokConfig(storage, "42").apiKey).toBe("sk-proj-browser-secret");
    expect(loadByokConfig(storage, "7").apiKey).toBe("");
    expect(byokVisionConfigured(loadByokConfig(storage, "42"))).toBe(true);
    expect(byokRequestPayload(loadByokConfig(storage, "42"))?.apiKey).toBe("sk-proj-browser-secret");
    expect(storage.data[byokStorageKey("42")]).toContain("sk-proj-browser-secret");
    clearByokConfig(storage, "42");
    expect(loadByokConfig(storage, "42").apiKey).toBe("");
  });
});
