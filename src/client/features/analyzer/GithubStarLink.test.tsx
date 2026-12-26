import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { GithubStarLink, WorkspaceRepositoryLink } from "./GithubStarLink.js";

describe("GitHub star entry", () => {
  it("renders an unknown count and accessible repository link without a browser or API request", () => {
    const fetcher = vi.spyOn(globalThis, "fetch");
    try {
      const html = renderToStaticMarkup(<GithubStarLink language="zh" />);
      expect(html).toContain('href="https://github.com/yuxino/Koma"');
      expect(html).toContain('aria-label="在 GitHub 上查看 Koma"');
      expect(html).toContain('class="repository-link"');
      expect(html).toContain('data-product-stars="unknown"');
      expect(html).toContain('target="_blank" rel="noopener noreferrer"');
      expect(html).toContain('data-star-count="">—</span>');
      const privateHtml = renderToStaticMarkup(<WorkspaceRepositoryLink language="en" />);
      expect(privateHtml).toContain('href="https://github.com/yuxino/Koma"');
      expect(privateHtml).toContain('aria-label="View Koma on GitHub"');
      expect(privateHtml).not.toMatch(/data-product-stars|data-star-count/);
      expect(fetcher).not.toHaveBeenCalled();
    } finally { fetcher.mockRestore(); }
  });
});
