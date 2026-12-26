import { PublicFooter } from "./PublicFooter.js";
import { PublicHeader } from "./PublicHeader.js";
import { Icon } from "../../shared/Icon.js";
import { copyFor } from "../../shared/public-copy.js";
import { REPOSITORY_URL, publicPath, type PublicLanguage } from "../../shared/public-site.js";

const stepIds = ["sign-in", "choose-source", "describe-result", "review-result", "find-and-export"] as const;
type GuideFigure = "upload" | "result" | "library";

const figures = {
  en: {
    upload: { width: 1120, height: 790, title: "Choose a source", caption: "Preview the video before starting." },
    result: { width: 1280, height: 830, title: "Review a moment", caption: "The train passes at 0:04." },
    library: { width: 1120, height: 790, title: "Find a moment later", caption: "My videos searches original captions and chapter summaries." }
  },
  zh: {
    upload: { width: 1120, height: 790, title: "选择视频来源", caption: "开始前可以预览视频。" },
    result: { width: 1280, height: 830, title: "核对视频片段", caption: "第 4 秒，电车驶过海边。" },
    library: { width: 1120, height: 790, title: "稍后查找片段", caption: "「我的视频」可搜索原始字幕和章节摘要。" }
  }
} as const;

function Screenshot({ language, kind }: { language: PublicLanguage; kind: GuideFigure }) {
  const figure = figures[language][kind];
  const src = "/koma-guide-" + language + "-" + kind + ".webp";
  return <figure className="guide-figure">
    <a href={src} target="_blank" rel="noreferrer" aria-label={language === "zh" ? "查看大图 · " + figure.title : "Open full-size screenshot · " + figure.title}>
      <img src={src} alt={figure.title} width={figure.width} height={figure.height} loading="lazy" decoding="async" />
    </a>
    <figcaption><span>{figure.caption}</span><a href={src} target="_blank" rel="noreferrer">{language === "zh" ? "查看大图" : "Full size"}<Icon name="arrow-up-right" size={13} /></a></figcaption>
  </figure>;
}

export default function GuidePage({ language }: { language: PublicLanguage }) {
  const copy = copyFor(language);
  const zh = language === "zh";
  const home = publicPath(language);
  return <div className="app-shell companion-ui workspace-ui">
    <PublicHeader language={language} guide />
    <main className="main-shell">
      <div className="guide-shell">
          <header className="guide-intro">
            <h1>{copy.guideTitle}</h1>
            <p className="guide-description">{copy.guideIntro}</p>
            <div className="guide-actions family-actions">
              <a className="family-primary" href={home + "#sample"}><Icon name="search" size={16} />{copy.sampleCta}</a>
              <a className="guide-workspace-link" href={home}>{zh ? "分析自己的视频" : "Analyze your own video"}<Icon name="arrow-up-right" size={16}/></a>
            </div>
            <p className="guide-fixture-note">{zh ? "本地测试截图使用无声短片和手写字幕。" : "Screenshots show local test results with a silent clip and scripted captions."}</p>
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
            <p>{copy.limitsText}</p>
            <ul>{copy.guideNotes.map(note => <li key={note}>{note}</li>)}</ul>
            <a href={REPOSITORY_URL + "/blob/main/docs/CONFIGURATION" + (zh ? ".zh-CN" : "") + ".md"}>{zh ? "自托管配置指南 · 语音与视觉服务" : "Self-hosting guide for speech and vision services"}</a>
          </section>
          <section id="faq" className="guide-step guide-faq">
            <h2>{copy.faqTitle}</h2>
            {copy.faq.map(item => <details key={item.question}><summary>{item.question}<Icon name="chevron-down" size={16}/></summary><p>{item.answer}</p></details>)}
          </section>
        </article>
      </div>
    </main>
    <PublicFooter language={language} guide />
  </div>;
}
