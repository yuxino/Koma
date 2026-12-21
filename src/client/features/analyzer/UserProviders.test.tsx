import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { UserProviders } from "./UserProviders.js";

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
