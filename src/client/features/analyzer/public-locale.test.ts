import { afterEach, expect, it, vi } from "vitest";
import { rememberPublicLanguage } from "./public-locale.js";

afterEach(() => vi.unstubAllGlobals());

it("records only an accepted native public switch, without carrying a URL query or fragment", () => {
  const save = vi.fn();
  vi.stubGlobal("window", { location: new URL("https://example.test/"), sessionStorage: { setItem: save } });
  const link = {
    lang: "zh-CN", href: "https://example.test/zh/?query=ignored#sample",
    ownerDocument: { documentElement: { lang: "en" }, location: { hash: "#sample" }, getElementById: (id: string) => id === "sample" },
    hash: "", hasAttribute: () => false
  };
  const click = { type: "click", target: { closest: () => link }, button: 0 };
  const tap = (extra = {}) => rememberPublicLanguage({ ...click, ...extra } as unknown as MouseEvent);
  tap({ defaultPrevented: true });
  tap({ ctrlKey: true });
  tap({ button: 1 });
  expect(save).not.toHaveBeenCalled();
  tap();
  expect(save).toHaveBeenCalledOnce();
  expect(link.hash).toBe("#sample");
  expect(JSON.parse(save.mock.calls[0][1])).toEqual({ locale: "zh-cn", path: "/zh/", at: expect.any(Number) });
  link.lang = "en";
  tap();
  expect(save).toHaveBeenCalledOnce();
});

it("leaves a native guide link intact if tab storage is disabled", () => {
  const location = new URL("https://example.test/guide/");
  vi.stubGlobal("window", { location, get sessionStorage() { throw new Error("unavailable"); } });
  const link = {
    lang: "zh-CN", href: "https://example.test/zh/guide/",
    ownerDocument: { documentElement: { lang: "en" }, location }, hasAttribute: () => false
  };
  const event = { type: "click", button: 0, target: { closest: () => link }, preventDefault: vi.fn() };
  rememberPublicLanguage(event as unknown as MouseEvent);
  expect(event.preventDefault).not.toHaveBeenCalled();
  expect(link.href).toBe("https://example.test/zh/guide/");
});
