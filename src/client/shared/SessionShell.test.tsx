import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../features/analyzer/App.js";
import AdminApp from "../features/admin/AdminApp.js";
import { LoadingContent, SessionShell } from "./SessionShell.js";

afterEach(() => vi.unstubAllGlobals());

describe("private first paint", () => {
  it.each(["/", "/zh/", "/jobs/10000000-0000-4000-8000-000000000012", "/admin", "/admin/"])(
    "renders the same initial tree as the private HTML for %s",
    pathname => {
      vi.stubGlobal("window", {
        location: { pathname, hash: "" }, localStorage: { getItem: () => null }, navigator: { language: "zh-CN" }
      });
      vi.stubGlobal("document", { getElementById: () => ({ dataset: { sessionBootstrap: "private" } }) });
      const route = pathname.startsWith("/admin") ? <AdminApp /> : <App />;
      expect(renderToString(route)).toBe(renderToString(<SessionShell />));
    }
  );

  it("hydrates the same safe markup before checking either kind of session", () => {
    const initial = renderToString(<SessionShell />);
    for (const language of ["en", "zh"] as const) {
      expect(renderToString(<SessionShell language={language} />)).toBe(initial);
      expect(renderToString(<SessionShell language={language} failure="admin" />)).toBe(initial);
    }
    expect(initial).toContain('aria-busy="true"');
    expect(initial).toContain('role="status"');
    expect(initial).toContain('src="/koma-mark.webp"');
    expect(initial).not.toMatch(/<form|<input|<a |<video|api\/|id="welcome-title"|account-|admin-login/);
  });

  it("keeps the result shape while the authenticated request runs", () => {
    const result = renderToString(<LoadingContent label="正在打开这次分析…" result />);
    expect(result).toContain('class="session-preview result-preview"');
    expect(result).toContain('aria-label="正在打开这次分析…"');
    expect(result).not.toContain("session-bootstrap-header");
  });

  it.each([
    ["session", "zh", "暂时无法恢复会话", "重试"],
    ["admin", "en", "administrator session", "Retry"],
    ["page", "zh", "页面加载失败", "重试"]
  ] as const)("offers a retry when %s fails", (failure, language, message, button) => {
    const markup = renderToString(<SessionShell failure={failure} language={language} onRetry={() => {}} />);
    expect(markup).toContain('aria-busy="false"');
    expect(markup).toContain('role="alert"');
    expect(markup).toContain(message);
    expect(markup).toContain(`>${button}</button>`);
    expect(markup).not.toContain("session-preview");
  });
});
