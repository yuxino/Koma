import { LocalePostcard } from "../../shared/LocalePostcard.js";
import { useEffect, useRef } from "react";
import { ThemeToggle } from "../../shared/ThemeToggle.js";
import { bindPublicNavigation } from "./public-navigation.js";
import { GithubStarLink } from "./GithubStarLink.js";
import { publicPath, type PublicLanguage } from "../../shared/public-site.js";

export function PublicHeader({ language, guide = false }: { language: PublicLanguage; guide?: boolean }) {
  const zh = language === "zh";
  const home = publicPath(language);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    if (header.current) return bindPublicNavigation(header.current);
  }, []);
  const sections = <>
    <a href={guide ? "#sign-in" : "#steps"}>{zh ? "开始使用" : "Get started"}</a>
    <a href="#use-cases">{zh ? "使用场景" : "Examples"}</a>
    <a href="#faq">{zh ? "常见问题" : "FAQ"}</a>
  </>;
  const more = guide ? home : publicPath(language, "guide");
  const moreLabel = guide ? (zh ? "回首页" : "Home") : (zh ? "使用指南" : "Guide");
  return <header className="koma-masthead" ref={header}>
    <div className="family-bar">
      <a className="family-brand" href={home}>
        <img src="/koma-mark.webp" width="38" height="38" alt="" />
        Koma
      </a>
      <nav aria-label={zh ? "主导航" : "Main navigation"}>{sections}</nav>
      <div className="koma-tools">
        <ThemeToggle language={language} />
        <details className="language-picker" name="public-navigation">
          <summary aria-label={zh ? "选择语言，当前为简体中文" : "Choose language, currently English"}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" /><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2.5 12h19"/>
            </svg>
            <span>{zh ? "简体中文" : "English"}</span>
            <span className="compact-locale">{zh ? "中文" : "EN"}</span>
            <svg width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true"><path d="m3 4.5 3 3 3-3" /></svg>
          </summary>
          <LocalePostcard current={language} panel="language-menu" staticAlternative={guide ? (zh ? "en" : "zh") : undefined}>
            {(["zh", "en"] as const).map(code => (
              <a key={code} lang={code === "zh" ? "zh-CN" : "en"} href={publicPath(code, guide ? "guide" : "home")}
                hrefLang={code === "zh" ? "zh-CN" : "en"} aria-current={code === language ? "page" : undefined}>
                {code === "zh" ? "简体中文" : "English"}
              </a>
            ))}
          </LocalePostcard>
        </details>
        <GithubStarLink language={language} />
        <a className="family-cta" href={more}>{moreLabel}</a>
        <details className="koma-sections" name="public-navigation">
          <summary aria-label={zh ? "页面导航" : "Page navigation"}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M3.5 5.5h17M3.5 12h17M3.5 18.5h17" />
              <path d="m5.5 5.5 13 13m0-13-13 13" />
            </svg>
          </summary>
          <nav aria-label={zh ? "主导航" : "Main navigation"}>
            {sections}
            <a className="koma-other-page" href={more}>{moreLabel}</a>
          </nav>
        </details>
      </div>
    </div>
  </header>;
}
