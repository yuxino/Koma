import { describe, expect, it } from "vitest";
import { cuesToSrt, cuesToVtt, originalCues } from "../../../server/shared/subtitles.js";
import { applyCaptionEdits, invalidCaptionText } from "./caption-copy-utils.js";

describe("caption copy", () => {
  it("exports every original cue in order, retaining overlap, timestamps and the untouched source", () => {
    const original = originalCues([
      { startMs: 0, endMs: 1800, text: "Opennig", speaker: "1" },
      { startMs: 1500, endMs: 2500, text: "原文", speaker: "2" },
      { startMs: 3600, endMs: 4500, text: "End" }
    ]);
    const draft = applyCaptionEdits(original, new Map([[0, " Opening & 確認\nمرحبا "]]));
    expect(draft[0]).toMatchObject({ startMs: 0, endMs: 1800, text: "Opening & 確認\nمرحبا", speaker: "1", originalText: "Opennig" });
    expect(original[0].text).toBe("Opennig");
    expect(cuesToSrt(draft)).toBe("1\n00:00:00,000 --> 00:00:01,800\nOpening & 確認\nمرحبا\n\n2\n00:00:01,500 --> 00:00:02,500\n原文\n\n3\n00:00:03,600 --> 00:00:04,500\nEnd\n");
    expect(cuesToVtt(draft)).toBe("WEBVTT\n\n00:00:00.000 --> 00:00:01.800\nOpening &amp; 確認\nمرحبا\n\n00:00:01.500 --> 00:00:02.500\n原文\n\n00:00:03.600 --> 00:00:04.500\nEnd\n");
    expect(cuesToSrt(original)).toContain("Opennig");
  });
  it("preserves multiline plain text but rejects an empty cue or markup/timing delimiter", () => {
    for (const value of ["", "  ", "A\n\nB", "A\n  \nB", "1 --> 2", "<b>text</b>", "\u0000"]) expect(invalidCaptionText(value)).toBe(true);
    for (const value of ["Hello", "A\nB", "中文 & العربية", "3 + 2 = 5"]) expect(invalidCaptionText(value)).toBe(false);
  });
});
