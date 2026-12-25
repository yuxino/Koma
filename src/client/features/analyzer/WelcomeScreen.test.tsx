import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { copyFor } from "../../shared/public-copy.js";
import { WelcomeScreen } from "./WelcomeScreen.js";

describe("public welcome content", () => {
  it.each(["en", "zh"] as const)("renders crawlable %s product facts, FAQ, and the current repository", language => {
    const html = renderToStaticMarkup(<WelcomeScreen language={language} enabled unavailable={false} expired={false} error="" onRefresh={() => undefined} />);
    const copy = copyFor(language);
    expect(html).toContain(copy.h1);
    expect(html).toContain(`href="/api/auth/github?returnTo=${language === "zh" ? "%2Fzh%2F" : "%2F"}"`);
    expect(html).toContain(copy.privacyLink);
    expect(html).toContain(copy.faq[0].question);
    expect(html).toContain(copy.steps[0].title);
    expect(html).toContain('href="#sample"');
    expect(html).toContain(language === "zh" ? "试搜字幕" : "Try caption search");
    expect(html).toContain(`href="${language === "zh" ? "/zh/guide/" : "/guide/"}"`);
    expect(html).toContain("https://github.com/yuxino/Koma");
    expect(html).not.toContain("yuxino-labs/koma");
  });
  it.each(["en", "zh"] as const)("keeps the %s sample usable when sign-in is down", language => {
    const html = renderToStaticMarkup(<WelcomeScreen language={language} enabled unavailable expired={false} error="" onRefresh={() => undefined} />);
    const copy = copyFor(language);
    expect(html).toContain(copy.loginUnavailable);
    expect(html).toContain(copy.checkAgain);
    expect(html).not.toContain("/api/auth/github");
    expect(html).toContain('href="#sample"');
    expect(html).toContain(language === "zh" ? "试搜字幕" : "Try caption search");
    expect(html).toContain('id="sample"');
    expect(html).toContain('id="sample-caption-query"');
  });
});
