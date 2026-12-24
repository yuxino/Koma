import { useEffect, useState } from "react";
import { PublicSample } from "./PublicSample.js";
import { Icon } from "../../shared/Icon.js";
import { copyFor } from "../../shared/public-copy.js";
import { publicPath, REPOSITORY_URL } from "../../shared/public-site.js";

export function GithubMark() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .9a11.1 11.1 0 0 0-3.5 21.6c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.7-1.3-1.7-1.1-.8.1-.8.1-.8 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.4-1.3-5.4-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11.1 11.1 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.4 5.9.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.1 11.1 0 0 0 12 .9Z" /></svg>;
}

export function WelcomeScreen({ language, enabled, unavailable, expired, error, onRefresh }: {
  language: "en" | "zh";
  enabled: boolean;
  unavailable: boolean;
  expired: boolean;
  error: string;
  onRefresh: () => void;
}) {
  const copy = copyFor(language);
  const zh = language === "zh";
  const [authError, setAuthError] = useState<string | null>(null);
  useEffect(() => { setAuthError(new URLSearchParams(window.location.search).get("auth")); }, []);
  const callbackError = ["cancelled", "expired", "unavailable"].includes(authError || "");
  const target = typeof window !== "undefined" && window.location.pathname.startsWith("/jobs/") ? window.location.pathname : publicPath(language);
  const loginUrl = `/api/auth/github?returnTo=${encodeURIComponent(target)}`;
  return <section className="welcome-layout" aria-labelledby="welcome-title">
    <div className="welcome-main"><div className="welcome-hero-copy"><h1 id="welcome-title">{copy.h1}</h1><p className="welcome-description">{copy.description}</p></div>
      <div className="welcome-conversion"><div className="welcome-login">{enabled && !unavailable ? <a className="primary-button github-login" href={loginUrl}><GithubMark />{copy.login}</a> : <div className="login-unavailable"><strong>{copy.loginUnavailable}</strong><button className="text-button" type="button" onClick={onRefresh}>{copy.checkAgain}<Icon name="refresh" size={15} /></button></div>}<small>{copy.loginNote}</small></div>
      {(expired || callbackError || error) && <div className="welcome-error" role="alert">{(expired || authError === "expired") ? copy.sessionExpired : authError === "unavailable" ? copy.authUnavailable : callbackError ? copy.authIncomplete : error}</div>}
      <p className="welcome-guide-link"><a href="#sample">{zh ? "先试用示例" : "Try the sample"}</a><span aria-hidden="true">·</span><a href={publicPath(language, "guide")}>{copy.guideCta}</a></p></div>
    </div>
    <PublicSample language={language} />
    <p className="welcome-session-note">{copy.accountNote}</p>
    <section className="welcome-guide" aria-labelledby="welcome-steps-title">
      <h2 id="welcome-steps-title">{copy.stepsTitle}</h2>
      <ol>{copy.steps.map(step => <li key={step.title}><h3>{step.title}</h3><p>{step.text}</p></li>)}</ol>
    </section>
    <section className="welcome-guide" aria-labelledby="welcome-uses-title">
      <h2 id="welcome-uses-title">{copy.useCasesTitle}</h2>
      <div className="welcome-uses">{copy.useCases.map(item => <article key={item.title}><h3>{item.title}</h3><p>{item.text}</p></article>)}</div>
    </section>
    <section className="welcome-faq" aria-labelledby="welcome-faq-title">
      <h2 id="welcome-faq-title">{copy.faqTitle}</h2>
      {copy.faq.map(item => <article key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></article>)}
    </section>
    <details className="welcome-details"><summary>{copy.privacySummary}<Icon name="chevron-down" size={17} /></summary>
      <section><h2>{copy.privacyTitle}</h2><p>{copy.privacyText}</p><a href={`${REPOSITORY_URL}/blob/main/${zh ? "README.md" : "README.en.md"}#${zh ? "数据与隐私" : "data-and-privacy"}`} target="_blank" rel="noreferrer">{copy.privacyLink}</a></section>
      <section><h2>{copy.limitsTitle}</h2><p>{copy.limitsText}</p><a href={`${REPOSITORY_URL}/blob/main/${zh ? "README.md" : "README.en.md"}`} target="_blank" rel="noreferrer">{copy.sourceLink}</a></section>
    </details>
    <footer className="welcome-footer"><a href={publicPath(language, "guide")}>{copy.guideCta}</a><a href={REPOSITORY_URL} target="_blank" rel="noreferrer">GitHub</a><a href={`${REPOSITORY_URL}/issues`} target="_blank" rel="noreferrer">{copy.issues}</a></footer>
  </section>;
}
