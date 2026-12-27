import { markLocaleChoice } from "../../shared/localeArrival.js";
import "../../shared/locale-arrival.css";
import { confirmPublicLanguage } from "./public-locale.js";
import { LocalePostcard } from "../../shared/LocalePostcard.js";
import { flushSync } from "react-dom";
import { useEffect, useRef, type MouseEvent } from "react";
import { ThemeToggle } from "../../shared/ThemeToggle.js";
import { bindPublicNavigation } from "./public-navigation.js";
import { GithubStarLink } from "./GithubStarLink.js";
import { publicPath, type PublicLanguage } from "../../shared/public-site.js";

// Only locale switches opt into this. A direct #sample visit and ordinary
// fragment links still use the browser's own scroll restoration.
function rememberSamplePosition() {
  const { history, scrollY } = window;
  history.replaceState({ ...history.state, komaSampleY: scrollY }, "");
}

export function PublicHeader({ language, guide = false, onSampleLanguage }: { language: PublicLanguage; guide?: boolean; onSampleLanguage?: (next: PublicLanguage) => void }) {
  const zh = language === "zh";
  const home = publicPath(language);
  const sampleNavigation = Boolean(onSampleLanguage);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    if (header.current) return bindPublicNavigation(header.current);
  }, []);
  useEffect(() => {
    if (!sampleNavigation) return;
    let frame = 0;
    function restore(event: PopStateEvent) {
      cancelAnimationFrame(frame);
      frame = 0;
      const y = event.state?.komaSampleY;
      if (!Number.isFinite(y)) return;
      // The browser may align #sample after popstate. Correct that alignment
      // after the translated hero reflows, before the next paint.
      frame = requestAnimationFrame(() => {
        frame = 0;
        window.scrollTo({ top: y, behavior: "instant" });
      });
    }
    function save() {
      if (!frame && Number.isFinite(history.state?.komaSampleY) && history.state.komaSampleY !== scrollY) {
        rememberSamplePosition();
      }
    }
    window.addEventListener("popstate", restore);
    document.addEventListener("scrollend", save);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("popstate", restore);
      document.removeEventListener("scrollend", save);
    };
  }, [sampleNavigation]);
  function switchSample(event: MouseEvent<HTMLAnchorElement>, next: PublicLanguage) {
    if (!onSampleLanguage || next === language || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const sample = document.getElementById("sample");
    if (!sample || sample.dataset.sampleReady !== "true") return;
    const { top, bottom } = sample.getBoundingClientRect();
    if (top >= window.innerHeight || bottom <= (header.current?.getBoundingClientRect().bottom ?? 0)) return;

    // Keep the same media element and reading position while the translated hero reflows.
    markLocaleChoice(event.nativeEvent, { current: language, locale: event.currentTarget.lang });
    event.preventDefault();
    const video = sample.querySelector("video");
    const keepPosition = window.scrollY > 0 || window.location.hash === "#sample" || Boolean(video?.currentTime);
    const anchor = video ?? sample;
    const before = anchor.getBoundingClientRect().top;
    header.current?.querySelector<HTMLElement>(".language-picker summary")?.focus({ preventScroll: true });
    rememberSamplePosition();
    window.history.pushState(null, "", publicPath(next) + (window.location.hash === "#sample" ? "#sample" : ""));
    flushSync(() => onSampleLanguage(next));
    if (header.current) confirmPublicLanguage(header.current);
    // The summary can wrap to a different number of lines. Anchor the picture
    // after layout, before paint, without forcing layout in the click handler.
    const align = () => {
      if (!anchor.isConnected) return;
      const shift = keepPosition ? anchor.getBoundingClientRect().top - before : 0;
      // A reader can also scroll the caption into the bottom edge by hand.
      // Move only the confirmation in that case, leaving the video in place.
      const notice = document.querySelector<HTMLElement>(".locale-arrival");
      const line = sample.querySelector(".sample-lines")?.getBoundingClientRect();
      if (notice && line && line.top - shift < window.innerHeight &&
          line.bottom - shift > notice.getBoundingClientRect().top - 6) {
        notice.style.top = (header.current?.getBoundingClientRect().bottom ?? 0) + 8 + "px";
        notice.style.bottom = "auto";
      }
      if (shift) window.scrollBy({ top: shift, behavior: "instant" });
      rememberSamplePosition();
    };
    if (typeof ResizeObserver === "undefined") return align();
    const observer = new ResizeObserver(() => {
      observer.disconnect();
      align();
    });
    observer.observe(anchor);
  }
  const sections = <>
    <a href={guide ? "#sign-in" : "#steps"}>{zh ? "开始使用" : "Get started"}</a>
    <a href="#use-cases">{zh ? "使用场景" : "Examples"}</a>
    <a href="#faq">{zh ? "常见问题" : "FAQ"}</a>
  </>;
  const more = guide ? home : publicPath(language, "guide");
  const moreLabel = guide ? (zh ? "回首页" : "Home") : (zh ? "使用指南" : "Guide");
  return <header className="koma-masthead" ref={header}>
    <div className="family-bar">
      <a className="family-brand" href={home} aria-label="Koma">
        <img src="/koma-mark.webp" width="38" height="38" alt="" />
        <span>Koma</span>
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
              <a key={code} onClick={event => switchSample(event, code)} lang={code === "zh" ? "zh-CN" : "en"} href={publicPath(code, guide ? "guide" : "home")}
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
