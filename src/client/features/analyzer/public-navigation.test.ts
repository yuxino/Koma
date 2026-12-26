import { describe, expect, it, vi } from "vitest";
import { bindPublicNavigation } from "./public-navigation.js";

function setup() {
  const doc = Object.assign(new EventTarget(), {
    location: { hash: "#faq" },
    getElementById: (id: string) => id === "faq"
  });
  const focus = vi.fn();
  const menu = { open: true, contains: () => false, querySelector: () => ({ focus }) };
  const link = { closest: () => menu, hasAttribute: () => false, hreflang: "", hash: "" };
  const header = Object.assign(new EventTarget(), {
    ownerDocument: doc, querySelectorAll: () => [menu], closest: () => link
  });
  const dispose = bindPublicNavigation(header as unknown as HTMLElement);
  return { doc, header, menu, link, focus, dispose };
}

describe("public navigation", () => {
  it("closes an open menu from the document on Escape and restores focus only once", () => {
    const { doc, menu, focus, dispose } = setup();
    const escape = () => doc.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));
    escape();
    expect(menu.open).toBe(false);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    escape();
    expect(focus).toHaveBeenCalledTimes(1);
    dispose();
    menu.open = true;
    escape();
    expect(menu.open).toBe(true);
  });

  it.each(["pointerdown", "focusin"])("dismisses on an outside %s without stealing focus", type => {
    const { doc, menu, focus } = setup();
    doc.dispatchEvent(new Event(type));
    expect(menu.open).toBe(false);
    expect(focus).not.toHaveBeenCalled();
  });

  it("keeps normal section navigation and carries the current section to another language", () => {
    const { header, menu, link } = setup();
    const follow = () => header.dispatchEvent(new Event("click", { cancelable: true }));
    expect(follow()).toBe(true);
    expect(menu.open).toBe(false);
    expect(link.hash).toBe("");
    menu.open = true;
    link.hreflang = "zh-CN";
    expect(follow()).toBe(true);
    expect(link.hash).toBe("#faq");
    expect(menu.open).toBe(false);
  });

  it("selecting the current language closes its menu without resetting the page", () => {
    const { header, menu, link, focus } = setup();
    link.hreflang = "en";
    link.hasAttribute = () => true;
    expect(header.dispatchEvent(new Event("click", { cancelable: true }))).toBe(false);
    expect(menu.open).toBe(false);
    expect(focus).toHaveBeenCalledOnce();
  });
});
