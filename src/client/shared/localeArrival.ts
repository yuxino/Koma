/** Optional feedback for a site's existing language control. No routing or preference writes. */
export interface LocaleSelection {
  /** Stable product language code, e.g. "zh-TW". */
  locale: string;
  /** The selected language's own name. Never interpreted as markup. */
  label: string;
  lang?: string;
  /** Only pass the site's existing LocalePostcard .railway-window. */
  scene?: Element | null;
}

export interface LocaleChoice {
  current: string;
  locale: string;
  /** For a full document navigation only. Omit for an in-page change. */
  href?: string | URL;
}

const key = "yuxino:locale-arrival:v1";
const lifetime = 60_000;
type Choice = { locale: string; at: number };
let pending: Choice | undefined;
let dismiss: (() => void) | undefined;

function code(value: string) {
  return typeof value === "string" && /^[a-z]{2,8}([_-][a-z0-9]{1,8})*$/i.test(value)
    ? value.toLowerCase().replace(/_/g, "-") : "";
}

/** Call only from a manual click or change accepted by the product. Never cancels the event. */
export function markLocaleChoice(event: Event, { current, locale, href }: LocaleChoice): void {
  if (typeof window === "undefined" || (event.type !== "click" && event.type !== "change")) return;
  const click = event as MouseEvent;
  const target = code(locale);
  if (!target || target === code(current) || event.defaultPrevented ||
      (event.type === "click" && click.button !== 0) || click.metaKey || click.ctrlKey || click.altKey || click.shiftKey) return;
  const link = (event.target as Element | null)?.closest?.("a");
  if (link && (link.hasAttribute("download") || (link.target && link.target !== "_self"))) return;

  const choice = { locale: target, at: Date.now() };
  if (href === undefined) {
    dismiss?.();
    pending = choice;
    const cancel = () => {
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", cancel);
      window.removeEventListener("popstate", cancel);
      pending = undefined;
      dismiss = undefined;
    };
    const timer = window.setTimeout(cancel, lifetime);
    dismiss = cancel;
    window.addEventListener("pagehide", cancel);
    window.addEventListener("popstate", cancel);
    return;
  }

  try {
    const next = new URL(href, window.location.href);
    if (next.origin !== window.location.origin || !/^https?:$/.test(next.protocol)) return;
    dismiss?.();
    // Only public locale paths belong here. Do not carry query strings, fragments or document text.
    window.sessionStorage.setItem(key, JSON.stringify({ ...choice, path: next.pathname }));
  } catch { /* A blocked store or invalid URL must never block the link. */ }
}

function takeNavigation(): Choice | undefined {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return;
    window.sessionStorage.removeItem(key);
    const next = JSON.parse(raw);
    const navigation = window.performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type === "navigate" && next?.path === window.location.pathname && code(next.locale)) return next;
  } catch { /* A storage restriction or malformed marker means no cross-document animation. */ }
}

function fresh(choice: Choice) {
  const age = Date.now() - choice.at;
  return Number.isFinite(choice.at) && age >= 0 && age <= lifetime;
}

/** Read the rendered selection after committing content. Also works in an early static script. */
export function confirmLocaleArrival(read: () => LocaleSelection | null | undefined): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const choice = pending ?? takeNavigation();
  if (!choice || !fresh(choice)) return;
  const local = pending === choice;
  const ready = () => {
    if ((local && pending !== choice) || !fresh(choice)) return;
    const active = read();
    if (!active || code(active.locale) !== choice.locale || !active.label?.trim() || !document.body) return;
    dismiss?.();
    present(active, choice);
  };
  if (document.readyState === "loading") document.addEventListener("readystatechange", ready, { once: true });
  else ready();
}

function present(active: LocaleSelection, choice: Choice) {
  if (typeof AbortController === "undefined" || typeof window.requestAnimationFrame !== "function") return;
  const events = new AbortController();
  const options = { signal: events.signal };
  const status = document.createElement("div");
  status.className = "locale-arrival";
  status.setAttribute("role", "status");
  status.setAttribute("aria-atomic", "true");
  status.dir = "auto";
  const name = document.createElement("bdi");
  name.lang = code(active.lang ?? "") || choice.locale;
  const station = /^zh-(hant|tw|mo|hk)(-|$)/.test(choice.locale) ? "tw" : choice.locale.split("-")[0];
  const scene = active.scene;
  // A hover preview can still belong to a different choice. Prefer text to a wrong landmark.
  if (scene?.classList.contains("railway-window") && scene.getAttribute("data-scene") === station) {
    const clone = scene.cloneNode(true) as Element;
    clone.setAttribute("aria-hidden", "true");
    status.append(clone);
  }
  status.append(name);
  let frame = 0;
  let timer = 0;
  let visible = false;
  const close = () => {
    events.abort();
    if (frame) window.cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    status.remove();
    if (dismiss === close) dismiss = undefined;
  };
  dismiss = close;
  const show = () => {
    if (document.hidden || visible) return;
    if (!fresh(choice)) return close();
    visible = true;
    document.body.append(status);
    // Mount the empty live region first. Count readable time from a visible frame, not from the tap.
    frame = window.requestAnimationFrame(() => {
      name.textContent = active.label.trim();
      status.setAttribute("data-visible", "");
      timer = window.setTimeout(close, 2800);
      for (const event of ["pointerdown", "keydown", "wheel"]) window.addEventListener(event, close, options);
    });
  };
  window.addEventListener("pagehide", close, options);
  window.addEventListener("popstate", close, options);
  document.addEventListener("visibilitychange", () => {
    if (visible && document.hidden) close();
    else show();
  }, options);
  show();
}
