import { LocalePostcard } from "../../shared/LocalePostcard.js";
import { useEffect, useRef } from "react";
import { ThemeToggle } from "../../shared/ThemeToggle.js";
import { GithubStarLink } from "./GithubStarLink.js";
import { publicPath, type PublicLanguage } from "../../shared/public-site.js";

export function PublicHeader({ language, guide = false }: { language: PublicLanguage; guide?: boolean }) {
  const zh = language === "zh";
  const home = publicPath(language);
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function dismiss(event: Event) {
      const picker = menu.current;
      if (picker?.open && !picker.contains(event.target as Node)) picker.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);
  return <header className="koma-masthead">
    <div className="family-bar">
      <a className="family-brand" href={home}>
        <img src="/koma-family-logo-256.webp?v=4" width="38" height="38" alt="" />
        Koma
      </a>
      <nav aria-label={zh ? "主导航" : "Main navigation"}>
        <a href={guide ? "#sign-in" : "#steps"}>{zh ? "开始使用" : "Get started"}</a>
        <a href="#use-cases">{zh ? "使用场景" : "Examples"}</a>
        <a href="#faq">{zh ? "常见问题" : "FAQ"}</a>
      </nav>
      <div className="koma-tools">
        <ThemeToggle language={language} />
        <details ref={menu} className="language-picker" onKeyDown={event => {
          if (event.key !== "Escape") return;
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }}>
          <summary aria-label={zh ? "选择语言" : "Choose language"}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" /><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2.5 12h19"/>
            </svg>
            <span>{zh ? "简体中文" : "English"}</span>
            <svg width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true"><path d="m3 4.5 3 3 3-3" /></svg>
          </summary>
          <LocalePostcard current={language} panel="language-menu">
            {(["zh", "en"] as const).map(code => (
              <a key={code} lang={code === "zh" ? "zh-CN" : "en"} href={publicPath(code, guide ? "guide" : "home")}
                hrefLang={code === "zh" ? "zh-CN" : "en"} aria-current={code === language ? "page" : undefined}>
                {code === "zh" ? "简体中文" : "English"}
              </a>
            ))}
          </LocalePostcard>
        </details>
        <GithubStarLink language={language} />
        <a className="family-cta" href={guide ? home : publicPath(language, "guide")}>
          {guide ? (zh ? "回首页" : "Home") : (zh ? "使用指南" : "Guide")}
        </a>
      </div>
    </div>
  </header>;
}
