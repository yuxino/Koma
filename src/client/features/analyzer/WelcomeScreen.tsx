import { useEffect, useRef, useState } from "react";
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
  const example = useRef<{ trySearch: () => void }>(null);
  const signInAvailable = enabled && !unavailable;
  const split = copy.h1.indexOf(zh ? "，" : ".") + 1;
  return <section className="koma-home" aria-labelledby="welcome-title">
    <section className="family-hero">
      <div>
        <h1 id="welcome-title" aria-label={copy.h1}>{copy.h1.slice(0, split)}<br /><em>{copy.h1.slice(split).trim()}</em></h1>
        <p className="family-lead">{copy.description}</p>
        <div className="family-actions">
          {signInAvailable && <a className="family-primary" href={loginUrl}><GithubMark />{copy.login}</a>}
          <a href="#sample" className={signInAvailable ? "koma-try" : "family-primary"}
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !example.current) return;
              event.preventDefault();
              example.current.trySearch();
            }}>
            <Icon name="search" size={18} />{copy.sampleCta}
          </a>
        </div>
        <p className="family-meta">{signInAvailable ? copy.loginNote : <>{copy.loginUnavailable} <button type="button" onClick={onRefresh}>{copy.checkAgain}<Icon name="refresh" size={14} /></button></>}</p>
        {(expired || callbackError || error) && <div className="welcome-error" role="alert">{(expired || authError === "expired") ? copy.sessionExpired : authError === "unavailable" ? copy.authUnavailable : callbackError ? copy.authIncomplete : error}</div>}
      </div>
      <PublicSample language={language} ref={example} />
    </section>

    <section className="koma-section" id="steps">
      <div className="koma-section-head">
        <h2>{copy.stepsTitle}</h2>
        <a href={publicPath(language, "guide")}>{copy.guideCta} <Icon name="arrow-right" size={17}/></a>
      </div>
      <ol className="koma-steps">{copy.steps.map(step => <li key={step.title}><h3>{step.title}</h3><p>{step.text}</p></li>)}</ol>
    </section>

    <section className="koma-section koma-examples" id="use-cases">
      <h2>{copy.useCasesTitle}</h2>
      <div>{copy.useCases.map(item => <article key={item.title}><h3>{item.title}</h3><p>{item.text}</p></article>)}</div>
    </section>

    <section className="koma-section koma-questions" id="faq">
      <div><h2>{copy.faqTitle}</h2><a href={REPOSITORY_URL + "/issues"} target="_blank" rel="noreferrer">{copy.issues} <Icon name="arrow-up-right" size={16} /></a></div>
      <div>
        {copy.faq.map(item => <details name="questions" key={item.question}>
          <summary>{item.question}<Icon name="chevron-down" size={18} /></summary><p>{item.answer}</p>
        </details>)}
      </div>
    </section>
    <footer className="koma-footer">
      <a className="family-brand" href={publicPath(language)}><img src="/koma-family-logo-256.webp?v=4" width="34" height="34" alt="" />Koma</a>
      <a href={publicPath(language, "guide")}>{copy.guideCta}</a>
      <a href={`${REPOSITORY_URL}/blob/main/${zh ? "README.md" : "README.en.md"}#${zh ? "数据与隐私" : "data-and-privacy"}`} target="_blank" rel="noreferrer">{copy.privacyLink}</a>
      <a href={REPOSITORY_URL} target="_blank" rel="noreferrer">GitHub</a>
      <a href={`${REPOSITORY_URL}/blob/main/${zh ? "README.md" : "README.en.md"}`} target="_blank" rel="noreferrer">{copy.sourceLink}</a>
    </footer>
  </section>;
}
