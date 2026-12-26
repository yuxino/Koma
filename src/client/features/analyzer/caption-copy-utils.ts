import type { SubtitleCue } from "../../../server/shared/subtitles.js";

/** Copy editors accept only plain cue text, without adding SRT/VTT markup or timing blocks. */
export function invalidCaptionText(text: string): boolean {
  return !text.trim() || /\n\s*\n|-->|[<>\u0000]/.test(text);
}

export function applyCaptionEdits(cues: readonly SubtitleCue[], edits: ReadonlyMap<number, string>): SubtitleCue[] {
  return cues.map((cue, index) => edits.has(index) ? { ...cue, text: edits.get(index)!.trim() } : cue);
}
