import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EvidenceTimeline, proportion } from "./EvidenceTimeline.js";

describe("source evidence time scale", () => {
  it("keeps the true source duration and clamps out-of-range values", () => {
    expect(proportion(4000,12000)).toBeCloseTo(100/3);
    expect(proportion(20000,12000)).toBe(100);
    expect(proportion(-4000,12000)).toBe(0);
    expect(proportion(NaN,12000)).toBe(0);
    expect(proportion(12,0)).toBe(0);
  });
  it("renders a keyboard-seekable scale with actual chapter and keyframe timings", () => {
    const html = renderToStaticMarkup(<EvidenceTimeline duration={12000} current={4000} chapters={[{startMs:4000,endMs:8000,title:"Checkout"}]} frames={[{atMs:8000}]} language="en" onSeek={()=>undefined} />);
    expect(html).toContain('aria-label="Seek video"');
    expect(html).toContain('max="12000"');
    expect(html).toContain('aria-valuetext="0:04"');
    expect(html).toContain('title="Checkout"');
    expect(html).toContain('Video evidence timeline');
  });
  it("does not invent a time scale without a duration", () => {
    expect(renderToStaticMarkup(<EvidenceTimeline duration={0} current={0} chapters={[]} frames={[]} language="zh" onSeek={()=>undefined} />)).toBe("");
  });
});
