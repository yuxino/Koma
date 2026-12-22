import { CompanionPortrait } from "./CompanionPortrait.js";
import { copyFor } from "../../shared/public-copy.js";
import { publicPath, REPOSITORY_URL, type PublicLanguage } from "../../shared/public-site.js";

export default function GuidePage({ language }: { language: PublicLanguage }) {
  const copy = copyFor(language);
  const other = language === "zh" ? "en" : "zh";
  return <div className="app-shell companion-ui workspace-ui">
    <header className="site-header"><div className="header-inner">
      <a className="brand-lockup" href={publicPath(language)}><CompanionPortrait className="brand-icon" /><span className="brand-text"><strong>Koma</strong></span></a>
      <div className="header-actions">
        <a className="header-button language-button" href={publicPath(other, "guide")} hrefLang={other === "zh" ? "zh-CN" : "en"}>{language === "zh" ? "EN" : "中文"}</a>
        <a className="account-login" href={publicPath(language)}>{copy.guideStart}</a>
      </div>
    </div></header>
    <main className="main-shell">
      <article className="guide-layout">
        <p className="guide-kicker"><a href={publicPath(language)}>Koma</a></p>
        <h1>{copy.guideTitle}</h1>
        <p className="welcome-description">{copy.guideIntro}</p>
        <p><a className="primary-button github-login" href={publicPath(language)}>{copy.guideStart}</a></p>
        {copy.guideSections.map(step => <section key={step.title}><h2>{step.title}</h2><p>{step.text}</p></section>)}
        <section>
          <h2>{copy.useCasesTitle}</h2>
          {copy.useCases.map(item => <section key={item.title}><h3>{item.title}</h3><p>{item.text}</p></section>)}
        </section>
        <section>
          <h2>{copy.guideNotesTitle}</h2>
          <ul>{copy.guideNotes.map(note => <li key={note}>{note}</li>)}</ul>
        </section>
        <section>
          <h2>{copy.faqTitle}</h2>
          {copy.faq.map(item => <section key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></section>)}
        </section>
        <p className="guide-source"><a href={`${REPOSITORY_URL}/blob/main/${language === "zh" ? "README.md" : "README.en.md"}`}>{copy.sourceLink}</a></p>
      </article>
    </main>
  </div>;
}
