import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { WorkspacePlayer } from "./WorkspacePlayer.js";
import {
  audioState,
  changeVolume,
  progress,
  seek,
  syncNativeCaptions,
  toggleMute,
} from "./playback.js";

function media(props: Partial<HTMLVideoElement> = {}) {
  return {
    readyState: 4,
    currentTime: 0,
    duration: 90,
    muted: false,
    volume: 0.4,
    ...props,
  } as HTMLVideoElement;
}

describe("workspace video playback", () => {
  it("preserves native preload, poster, accessibility and private URLs before hydration", () => {
    const html = renderToStaticMarkup(
      <WorkspacePlayer
        language="en"
        src="/private/media"
        preload="metadata"
        aria-label="Interview"
        poster="/private/poster"
        ref={createRef()}
        duration={90}
        captions={{
          visible: true,
          toggle: vi.fn(),
          overlay: <div className="video-subtitle">Two lines</div>,
        }}
      >
        <track kind="subtitles" src="blob:test" label="Subtitles" />
      </WorkspacePlayer>,
    );
    expect(html).toContain('data-vido-control="player"');
    expect(html).toMatch(/<video[^>]+controls=""/);
    expect(html).toContain('aria-label="Interview"');
    expect(html).toContain('src="/private/media"');
    expect(html).toContain('preload="metadata"');
    expect(html).toContain('poster="/private/poster"');
    expect(html).toContain('kind="subtitles"');
    expect(html).toContain('class="video-subtitle"');
    expect(html).not.toContain("autoPlay");
    expect(html).not.toContain("href=");
  });

  it("keeps local previews muted and directly uses the browser object URL", () => {
    const html = renderToStaticMarkup(
      <WorkspacePlayer language="zh" src="blob:local-file" muted preload="auto" />,
    );
    expect(html).toContain('src="blob:local-file"');
    expect(html).toContain('muted=""');
    expect(html).toContain('preload="auto"');
  });

  it("retains volume across mute and restores sound after dragging to zero", () => {
    const video = media();
    toggleMute(video);
    expect(audioState(video)).toEqual({ present: true, muted: true, volume: 0.4 });
    toggleMute(video);
    expect(audioState(video)).toEqual({ present: true, muted: false, volume: 0.4 });
    changeVolume(video, -0.05);
    expect(video.volume).toBe(0);
    expect(video.muted).toBe(true);
    toggleMute(video);
    expect(video.muted).toBe(false);
    expect(video.volume).toBe(1);
    changeVolume(video, 1.1);
    expect(video.volume).toBe(1);
  });

  it("shows volume for unknown media and hides it only for confirmed silent tracks", () => {
    const video = Object.assign(media(), { audioTracks: { length: 0 } });
    expect(audioState(video).present).toBe(false);
    expect(audioState(media()).present).toBe(true);
    video.audioTracks.length = 1;
    expect(audioState(video).present).toBe(true);
  });

  it("bounds time jumps on the same native media without starting or reloading it", () => {
    const video = media({ readyState: 0, duration: NaN, load: vi.fn(), play: vi.fn() });
    seek(video, 120, 60);
    expect(video.currentTime).toBe(60);
    expect(progress(video, 60)).toEqual({ time: 60, duration: 60, buffered: 0 });
    seek(video, -5, 60);
    expect(video.currentTime).toBe(0);
    expect(video.load).not.toHaveBeenCalled();
    expect(video.play).not.toHaveBeenCalled();
  });

  it("shows WebVTT in native iOS fullscreen and restores the React overlay on exit", () => {
    const track = { mode: "disabled" };
    const video = Object.assign(media(), {
      textTracks: [track],
      webkitDisplayingFullscreen: true,
      ownerDocument: { pictureInPictureElement: null },
    });
    syncNativeCaptions(video, true);
    expect(track.mode).toBe("showing");
    video.webkitDisplayingFullscreen = false;
    syncNativeCaptions(video, true);
    expect(track.mode).toBe("disabled");
  });
});
