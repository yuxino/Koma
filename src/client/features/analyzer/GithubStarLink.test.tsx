import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { GithubStarLink } from "./GithubStarLink.js";

describe("GitHub star entry", () => {
  it("renders an unknown count and accessible repository link without a browser or API request", () => {
    const fetcher = vi.spyOn(globalThis, "fetch");
    try {
      const html = renderToStaticMarkup(<GithubStarLink language="zh" />);
      expect(html).toContain('href="https://github.com/yuxino/Koma"');
      expect(html).toContain('aria-label="在 GitHub 上查看 Koma"');
      expect(html).toContain('class="repository-link"');
      expect(html).toContain('target="_blank" rel="noopener noreferrer"');
      expect(html).toContain('data-star-count="">—</span>');
      expect(html).not.toContain("299");
      expect(fetcher).not.toHaveBeenCalled();
    } finally { fetcher.mockRestore(); }
  });
});
