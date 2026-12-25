export type TabLanguage = "en" | "zh";
export type TabActivityKind = "idle" | "running" | "done" | "failed";
export type TabWorkKind = "analyze" | "generate" | "upload" | "retry" | "start" | "translate";
export type FaviconBadge = "running" | "done" | "failed";

export interface TabActivity {
  kind: TabActivityKind;
  work?: TabWorkKind;
  percent?: number | null;
  stage?: string | null;
}

export interface TabStatusSnapshot {
  language: TabLanguage;
  baseTitle: string;
  activity: TabActivity;
}

export interface TabPresentation {
  title: string;
  badge: FaviconBadge | null;
  attention: boolean;
}

const copy = {
  zh: {
    analyze: "分析中",
    generate: "生成字段中",
    upload: "上传中",
    retry: "重试中",
    start: "准备中",
    translate: "翻译字幕中",
    analyzeDone: "分析完成",
    analyzeFailed: "分析失败",
    generateDone: "字段已生成",
    generateFailed: "生成失败",
    translateDone: "字幕已翻译",
    translateFailed: "字幕翻译失败",
    notifyDone: "视频分析已完成，回到 Koma 查看结果。",
    notifyFailed: "视频分析未完成，回到 Koma 查看原因。",
    notifyGenerateDone: "输出字段已经生成，回到 Koma 继续确认。",
    notifyGenerateFailed: "输出字段生成失败，回到 Koma 重试。",
    notifyTranslateDone: "翻译字幕已经生成，回到 Koma 查看。",
    notifyTranslateFailed: "字幕翻译失败，回到 Koma 重试。",
    stage: {
      queued: "排队中",
      resolving: "检查链接",
      downloading: "获取视频",
      inspecting: "读取视频",
      extracting_frames: "提取画面",
      extracting_audio: "准备音频",
      transcribing: "听写",
      interpreting: "生成总结",
      storing_video: "保存视频",
      storing_results: "保存结果"
    } as Record<string, string>
  },
  en: {
    analyze: "Analyzing",
    generate: "Generating fields",
    upload: "Uploading",
    retry: "Retrying",
    start: "Starting",
    translate: "Translating subtitles",
    analyzeDone: "Analysis complete",
    analyzeFailed: "Analysis failed",
    generateDone: "Fields ready",
    generateFailed: "Field generation failed",
    translateDone: "Subtitles translated",
    translateFailed: "Subtitle translation failed",
    notifyDone: "Video analysis is complete. Return to Koma to review the result.",
    notifyFailed: "Video analysis did not finish. Return to Koma to see why.",
    notifyGenerateDone: "Output fields are ready. Return to Koma to review them.",
    notifyGenerateFailed: "Output field generation failed. Return to Koma to try again.",
    notifyTranslateDone: "Translated subtitles are ready. Return to Koma to review them.",
    notifyTranslateFailed: "Subtitle translation failed. Return to Koma to try again.",
    stage: {
      queued: "Queued",
      resolving: "Checking URL",
      downloading: "Fetching video",
      inspecting: "Reading video",
      extracting_frames: "Extracting frames",
      extracting_audio: "Preparing audio",
      transcribing: "Transcribing",
      interpreting: "Summarizing",
      storing_video: "Saving video",
      storing_results: "Saving results"
    } as Record<string, string>
  }
} as const;

const RUNNING_MARKS = ["⏳", "⌛"] as const;
const FAVICON_LINK_ID = "koma-tab-status-icon";
const ORIGINAL_FAVICON = "/favicon-48.png?v=family-4";

export function clampPercent(value: number | null | undefined): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function stageLabel(stage: string | null | undefined, language: TabLanguage): string {
  if (!stage) return "";
  return copy[language].stage[stage] || "";
}

export function runningLabel(activity: TabActivity, language: TabLanguage): string {
  const words = copy[language];
  if (activity.work === "analyze") {
    const stage = stageLabel(activity.stage, language);
    if (stage) return stage;
  }
  if (activity.work === "generate") return words.generate;
  if (activity.work === "upload") return words.upload;
  if (activity.work === "retry") return words.retry;
  if (activity.work === "start") return words.start;
  if (activity.work === "translate") return words.translate;
  return words.analyze;
}

export function completionLabel(activity: TabActivity, language: TabLanguage): string {
  const words = copy[language];
  if (activity.work === "generate") return activity.kind === "failed" ? words.generateFailed : words.generateDone;
  if (activity.work === "translate") return activity.kind === "failed" ? words.translateFailed : words.translateDone;
  return activity.kind === "failed" ? words.analyzeFailed : words.analyzeDone;
}

export function formatRunningTitle(activity: TabActivity, language: TabLanguage, frame = 0): string {
  const percent = clampPercent(activity.percent);
  const mark = percent === null ? RUNNING_MARKS[Math.abs(frame) % RUNNING_MARKS.length] : "⏳";
  const progress = percent === null ? "" : ` (${percent}%)`;
  return `${mark} ${runningLabel(activity, language)}${progress} · Koma`;
}

export function formatCompletionTitle(activity: TabActivity, language: TabLanguage): string {
  const mark = activity.kind === "failed" ? "✕" : "✓";
  return `${mark} ${completionLabel(activity, language)} · Koma`;
}

export function notificationCopy(activity: TabActivity, language: TabLanguage): { title: string; body: string } {
  const words = copy[language];
  const title = formatCompletionTitle(activity, language);
  if (activity.work === "generate") {
    return { title, body: activity.kind === "failed" ? words.notifyGenerateFailed : words.notifyGenerateDone };
  }
  if (activity.work === "translate") {
    return { title, body: activity.kind === "failed" ? words.notifyTranslateFailed : words.notifyTranslateDone };
  }
  return { title, body: activity.kind === "failed" ? words.notifyFailed : words.notifyDone };
}

export function deriveTabActivity(input: {
  jobStatus?: "queued" | "processing" | "done" | "failed" | null;
  jobPercent?: number | null;
  jobStage?: string | null;
  generatingSchema?: boolean;
  schemaOutcome?: "idle" | "done" | "failed";
  busy?: boolean;
  uploadPercent?: number | null;
  translatingSubtitles?: boolean;
  subtitleOutcome?: "idle" | "done" | "failed";
}): TabActivity {
  if (input.generatingSchema) return { kind: "running", work: "generate" };
  if (input.translatingSubtitles) return { kind: "running", work: "translate" };
  if (input.uploadPercent !== null && input.uploadPercent !== undefined) {
    return { kind: "running", work: "upload", percent: clampPercent(input.uploadPercent) };
  }
  if (input.busy && input.jobStatus === "failed") return { kind: "running", work: "retry" };
  if (input.jobStatus === "queued" || input.jobStatus === "processing") {
    return { kind: "running", work: "analyze", percent: clampPercent(input.jobPercent), stage: input.jobStage ?? null };
  }
  if (input.busy && !input.jobStatus) return { kind: "running", work: "start" };
  if (input.jobStatus === "done") {
    if (input.subtitleOutcome === "failed") return { kind: "failed", work: "translate" };
    if (input.subtitleOutcome === "done") return { kind: "done", work: "translate" };
    return { kind: "done", work: "analyze" };
  }
  if (input.jobStatus === "failed") return { kind: "failed", work: "analyze" };
  if (input.schemaOutcome === "done") return { kind: "done", work: "generate" };
  if (input.schemaOutcome === "failed") return { kind: "failed", work: "generate" };
  return { kind: "idle" };
}

export function resolveTabPresentation(snapshot: TabStatusSnapshot, options: { hidden: boolean; frame?: number; holdAttention?: boolean }): TabPresentation {
  const { activity, language, baseTitle } = snapshot;
  if (activity.kind === "running") {
    return { title: formatRunningTitle(activity, language, options.frame ?? 0), badge: "running", attention: false };
  }
  if ((activity.kind === "done" || activity.kind === "failed") && (options.hidden || options.holdAttention)) {
    return {
      title: formatCompletionTitle(activity, language),
      badge: activity.kind === "failed" ? "failed" : "done",
      attention: true
    };
  }
  return { title: baseTitle, badge: null, attention: false };
}

export function buildStatusFaviconSvg(options: { imageHref: string; badge: FaviconBadge; pulse?: number }): string {
  const pulse = Math.min(1, Math.max(0, options.pulse ?? 0));
  const radius = options.badge === "running" ? 6.6 + pulse * 0.8 : 7.4;
  const fill = options.badge === "done" ? "#15803d" : options.badge === "failed" ? "#b91c1c" : pulse > 0.5 ? "#1d4ed8" : "#d97706";
  const mark = options.badge === "done"
    ? `<path d="M18.2 22.1 20.6 24.5 25.4 18.8" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`
    : options.badge === "failed"
      ? `<path d="M19.1 19.1 24.9 24.9M24.9 19.1 19.1 24.9" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/>`
      : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32"><image href="${options.imageHref}" width="32" height="32"/><circle cx="22" cy="22" r="${(radius + 1.7).toFixed(2)}" fill="#fff"/><circle cx="22" cy="22" r="${radius.toFixed(2)}" fill="${fill}"/>${mark}</svg>`;
}

export function faviconDataUrl(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

type TimerHandle = number;

export interface TabStatusEnvironment {
  document: Document;
  window: Window;
  now?: () => number;
  loadFavicon?: () => Promise<string>;
  notify?: (title: string, body: string) => void;
}

export interface TabStatusController {
  update(snapshot: TabStatusSnapshot): void;
  stop(): void;
}

function defaultLoadFavicon(): Promise<string> {
  return fetch(ORIGINAL_FAVICON, { cache: "force-cache" })
    .then((response) => response.ok ? response.blob() : Promise.reject(new Error("favicon")))
    .then((blob) => new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error ?? new Error("favicon"));
      reader.readAsDataURL(blob);
    }))
    .catch(() => ORIGINAL_FAVICON);
}

function canNotify(environment: TabStatusEnvironment): boolean {
  return typeof Notification === "function" && Notification.permission === "granted" && environment.document.hidden;
}

function defaultNotify(environment: TabStatusEnvironment, title: string, body: string): void {
  if (!canNotify(environment)) return;
  try {
    new Notification(title, { body, icon: "/favicon-48.png", tag: "koma-tab-status" });
  } catch {
    // Browsers can still reject Notification construction after permission was granted.
  }
}

export function createTabStatusController(environment: TabStatusEnvironment): TabStatusController {
  const { document: doc, window: win } = environment;
  const loadFavicon = environment.loadFavicon ?? defaultLoadFavicon;
  const notify = environment.notify ?? ((title, body) => defaultNotify(environment, title, body));
  let snapshot: TabStatusSnapshot = { language: "en", baseTitle: doc.title || "Koma", activity: { kind: "idle" } };
  let holdAttention = false;
  let frame = 0;
  let pulse = 0;
  let animationTimer: TimerHandle | undefined;
  let faviconHref = ORIGINAL_FAVICON;
  let faviconReady = false;
  let stopped = false;
  let lastNotified = "";
  const reduceMotion = typeof win.matchMedia === "function" && win.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const iconLinks = (): HTMLLinkElement[] => [...doc.querySelectorAll('link[rel~="icon"]')] as HTMLLinkElement[];
  const originalIcons = iconLinks().map((link) => ({ link, href: link.getAttribute("href") || link.href, type: link.getAttribute("type") }));

  const restoreFavicon = () => {
    for (const icon of originalIcons) {
      if (icon.href) icon.link.setAttribute("href", icon.href);
      if (icon.type) icon.link.setAttribute("type", icon.type);
      else icon.link.removeAttribute("type");
    }
    doc.getElementById(FAVICON_LINK_ID)?.remove();
  };

  const applyFavicon = (badge: FaviconBadge | null) => {
    if (!badge) {
      restoreFavicon();
      return;
    }
    const href = faviconReady ? faviconHref : ORIGINAL_FAVICON;
    const dataUrl = faviconDataUrl(buildStatusFaviconSvg({ imageHref: href, badge, pulse: badge === "running" ? pulse : 0 }));
    const links = iconLinks().filter((link) => link.id !== FAVICON_LINK_ID);
    if (!links.length) {
      const link = doc.createElement("link");
      link.id = FAVICON_LINK_ID;
      link.rel = "icon";
      doc.head.appendChild(link);
      links.push(link);
    }
    for (const link of links) {
      link.setAttribute("type", "image/svg+xml");
      link.setAttribute("href", dataUrl);
    }
  };

  const stopAnimation = () => {
    if (animationTimer !== undefined) {
      win.clearInterval(animationTimer);
      animationTimer = undefined;
    }
  };

  const apply = () => {
    if (stopped) return;
    const hidden = Boolean(doc.hidden);
    if (!hidden) holdAttention = false;
    const presentation = resolveTabPresentation(snapshot, { hidden, frame, holdAttention });
    if (presentation.attention) holdAttention = true;
    doc.title = presentation.title;
    applyFavicon(presentation.badge);
    const shouldAnimate = presentation.badge === "running" && !reduceMotion;
    if (shouldAnimate && animationTimer === undefined) {
      animationTimer = win.setInterval(() => {
        frame += 1;
        pulse = pulse > 0.5 ? 0 : 1;
        apply();
      }, 800);
    }
    if (!shouldAnimate) stopAnimation();
  };

  const onForeground = () => {
    if (doc.hidden) return;
    holdAttention = false;
    apply();
  };

  const maybeNotifyCompletion = (previous: TabActivity, next: TabActivity) => {
    if (previous.kind !== "running") return;
    if (next.kind !== "done" && next.kind !== "failed") return;
    if (!doc.hidden) return;
    const key = `${next.work ?? "analyze"}:${next.kind}`;
    if (lastNotified === key) return;
    lastNotified = key;
    const message = notificationCopy(next, snapshot.language);
    notify(message.title, message.body);
  };

  doc.addEventListener("visibilitychange", onForeground);
  win.addEventListener("focus", onForeground);

  void loadFavicon().then((href) => {
    if (stopped || !href) return;
    faviconHref = href;
    faviconReady = true;
    apply();
  });

  return {
    update(next) {
      const previous = snapshot.activity;
      snapshot = next;
      if (next.activity.kind === "running") lastNotified = "";
      maybeNotifyCompletion(previous, next.activity);
      if (next.activity.kind === "idle") holdAttention = false;
      apply();
    },
    stop() {
      stopped = true;
      stopAnimation();
      doc.removeEventListener("visibilitychange", onForeground);
      win.removeEventListener("focus", onForeground);
      restoreFavicon();
      if (snapshot.baseTitle) doc.title = snapshot.baseTitle;
    }
  };
}

export function startForegroundPolling(options: {
  poll: () => void;
  intervalMs: number | (() => number);
  window: Window;
  document: Document;
  immediate?: boolean;
}): () => void {
  const { poll, intervalMs, window: win, document: doc } = options;
  let timer: TimerHandle | undefined;
  const schedule = () => {
    timer = win.setTimeout(() => {
      poll();
      schedule();
    }, typeof intervalMs === "function" ? intervalMs() : intervalMs);
  };
  if (options.immediate !== false) poll();
  schedule();
  const sync = () => {
    if (doc.visibilityState !== "visible") return;
    if (timer !== undefined) win.clearTimeout(timer);
    poll();
    schedule();
  };
  doc.addEventListener("visibilitychange", sync);
  win.addEventListener("focus", sync);
  return () => {
    if (timer !== undefined) win.clearTimeout(timer);
    doc.removeEventListener("visibilitychange", sync);
    win.removeEventListener("focus", sync);
  };
}
