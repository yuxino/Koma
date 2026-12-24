import { CompanionPortrait } from "./CompanionPortrait.js";
import { Icon } from "../../shared/Icon.js";
import { copyFor } from "../../shared/public-copy.js";
import { publicPath, REPOSITORY_URL, type PublicLanguage } from "../../shared/public-site.js";

const stepIds = ["sign-in", "choose-source", "describe-result", "review-result", "find-and-export"] as const;
type GuideFigure = "upload" | "result" | "library";

const figures = {
  en: {
    upload: { width: 1120, height: 795, title: "Choose a source", caption: "Choose a file or MP4 URL, preview the source, and describe what you want to extract." },
    result: { width: 1280, height: 1178, title: "Review a moment", caption: "A transcript search locates the matching caption and returns to the corresponding frame at 0:04." },
    library: { width: 1120, height: 797, title: "Find a moment later", caption: "My videos searches saved original captions and chapter summaries. Select the timestamp to return to the source." }
  },
  zh: {
    upload: { width: 1120, height: 799, title: "选择视频来源", caption: "选择本地文件或 MP4 直链，预览视频，再说明希望整理的内容。" },
    result: { width: 1280, height: 1180, title: "核对视频片段", caption: "搜索字幕后，命中的句子会定位到原片 0:04 的画面。" },
    library: { width: 1120, height: 778, title: "稍后查找片段", caption: "在「我的视频」中搜索已保存的原始字幕和章节摘要，点击时间点回到原片。" }
  }
} as const;

function Screenshot({ language, kind }: { language: PublicLanguage; kind: GuideFigure }) {
  const figure = figures[language][kind];
  const src = "/koma-guide-" + language + "-" + kind + ".webp";
  return <figure className="guide-figure">
    <a href={src} target="_blank" rel="noreferrer" aria-label={language === "zh" ? "查看大图：" + figure.title : "Open full-size screenshot: " + figure.title}>
      <img src={src} alt={figure.title} width={figure.width} height={figure.height} loading="lazy" decoding="async" />
    </a>
    <figcaption><span>{figure.caption}</span><a href={src} target="_blank" rel="noreferrer">{language === "zh" ? "查看大图" : "Full size"}<Icon name="arrow-up-right" size={13} /></a></figcaption>
  </figure>;
}

export default function GuidePage({ language }: { language: PublicLanguage }) {
  const copy = copyFor(language);
  const zh = language === "zh";
  const home = publicPath(language);
  const other = zh ? "en" : "zh";
  return <div className="app-shell companion-ui workspace-ui">
    <header className="site-header"><div className="header-inner">
      <a className="brand-lockup" href={home}><CompanionPortrait className="brand-icon" /><span className="brand-text"><strong>Koma</strong></span></a>
      <div className="header-actions">
        <a className="header-button language-button" href={publicPath(other, "guide")} hrefLang={other === "zh" ? "zh-CN" : "en"}>{zh ? "EN" : "中文"}</a>
        <a className="account-login" href={home}>{zh ? "首页" : "Home"}</a>
      </div>
    </div></header>
    <main className="main-shell">
      <div className="guide-shell">
          <header className="guide-intro">
            <p className="guide-kicker">{zh ? "使用指南" : "GET STARTED"} / 05</p>
            <h1>{copy.guideTitle}</h1>
            <p className="welcome-description">{copy.guideIntro}</p>
            <div className="guide-actions">
              <a className="primary-button" href={home + "#sample"}><Icon name="play" size={16} />{zh ? "试用公开示例" : "Try the public sample"}</a>
              <a className="guide-workspace-link" href={home}>{zh ? "分析自己的视频" : "Analyze your own video"}<Icon name="arrow-up-right" size={16}/></a>
            </div>
            <p className="guide-fixture-note">{zh ? "下方图片为真实界面的本地测试截图，使用原创无声视频和预设结果，并非 AI 生成内容。" : "Screenshots below show the real interface with an original silent video and authored local test results, not model-generated results."}</p>
          </header>
        <nav className="guide-toc" aria-label={zh ? "本页目录" : "On this page"}>
          <strong>{zh ? "本页目录" : "On this page"}</strong>
          <ol>{copy.guideSections.map((step, index) => <li key={stepIds[index]}><a href={"#" + stepIds[index]}>{step.title}</a></li>)}</ol>
          <div className="guide-toc-secondary">
            <a href="#use-cases">{copy.useCasesTitle}</a>
            <a href="#limits">{copy.guideNotesTitle}</a>
            <a href="#faq">{copy.faqTitle}</a>
          </div>
        </nav>
        <article className="guide-layout guide-article">

          {copy.guideSections.map((step, index) => <section className="guide-step" id={stepIds[index]} key={step.title}>
            <div className="guide-step-heading"><span className="guide-step-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><h2>{step.title.replace(/^\d+\.\s*/, "")}</h2></div>
            <p>{step.text}</p>
            {index === 1 && <Screenshot language={language} kind="upload" />}
            {index === 3 && <Screenshot language={language} kind="result" />}
            {index === 4 && <Screenshot language={language} kind="library" />}
          </section>)}
          <section id="use-cases" className="guide-step guide-usecases">
            <h2>{copy.useCasesTitle}</h2>
            {copy.useCases.map(item => <section key={item.title}><h3>{item.title}</h3><p>{item.text}</p></section>)}
          </section>
          <section id="limits" className="guide-step">
            <h2>{copy.guideNotesTitle}</h2>
            <ul>{copy.guideNotes.map(note => <li key={note}>{note}</li>)}</ul>
          </section>
          <section id="faq" className="guide-step guide-faq">
            <h2>{copy.faqTitle}</h2>
            {copy.faq.map(item => <details key={item.question}><summary>{item.question}<Icon name="chevron-down" size={16}/></summary><p>{item.answer}</p></details>)}
          </section>
          <p className="guide-source"><a href={home + "#sample"}>{zh ? "返回交互示例" : "Return to the interactive example"}</a><a href={`${REPOSITORY_URL}/blob/main/${zh ? "README.md" : "README.en.md"}`}>{copy.sourceLink}</a></p>
        </article>
      </div>
    </main>
  </div>;
}
