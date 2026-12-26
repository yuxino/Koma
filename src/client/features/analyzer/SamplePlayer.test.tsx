import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { matchingSampleLines, PublicSample } from "./PublicSample.js";
import { SamplePlayer, markerTime, sampleCue } from "./SamplePlayer.js";

describe("coast sample player", () => {
  it.each(["en", "zh"] as const)("keeps native playback until %s hydration", language => {
    const html = renderToStaticMarkup(<PublicSample language={language} />);
    expect(html).toMatch(/<video[^>]+controls=""/);
    expect(html).toContain('preload="none"');
    expect(html).toContain('kind="captions"');
    expect(html).not.toContain("film-controls");
  });
  it.each(["en", "zh"] as const)("upgrades %s playback without changing the media or captions", language => {
    const html = renderToStaticMarkup(<SamplePlayer language={language} title="Coast" interactive
      lines={matchingSampleLines(language, "")} failure="Failed" onChapter={() => {}}/>);
    expect(html).not.toMatch(/<video[^>]+controls=""/);
    expect(html).toContain('src="/koma-coast.mp4?v=2"');
    expect(html).toContain('src="/koma-sample-' + language + '.vtt"');
    expect(html).toContain('aria-label="' + (language === "zh" ? "播放" : "Play") + '"');
    expect(html).toContain('aria-label="' + (language === "zh" ? "字幕" : "Captions") + '"');
    expect(html).toContain('aria-label="' + (language === "zh" ? "全屏" : "Fullscreen") + '"');
    expect(html).toContain('type="range"');
    expect(html).toContain('aria-valuetext="0:00 / 0:12"');
    expect(html.match(/data-second="\d+"/g)).toEqual(['data-second="0"', 'data-second="4"', 'data-second="8"']);
    expect(html).not.toMatch(/Volume|音量/);
  });
  it("lets a tap land exactly on a shot while preserving frame-level positions nearby", () => {
    const lines = matchingSampleLines("en", "");
    expect(markerTime(lines, 0.04, 12, 420)).toBe(0);
    expect(markerTime(lines, 3.99, 12, 420)).toBe(4);
    expect(markerTime(lines, 8.17, 12, 232)).toBe(8);
    expect(markerTime(lines, 8.17, 12, 420)).toBe(8.17);
    expect(markerTime(lines, 6.52, 12, 232)).toBe(6.52);
  });
  it.each([[0, 0], [3.99, 0], [4, 4], [7.99, 4], [8, 8], [12, 8]])("matches the chapter at %s s", (time, chapter) => {
    expect(sampleCue(matchingSampleLines("en", ""), time).seconds).toBe(chapter);
  });
});
