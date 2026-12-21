import { describe, expect, it, vi } from "vitest";
import { parseTranslatedBatch, translateSubtitles } from "./subtitle-translate.js";

const cues = [
  { startMs: 0, endMs: 1200, text: "这是一段演示字幕。", speaker: "1" },
  { startMs: 1200, endMs: 2400, text: "请翻译这一句。" }
];

describe("subtitle translation", () => {
  it("returns original cues without a model call when translation is unnecessary", async () => {
    const complete = vi.fn();
    const result = await translateSubtitles({ cues, targetLanguage: "zh-CN", provider: mockProvider() }, { requestChatCompletion: complete });
    expect(complete).not.toHaveBeenCalled();
    expect(result).toMatchObject({ sourceLanguage: "zh", targetLanguage: "zh-CN", translated: false, empty: false });
    expect(result.cues[0]).toMatchObject({ text: "这是一段演示字幕。", originalText: "这是一段演示字幕。", speaker: "1" });
  });

  it("returns an empty track for videos with no speech", async () => {
    const result = await translateSubtitles({ cues: [], targetLanguage: "en", provider: mockProvider() });
    expect(result).toEqual({ sourceLanguage: null, targetLanguage: "en", translated: false, empty: true, cues: [] });
  });

  it("uses mock translation that preserves timing", async () => {
    const result = await translateSubtitles({ cues, targetLanguage: "en", provider: mockProvider() });
    expect(result.translated).toBe(true);
    expect(result.cues.map((cue) => cue.text)).toEqual(["[en] 这是一段演示字幕。", "[en] 请翻译这一句。"]);
    expect(result.cues[0]).toMatchObject({ startMs: 0, endMs: 1200, originalText: "这是一段演示字幕。" });
  });

  it("asks the configured or BYOK vision provider to translate cue batches", async () => {
    const complete = vi.fn(async () => JSON.stringify({ cues: [{ i: 0, text: "This is a demo subtitle." }, { i: 1, text: "Please translate this line." }] }));
    const provider = { provider: "openai" as const, apiKey: "sk-proj-user-secret-1234", baseUrl: "https://api.openai.com/v1", model: "gpt-6-luna" };
    const result = await translateSubtitles({ cues, targetLanguage: "en", provider }, { requestChatCompletion: complete });
    expect(complete).toHaveBeenCalledOnce();
    expect(complete.mock.calls[0]?.[0].provider.apiKey).toBe("sk-proj-user-secret-1234");
    expect(String(complete.mock.calls[0]?.[0].userContent)).toContain("English");
    expect(result.cues.map((cue) => cue.text)).toEqual(["This is a demo subtitle.", "Please translate this line."]);
    expect(JSON.stringify(result)).not.toContain("sk-proj-user-secret-1234");
  });

  it("parses fenced model JSON and rejects empty translations", () => {
    expect(parseTranslatedBatch("```json\n{\"cues\":[{\"text\":\"Hello\"}]}\n```", 1)).toEqual(["Hello"]);
    expect(() => parseTranslatedBatch("not json", 1)).toThrow("无法解析");
  });
});

function mockProvider() {
  return { provider: "mock" as const, apiKey: "", baseUrl: "", model: "" };
}
