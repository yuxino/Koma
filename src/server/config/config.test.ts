import { describe, expect, it, vi } from "vitest";
import { asrProviderPresets, normalizeProvider, resolveProvider, resolveRetiredVisionModel, visionProviderPresets } from "./config.js";

describe("provider resolution", () => {
  it("keeps an explicitly configured real provider when a key exists", () => {
    expect(resolveProvider("dashscope", true)).toBe("dashscope");
    expect(resolveProvider("openai-compatible", true)).toBe("openai-compatible");
  });

  it("falls back to mock when a real provider is requested without a key", () => {
    expect(resolveProvider("dashscope", false)).toBe("mock");
    expect(resolveProvider("openai-compatible", false)).toBe("mock");
  });

  it("keeps mock and unknown values as-is so misconfiguration still surfaces later", () => {
    expect(resolveProvider("mock", false)).toBe("mock");
    expect(resolveProvider("something-else", true)).toBe("something-else");
  });

  it("ships useful presets without locking users to Qwen", () => {
    expect(asrProviderPresets.groq).toMatchObject({ model: "whisper-large-v3-turbo", keyEnv: "GROQ_API_KEY" });
    expect(asrProviderPresets.openai).toMatchObject({ model: "whisper-1", keyEnv: "OPENAI_API_KEY" });
    expect(visionProviderPresets.openai).toMatchObject({ model: "gpt-6-luna", keyEnv: "OPENAI_API_KEY" });
    expect(visionProviderPresets.dashscope).toMatchObject({ model: "qwen3.8-flash", keyEnv: "DASHSCOPE_API_KEY" });
    expect(visionProviderPresets.gemini).toMatchObject({ model: "gemini-3.5-flash-lite", keyEnv: "GEMINI_API_KEY" });
    expect(visionProviderPresets.groq).toMatchObject({ model: "qwen/qwen3.8-27b", keyEnv: "GROQ_API_KEY" });
    expect(visionProviderPresets.openrouter).toMatchObject({ model: "openrouter/free", keyEnv: "OPENROUTER_API_KEY" });
    expect(visionProviderPresets.anthropic).toMatchObject({ model: "claude-sonnet-5-5", keyEnv: "ANTHROPIC_API_KEY" });
    expect(visionProviderPresets.deepseek).toMatchObject({ model: "deepseek-flash", baseUrl: "https://api.deepseek.com" });
    expect(visionProviderPresets.xai).toMatchObject({ model: "grok-4.7", baseUrl: "https://api.x.ai/v1" });
    expect(visionProviderPresets.gemini.baseUrl).toContain("generativelanguage.googleapis.com");
  });

  it("rewrites retired vision model IDs to the current presets", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveRetiredVisionModel("qwen3-vl-flash")).toBe("qwen3.8-flash");
    expect(resolveRetiredVisionModel("gemini-2.5-flash")).toBe("gemini-3.5-flash-lite");
    expect(resolveRetiredVisionModel("meta-llama/llama-4-scout-17b-16e-instruct")).toBe("qwen/qwen3.8-27b");
    expect(resolveRetiredVisionModel("gpt-6-luna")).toBe("gpt-6-luna");
    expect(resolveRetiredVisionModel("gpt-4.1-mini")).toBe("gpt-4.1-mini");
    warn.mockRestore();
  });

  it("normalizes provider names and uses a fallback for unsupported values", () => {
    expect(normalizeProvider("GROQ", ["mock", "groq"] as const, "mock")).toBe("groq");
    expect(normalizeProvider("typo", ["mock", "groq"] as const, "mock")).toBe("mock");
  });
});
