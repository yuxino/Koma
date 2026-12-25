import { describe, expect, it, vi } from "vitest";
import { sampleScreenControls } from "./SamplePlayerScreen.js";

function harness() {
  const trigger = { focus: vi.fn() };
  const doc = Object.assign(new EventTarget(), {
    activeElement: trigger, fullscreenEnabled: true, fullscreenElement: null as unknown,
    exitFullscreen: vi.fn(() => {
      doc.fullscreenElement = null;
      doc.dispatchEvent(new Event("fullscreenchange"));
    })
  });
  let open = false;
  const box = Object.assign(new EventTarget(), {
    ownerDocument: doc,
    contains: (node: unknown) => node === trigger,
    focus: vi.fn(),
    setAttribute: vi.fn(),
    removeAttribute: vi.fn(() => { open = false; }),
    showPopover: vi.fn(() => { open = true; }),
    matches: () => open,
    requestFullscreen: vi.fn(async (): Promise<void> => { throw new Error("Denied"); })
  });
  const media = { textTracks: [{ mode: "hidden" }], currentTime: 4.75, playbackRate: 1.5 };
  const update = vi.fn(), unavailable = vi.fn();
  const controls = sampleScreenControls(box as unknown as HTMLDivElement, media as unknown as HTMLVideoElement, update, unavailable);
  return { box, media, doc, controls, trigger, update, unavailable };
}

describe("sample screen presentation", () => {
  it("keeps the native element fullscreen path when available", async () => {
    const { box, doc, controls, update } = harness();
    box.requestFullscreen.mockImplementation(async () => {
      doc.fullscreenElement = box;
      doc.dispatchEvent(new Event("fullscreenchange"));
    });
    await controls.toggle();
    expect(update).toHaveBeenLastCalledWith("fullscreen");
    await controls.toggle();
    expect(doc.exitFullscreen).toHaveBeenCalledOnce();
    expect(update).toHaveBeenLastCalledWith("inline");
    expect(box.showPopover).not.toHaveBeenCalled();
    controls.destroy();
  });
  it("uses iOS video fullscreen with the WebVTT track before the window fallback", async () => {
    const { box, media, controls } = harness();
    const enter = vi.fn();
    Object.assign(media, { webkitEnterFullscreen: enter });
    await controls.toggle();
    expect(enter).toHaveBeenCalledOnce();
    expect(media.textTracks[0].mode).toBe("showing");
    expect(box.showPopover).not.toHaveBeenCalled();
    controls.destroy();
  });
  it("handles an error event even before the promise rejects and exits with Escape", async () => {
    const { box, doc, controls, update, trigger, media } = harness();
    box.requestFullscreen.mockImplementation(async () => {
      doc.dispatchEvent(new Event("fullscreenerror"));
      expect(update).toHaveBeenCalledWith("window");
      throw new Error("Denied");
    });
    await controls.toggle();
    expect(box.setAttribute).toHaveBeenCalledWith("popover", "manual");
    expect(box.showPopover).toHaveBeenCalledOnce();
    expect(box.focus).toHaveBeenCalledOnce();
    doc.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));
    expect(box.removeAttribute).toHaveBeenCalledWith("popover");
    expect(update).toHaveBeenLastCalledWith("inline");
    expect(trigger.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(media).toMatchObject({ currentTime: 4.75, playbackRate: 1.5 });
    controls.destroy();
  });
  it("leaves the top layer with the same button and ignores late fullscreen errors", async () => {
    const { doc, box, controls, update } = harness();
    await controls.toggle();
    await controls.toggle();
    doc.dispatchEvent(new Event("fullscreenerror"));
    expect(box.showPopover).toHaveBeenCalledOnce();
    expect(update).toHaveBeenLastCalledWith("inline");
    controls.destroy();
  });
  it("restores the inline player when top-layer presentation also fails", async () => {
    const { box, controls, unavailable } = harness();
    box.showPopover.mockImplementation(() => { throw new Error("Unsupported"); });
    await controls.toggle();
    expect(box.removeAttribute).toHaveBeenCalledWith("popover");
    expect(unavailable).toHaveBeenCalledOnce();
    controls.destroy();
  });
  it("ignores pending native rejections after unmount", async () => {
    const { box, controls, update } = harness();
    const attempt = controls.toggle();
    controls.destroy();
    await attempt;
    expect(box.showPopover).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });
});
