import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import ffmpegStatic from "ffmpeg-static";
import { expect, it } from "vitest";

const ffprobe = process.env.FFPROBE_PATH || createRequire(import.meta.url)("@ffprobe-installer/ffprobe").path;

it("keeps the silent sample and subtitle seek targets aligned", () => {
  const { streams, packets } = JSON.parse(execFileSync(ffprobe, [
    "-v", "error", "-show_entries", "stream=codec_type,duration:packet=pts_time,flags",
    "-of", "json", "public/koma-coast.mp4"
  ], { encoding: "utf8" }));
  expect(streams).toEqual([{ codec_type: "video", duration: "12.000000" }]);
  const syncFrames = packets
    .filter((frame: { flags: string }) => frame.flags.includes("K"))
    .map((frame: { pts_time: string }) => Number(frame.pts_time));
  expect(syncFrames).toEqual(expect.arrayContaining([0, 4, 8]));
});

it("shows motion throughout each chapter instead of holding a still for four seconds", () => {
  const frames = execFileSync(process.env.FFMPEG_PATH || ffmpegStatic || "ffmpeg", [
    "-v", "error", "-i", "public/koma-coast.mp4", "-vf", "fps=4,scale=80:45",
    "-pix_fmt", "gray", "-f", "rawvideo", "-"
  ]);
  const pixels = 80 * 45;
  expect(frames.length).toBe(48 * pixels);
  for (const start of [0, 16, 32]) {
    let moving = 0;
    for (let frame = start + 1; frame < start + 16; frame++) {
      let changes = 0;
      for (let i = frame * pixels; i < (frame + 1) * pixels; i++) {
        if (Math.abs(frames[i] - frames[i - pixels]) > 3) changes++;
      }
      if (changes > pixels * 0.01) moving++;
    }
    expect(moving).toBeGreaterThanOrEqual(10);
  }
});
