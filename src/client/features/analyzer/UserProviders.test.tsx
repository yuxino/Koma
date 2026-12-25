import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { UserProviders, isProviderCatalog } from "./UserProviders.js";

describe("user BYOK settings", () => {
  it("asks only for an API key on the default form and shows the privacy notice", () => {
    const html = renderToStaticMarkup(<UserProviders language="zh" accountId="1" onUnauthorized={vi.fn()} />);
    expect(html).toContain("我的模型");
    expect(html).toContain("粘贴 API Key");
    expect(html).toContain("自定义 / 高级");
    expect(html).toContain('type="password"');
    expect(html).toContain("只保存在你的浏览器里");
    expect(html).toContain("不会写入服务器或日志");
    expect(html).toContain("https://github.com/yuxino/Koma");
    expect(html).not.toContain("sk-");
  });
});


describe("provider catalog responses", () => {
  const entry = { provider: "example", model: "demo", configured: true };
  const presets = { example: { model: "demo", baseUrl: "" } };
  const catalog = {
    site: { asr: entry, vision: entry },
    options: { asr: ["example"], vision: ["example"] },
    presets: { asr: presets, vision: presets },
    models: { asr: { example: ["demo"] }, vision: { example: ["demo"] } }
  };

  it("accepts the complete model catalog", () => {
    expect(isProviderCatalog(catalog)).toBe(true);
  });

  it("keeps incomplete catalog data out of the settings view", () => {
    expect(isProviderCatalog({ site: { vision: { configured: true }, asr: { configured: true } } })).toBe(false);
    expect(isProviderCatalog({ ...catalog, presets: undefined })).toBe(false);
    expect(isProviderCatalog({ ...catalog, options: { asr: [], vision: {} } })).toBe(false);
    expect(isProviderCatalog({ ...catalog, models: { asr: {}, vision: { example: "invalid" } } })).toBe(false);
    expect(isProviderCatalog(null)).toBe(false);
  });
});
