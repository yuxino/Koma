import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AdminAvatar } from "./AdminAvatar.js";
import { AdminVideoPlayer } from "./AdminVideoPlayer.js";

const labels = { missing: "Video file is missing", loading: "Loading video", unsupported: "This format cannot be played", unauthorized: "Administrator session expired", failed: "Unable to load video" };

describe("admin identity and playback UI", () => {
  it("renders a stored avatar and a clean initials fallback", () => {
    expect(renderToStaticMarkup(<AdminAvatar owner={{ login: "mimi", name: "Mimi", avatarUrl: "https://example.com/mimi.png" }} />)).toContain('src="https://example.com/mimi.png"');
    expect(renderToStaticMarkup(<AdminAvatar owner={{ login: "kiri", name: null, avatarUrl: "" }} fallback="Kiri" />)).toContain(">K</span>");
    expect(renderToStaticMarkup(<AdminAvatar owner={null} fallback="Legacy" />)).toContain(">L</span>");
  });

  it("shows a missing-media state instead of a player when the file is gone", () => {
    const html = renderToStaticMarkup(<AdminVideoPlayer jobId="job-1" mediaAvailable={false} labels={labels} />);
    expect(html).toContain("Video file is missing");
    expect(html).not.toContain("<video");
  });
});
