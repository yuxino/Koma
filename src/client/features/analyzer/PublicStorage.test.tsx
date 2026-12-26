import { type EffectCallback } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { copyFor } from "../../shared/public-copy.js";
import { publicPageTitle, publicPath } from "../../shared/public-site.js";
import App from "./App.js";

// Server rendering normally skips effects. Collect only App's effects, including
// the language preference write and title update, without mounting media.
const effects: EffectCallback[] = [];
vi.mock("react", async importOriginal => ({
  ...await importOriginal<typeof import("react")>(),
  useEffect: (effect: EffectCallback) => effects.push(effect)
}));
vi.mock("./github-session.js", () => ({ useGithubSession: () => ({ loading: false }) }));
afterEach(() => { effects.length = 0; vi.unstubAllGlobals(); });

for (const language of ["en", "zh"] as const) {
  it.each(["getter", "draft getter", "getItem", "setItem", "quota", "available"])(
    `renders ${language} public content with storage %s`, fault => {
      const other = language === "en" ? "zh" : "en";
      const denied = () => new DOMException("Blocked", "SecurityError");
      const storage = {
        getItem(key: string) {
          if (fault === "getItem") throw denied();
          return key === "koma-language" ? other : null;
        },
        setItem: vi.fn(() => {
          if (fault === "setItem") throw denied();
          if (fault === "quota") throw new DOMException("Full", "QuotaExceededError");
        })
      };
      const win = Object.assign(new EventTarget(), {
        location: { pathname: publicPath(language), hash: "" }, navigator: { language: other }
      });
      Object.defineProperty(win, "localStorage", { get() {
        if (fault === "getter" || fault === "draft getter") throw denied();
        return storage;
      } });
      const doc = Object.assign(new EventTarget(), {
        title: "", documentElement: { lang: "" }, getElementById: () => null,
        querySelectorAll: () => [], head: { insertAdjacentHTML: vi.fn() }
      });
      vi.stubGlobal("window", win);
      vi.stubGlobal("document", doc);
      vi.stubGlobal("fetch", async () => ({ ok: false }));
      const pending: EffectCallback[] = [];
      function Entry() {
        const tree = App(fault === "draft getter" ? { initialLanguage: language } : {});
        pending.push(...effects.splice(0));
        return tree;
      }
      const html = renderToStaticMarkup(<Entry />);
      for (const effect of pending) effect();
      expect(doc.documentElement.lang).toBe(language === "zh" ? "zh-CN" : "en");
      expect(doc.title).toBe(publicPageTitle(language));
      expect(html).toContain(copyFor(language).h1);
      expect(html).toContain(language === "zh" ? "试搜字幕" : "Try caption search");
      expect(html).toContain(`href="${publicPath(language)}" hrefLang="${doc.documentElement.lang}" aria-current="page"`);
      if (fault === "available") expect(storage.setItem).toHaveBeenCalledWith("koma-language", language);
    });
}
