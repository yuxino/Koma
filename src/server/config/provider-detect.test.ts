import { describe, expect, it } from "vitest";
import { detectProviderFromApiKey, providerSupportsAsr } from "./provider-detect.js";

describe("detectProviderFromApiKey", () => {
  it.each([
    ["sk-ant-api03-example", "anthropic"],
    ["sk-or-v1-example", "openrouter"],
    ["sk-proj-example", "openai"],
    ["AIzaSyExampleKey", "gemini"],
    ["gsk_example", "groq"],
    ["xai-example", "xai"]
  ] as const)("maps %s to %s", (apiKey, provider) => {
    expect(detectProviderFromApiKey(apiKey)).toEqual({ provider, ambiguous: false, candidates: [provider] });
  });

  it("asks the user to choose when a generic sk- key is ambiguous", () => {
    expect(detectProviderFromApiKey("sk-generic-example")).toEqual({
      provider: null,
      ambiguous: true,
      candidates: ["openai", "deepseek", "dashscope"]
    });
  });

  it("returns no match for an unknown prefix", () => {
    expect(detectProviderFromApiKey("custom-key")).toEqual({ provider: null, ambiguous: false, candidates: [] });
  });

  it("knows which detected providers can also transcribe", () => {
    expect(providerSupportsAsr("openai")).toBe(true);
    expect(providerSupportsAsr("groq")).toBe(true);
    expect(providerSupportsAsr("anthropic")).toBe(false);
    expect(providerSupportsAsr("gemini")).toBe(false);
  });
});
