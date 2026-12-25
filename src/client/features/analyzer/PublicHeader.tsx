import { GithubStarLink } from "./GithubStarLink.js";
import { publicPath, type PublicLanguage } from "../../shared/public-site.js";

export function PublicHeader({ language, guide = false }: { language: PublicLanguage; guide?: boolean }) {
  const zh = language === "zh";
  const home = publicPath(language);
  const other = zh ? "en" : "zh";
  return <header className="koma-masthead">
    <div className="family-bar">
      <a className="family-brand" href={home}>
        <img src="/koma-family-logo-256.webp" width="38" height="38" alt="" />
        Koma
      </a>
      <nav aria-label={zh ? "主导航" : "Main navigation"}>
        <a href={guide ? "#sign-in" : "#steps"}>{zh ? "开始使用" : "Get started"}</a>
        <a href="#use-cases">{zh ? "使用场景" : "Examples"}</a>
        <a href="#faq">{zh ? "常见问题" : "FAQ"}</a>
      </nav>
      <div className="koma-tools">
        <a href={publicPath(other, guide ? "guide" : "home")} hrefLang={zh ? "en" : "zh-CN"}>{zh ? "English" : "中文"}</a>
        <GithubStarLink language={language} />
        <a className="family-cta" href={guide ? home : publicPath(language, "guide")}>
          {guide ? (zh ? "回首页" : "Home") : (zh ? "使用指南" : "Guide")}
        </a>
      </div>
    </div>
  </header>;
}
