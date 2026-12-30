import { SessionShell } from "../../shared/SessionShell.js";
import { readSessionResponse } from "../../shared/session-request.js";
import { ThemeToggle } from "../../shared/ThemeToggle.js";
import { adminMutation } from "./admin-request.js";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Icon } from "../../shared/Icon.js";
import { translateServerError } from "../../shared/errors.js";
import { AdminAvatar } from "./AdminAvatar.js";
import { AdminVideoPlayer } from "./AdminVideoPlayer.js";
import { useAdminNavigation } from "./useAdminNavigation.js";
import { adminPage, sameDeleteTarget, diagnosticText, jobOwners, jobProgress, groupAdminJobs, filterAdminUsers, ownerLabel, type AdminOwner, type AdminUser, type JobStatusFilter } from "./admin-dashboard.js";
import "../../styles/atelier-admin.css";

type Language = "en" | "zh";
type StageName = "asr" | "vision";

interface AdminSession {
  enabled: boolean;
  authenticated: boolean;
}

interface SafeProvider {
  provider: string;
  baseUrl: string;
  model: string;
  keyConfigured: boolean;
  keyHint: string | null;
}

interface ProviderSettings {
  source: "environment" | "admin";
  updatedAt: number | null;
  providers: Record<StageName, SafeProvider>;
  options: Record<StageName, readonly string[]>;
  presets: Record<StageName, Record<string, { baseUrl: string; model: string }>>;
}

interface ProviderForm extends SafeProvider {
  apiKey: string;
}

interface AdminJob {
  id: string;
  source: "upload" | "url";
  title: string;
  status: string;
  stage: string;
  percent: number;
  detail: string;
  asrProvider: string;
  asrModel: string;
  visionProvider: string;
  visionModel: string;
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
  storagePrefix: string;
  mediaAvailable: boolean;
  error: string | null;
  durationMs: number | null;
  inputMimeType: string | null;
  owner: AdminOwner | null;
  videoUrl: string | null;
}

interface AnalysisSpec {
  instruction?: string;
  outputSchema?: unknown;
  artifactFormats?: string[];
}

interface AdminArtifact {
  id: string;
  name: string;
  format: string;
  mimeType: string;
  sizeBytes: number;
  downloadUrl?: string;
}

interface AdminAnalysisResult {
  title: string;
  durationMs: number;
  summary: string;
  tags?: unknown[];
  chapters?: unknown[];
  transcript?: unknown[];
  frames?: unknown[];
  extractedData?: unknown;
  artifacts?: AdminArtifact[];
}

interface AdminJobDetail {
  id: string;
  source: "upload" | "url";
  title: string;
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
  status: string;
  progress: { stage: string; percent: number; detail: string };
  language: Language;
  analysisSpec: AnalysisSpec;
  providers: Record<StageName, { provider: string; model: string }>;
  result: AdminAnalysisResult | null;
  error: string | null;
  mediaAvailable: boolean;
  inputMimeType: string | null;
  sizeBytes: number | null;
  videoUrl: string | null;
  owner: AdminOwner | null;
}

const copy = {
  en: {
    cancel: "Cancel", deleting: "Deleting…", removed: "Job deleted.", taskId: "Job ID", backToUsers: "Back to accounts",
    changed: "The job changed. Close this dialog and check the current list before deleting.",
    stopJob: "Deleting this job will also stop its analysis.", failure: "No further failure details are available.",
    requestError: "Request failed. Try again.", refreshError: "Refresh failed. Showing the previous list.",
    title: "Admin", subtitle: "Manage Koma", loading: "Loading…", retry: "Try again", resetFilters: "Clear filters",
    queued: "Queued", processing: "Processing", upload: "Upload", url: "Link", demo: "Demo", wrongPassword: "Incorrect administrator password.", expired: "Your session expired. Sign in again.",
    refreshing: "Refreshing…", updated: "Updated", changes: "Unsaved changes",
    back: "Back to Koma", language: "中文", loginTitle: "Administrator sign-in", loginText: "Review jobs and accounts, or change model settings.",
    password: "Administrator password", signIn: "Sign in", signingIn: "Signing in…", disabled: "Administration is disabled",
    disabledText: "Set ADMIN_PASSWORD in the deployment environment and restart Koma. No default password is provided.",
    providers: "Model settings", providersText: "Changes only affect new jobs.",
    jobs: "Analysis jobs", jobsText: "Up to 200 recent jobs", refreshHint: "Refreshes every 5 seconds when visible.",
    users: "Accounts", usersText: "Select a GitHub account to see its recent jobs.",
    save: "Save settings", saving: "Saving…", reset: "Use environment defaults", refresh: "Refresh", logout: "Sign out",
    asr: "Speech transcription", vision: "Vision analysis", provider: "Provider", model: "Model", baseUrl: "Base URL", apiKey: "API Key",
    keyKeep: "Leave blank to keep the configured key", keyNew: "Paste a server-side API key", configured: "Key configured", missing: "No key",
    sourceAdmin: "Managed in Koma", sourceEnvironment: "Environment defaults", failed: "Failed",
    status: "Status", created: "Created", pipeline: "Models", action: "Action", view: "Replay", details: "Details", play: "Play", collapse: "Hide player", clear: "Delete", empty: "No jobs have been recorded yet.", emptyUsers: "No GitHub accounts have signed in yet.", noMatches: "No records match these filters.",
    owner: "Owner", unclaimed: "Unclaimed / legacy", lastActive: "Last active", signedIn: "Signed in", sessionActive: "Active session", sessionIdle: "No active session", jobsCount: "Jobs", videos: "Videos", searchJobs: "Search jobs, accounts, models or errors", searchUsers: "Search accounts", allStatuses: "All", allUsers: "All accounts", filterDone: "Complete", filterFailed: "Failed",
    video: "Video", playVideo: "Play video", fileSize: "File size", mimeType: "Format",
    videoMissing: "This video file is missing or was deleted.", videoLoading: "Loading video…", videoUnsupported: "This browser cannot play the stored video format.", videoUnauthorized: "Administrator session expired. Sign in again to play this video.", videoFailed: "The video could not be loaded.", playUnavailable: "No stored video is available to play.",
    jobDetails: "Analysis details", closeDetails: "Close", fullReplay: "Open full replay", requestConfig: "Extraction request", requestConfigText: "The exact request captured when this job was created.",
    defaultAnalysis: "Default analysis", defaultAnalysisText: "Title, summary, chapters, tags, transcript, and key frames.", customAnalysis: "Custom extraction", instruction: "Analysis requirement", outputShape: "Expected JSON shape", outputFiles: "Output files", noOutputFiles: "No downloadable files requested",
    providerSnapshot: "Models used", providerSnapshotText: "Original models, without API keys.", result: "Analysis result", resultPending: "No result has been saved yet.", resultJson: "Complete result JSON", requestedData: "Requested data", generatedFiles: "Generated files",
    source: "Source", outputLanguage: "Output language", duration: "Duration", completed: "Completed", chapters: "Chapters", subtitles: "Transcript lines", frames: "Key frames", tags: "Tags", loadingDetails: "Loading analysis details…",
    mockHint: "The demo uses sample results and makes no model calls.", saved: "Provider settings saved.", resetDone: "Environment defaults restored.",
    confirmReset: "Restore both providers from server environment variables?", confirmDelete: "Permanently delete this job, its database record, video, frames, and generated files?"
  },
  zh: {
    cancel: "取消", deleting: "正在删除…", removed: "已删除任务。", taskId: "任务 ID", backToUsers: "返回账号列表",
    changed: "任务已变化，请关闭弹窗并核对当前列表后再删除。",
    stopJob: "删除会同时终止该任务。", failure: "暂无其他失败信息。",
    requestError: "请求失败，请重试。", refreshError: "刷新失败，仍显示上次的列表。",
    title: "管理后台", subtitle: "管理 Koma", loading: "正在加载…", retry: "重试", resetFilters: "清空筛选",
    queued: "排队中", processing: "处理中", upload: "上传", url: "链接", demo: "演示", wrongPassword: "管理员密码不正确。", expired: "登录已过期，请重新登录。",
    refreshing: "正在刷新…", updated: "最近更新", changes: "更改尚未保存",
    back: "返回 Koma", language: "EN", loginTitle: "管理员登录", loginText: "查看分析任务和账号，调整模型设置。",
    password: "管理员密码", signIn: "登录后台", signingIn: "正在登录…", disabled: "管理后台尚未启用",
    disabledText: "请设置服务器环境变量 ADMIN_PASSWORD，然后重启 Koma。",
    providers: "模型设置", providersText: "修改只对新任务生效。",
    jobs: "分析任务", jobsText: "最多显示最近 200 条", refreshHint: "查看时每 5 秒自动刷新",
    users: "账号", usersText: "点选 GitHub 账号查看最近任务。",
    save: "保存设置", saving: "正在保存…", reset: "恢复服务器默认设置", refresh: "刷新", logout: "退出登录",
    asr: "语音转文字", vision: "画面分析", provider: "服务商", model: "模型", baseUrl: "接口地址", apiKey: "API 密钥",
    keyKeep: "留空保留原密钥", keyNew: "输入服务商提供的 API Key", configured: "已设置密钥", missing: "未设置密钥",
    sourceAdmin: "来自后台设置", sourceEnvironment: "来自服务器默认设置", failed: "失败任务",
    status: "状态", created: "创建时间", pipeline: "使用的模型", action: "操作", view: "回看", details: "详情", play: "播放", collapse: "收起", clear: "删除", empty: "暂无分析任务。", emptyUsers: "暂无 GitHub 登录记录。", noMatches: "没有符合当前筛选的记录。",
    owner: "所属账号", unclaimed: "未认领", lastActive: "最近活跃", signedIn: "最近登录", sessionActive: "会话有效", sessionIdle: "无有效会话", jobsCount: "任务", videos: "视频", searchJobs: "搜索任务、账号、模型或失败原因", searchUsers: "搜索账号", allStatuses: "全部", allUsers: "全部账号", filterDone: "已完成", filterFailed: "失败",
    video: "视频", playVideo: "播放视频", fileSize: "文件大小", mimeType: "格式",
    videoMissing: "视频文件不可用。", videoLoading: "正在加载视频…", videoUnsupported: "当前浏览器无法播放这个视频格式。", videoUnauthorized: "登录已过期，请重新登录。", videoFailed: "视频加载失败。", playUnavailable: "没有可播放的保存视频。",
    jobDetails: "任务详情", closeDetails: "关闭", fullReplay: "打开完整回看", requestConfig: "分析要求", requestConfigText: "提交时选择的要求和导出格式。",
    defaultAnalysis: "默认分析", defaultAnalysisText: "标题、总结、章节、标签、字幕和关键帧。", customAnalysis: "自定义提取", instruction: "分析要求", outputShape: "期望 JSON 结构", outputFiles: "输出文件", noOutputFiles: "未要求生成下载文件",
    providerSnapshot: "使用的模型", providerSnapshotText: "任务提交时的设置，不含密钥。", result: "分析结果", resultPending: "这个任务还没有保存分析结果。", resultJson: "完整结果 JSON", requestedData: "按要求提取的数据", generatedFiles: "生成文件",
    source: "来源", outputLanguage: "输出语言", duration: "视频时长", completed: "完成时间", chapters: "章节", subtitles: "字幕行", frames: "关键帧", tags: "标签", loadingDetails: "正在加载任务详情…",
    mockHint: "演示模式使用示例结果，不调用模型。", saved: "模型设置已保存。", resetDone: "已恢复服务器默认设置。",
    confirmReset: "将语音和画面模型都恢复为服务器默认设置？现有的后台设置将被覆盖。", confirmDelete: "确定永久删除这个任务、数据库记录、视频、关键帧和生成文件吗？"
  }
} as const;

type AdminError = "" | "wrongPassword" | "expired" | "requestError" | Record<Language, string>;
type Labels = typeof copy.en | typeof copy.zh;

function initialLanguage(): Language {
  try { return window.localStorage.getItem("koma-language") === "zh" ? "zh" : "en"; }
  catch { return "en"; }
}

export default function AdminApp() {
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const t = copy[language];
  const [session, setSession] = useState<AdminSession | null>(null);
  const [sessionError, setSessionError] = useState(false);
  const [sessionRetry, setSessionRetry] = useState(0);
  const { page, selectedJobId, fromAccount, showDetails, closeDetails, resetNavigation } = useAdminNavigation();
  const [refreshing, setRefreshing] = useState(false);
  const [syncErrorState, setSyncError] = useState<AdminError>("");
  const syncError = errorText(syncErrorState, language);
  const listRequest = useRef<AbortController | null>(null);
  const detailRequest = useRef<AbortController | null>(null);
  const [password, setPassword] = useState("");
  const [settings, setSettings] = useState<ProviderSettings | null>(null);
  const [jobs, setJobs] = useState<AdminJob[] | null>(null);
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const loaded = (page === "jobs" ? jobs : page === "users" ? users : settings) !== null;
  const [forms, setForms] = useState<Record<StageName, ProviderForm> | null>(null);
  const [jobQuery, setJobQuery] = useState("");
  const [userQuery, setUserQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<JobStatusFilter>("all");
  const [owner, setOwner] = useState<AdminOwner | "unowned" | null>(null);
  const [accountLink, setAccountLink] = useState(false);
  const userFilter = owner === "unowned" ? owner : owner?.id ?? null;
  const owners = useMemo(() => jobOwners(jobs ?? [], owner === "unowned" ? null : owner), [jobs, owner]);
  const [confirm, setConfirm] = useState<AdminJob | "reset" | null>(null);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);
  const [jobDetail, setJobDetail] = useState<AdminJobDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailErrorState, setDetailError] = useState<AdminError>("");
  const detailError = errorText(detailErrorState, language);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    page: typeof page | null;
    error?: AdminError;
    notice?: "saved" | "resetDone" | "removed";
  } | null>(null);
  const visibleFeedback = feedback?.page === (session?.authenticated ? page : null) ? feedback : null;
  const error = errorText(visibleFeedback?.error ?? "", language);
  const notice = visibleFeedback?.notice ? t[visibleFeedback.notice] : "";
  function clearError() {
    setFeedback(current => current?.page === page && current.error ? null : current);
  }
  const mutation = useRef<AbortController | null>(null);
  const expiry = useRef<AbortController | null>(null);
  const signingOut = useRef(false);

  useEffect(() => {
    try { window.localStorage.setItem("koma-language", language); } catch { /* In-page switching still works. */ }
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    document.title = language === "zh" ? "Koma 管理后台" : "Koma Administration";
  }, [language]);

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]);
    setSessionError(false);
    void readAdminSession(signal)
      .then((value) => { if (!controller.signal.aborted) setSession(value); })
      .catch(() => { if (!controller.signal.aborted) setSessionError(true); });
    return () => {
      controller.abort();
      listRequest.current?.abort();
      detailRequest.current?.abort();
      mutation.current?.abort();
      expiry.current?.abort();
    };
  }, [sessionRetry]);

  useEffect(() => {
    if (!session?.authenticated) return;
    setSyncError(""); setExpandedJobId(null); setConfirm(null);
    if (page !== "providers" || !settings) void loadPage(true);
    const refresh = () => {
      if (document.hidden || mutation.current) return;
      if (page === "providers") verifySession();
      else void loadPage();
    };
    document.addEventListener("visibilitychange", refresh);
    const timer = page === "providers" ? undefined : window.setInterval(refresh, 5000);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(timer);
      // A response arriving after navigation belongs to the page that started it.
      setFeedback(current => current?.page === page ? null : current);
      listRequest.current?.abort();
      listRequest.current = null;
    };
  }, [session?.authenticated, page]);

  async function loadPage(manual = false) {
    if (listRequest.current && !manual) return;
    listRequest.current?.abort();
    const request = new AbortController();
    listRequest.current = request;
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(15000)]);
    if (manual) setRefreshing(true);
    try {
      if (page === "jobs") {
        const data = await fetchJson<{ jobs: AdminJob[] }>("/api/admin/jobs", { signal });
        signal.throwIfAborted();
        setJobs(data.jobs.map(job => ({ ...job, error: diagnosticText(job.error) || null })));
        setExpandedJobId(current => current && data.jobs.some(job => job.id === current && job.mediaAvailable) ? current : null);
      } else if (page === "users") {
        const data = await fetchJson<{ users: AdminUser[] }>("/api/admin/users", { signal });
        signal.throwIfAborted();
        if (!Array.isArray(data.users)) throw new Error("Unexpected accounts");
        setUsers(data.users);
      } else {
        const data = await fetchJson<ProviderSettings>("/api/admin/settings", { signal });
        signal.throwIfAborted();
        const next = formsFromSettings(data);
        setSettings(data); setForms(next);
      }
      setSyncError("");
    } catch (cause) {
      if (request.signal.aborted) return;
      checkExpiry(cause);
      setSyncError(requestError(cause));
    } finally {
      if (listRequest.current === request) {
        listRequest.current = null;
        setRefreshing(false);
      }
    }
  }

  function endSession(next: AdminSession) {
    listRequest.current?.abort();
    listRequest.current = null;
    detailRequest.current?.abort();
    mutation.current?.abort();
    expiry.current = null;
    setRefreshing(false); setBusy(false);
    setSession(next);
    setSettings(null); setForms(null); setJobs(null); setUsers(null);
    setExpandedJobId(null); resetNavigation(); setConfirm(null); setJobDetail(null);
    setSyncError(""); setFeedback(null); setPassword("");
    setJobQuery(""); setUserQuery(""); setStatusFilter("all"); setOwner(null); setAccountLink(false);
  }

  function checkExpiry(cause: unknown) {
    if (cause instanceof HttpError && cause.status === 401) verifySession();
  }

  function verifySession() {
    if (expiry.current || signingOut.current) return;
    const request = new AbortController();
    expiry.current = request;
    void readAdminSession(AbortSignal.any([request.signal, AbortSignal.timeout(8000)]))
      .then(next => {
        if (expiry.current === request && !request.signal.aborted && !next.authenticated) { endSession(next); setFeedback({ page: null, error: "expired" }); }
      })
      .catch(() => { /* A transient network error does not confirm expiry. */ })
      .finally(() => { if (expiry.current === request) expiry.current = null; });
  }


  async function mutate<T>(url: string, init: RequestInit, done: (result: T) => void) {
    if (mutation.current) return;
    const request = new AbortController();
    mutation.current = request;
    setBusy(true); setFeedback(null);
    try {
      const result = await fetchJson<T>(url, { ...init, signal: AbortSignal.any([request.signal, AbortSignal.timeout(30000)]) });
      if (request.signal.aborted) return;
      // Complete the request before its callback clears the session and cancels pending work.
      mutation.current = null;
      setBusy(false);
      done(result);
    } catch (cause) {
      if (request.signal.aborted) return;
      if (url === "/api/admin/login" && cause instanceof HttpError && cause.status === 401) {
        setPassword(""); setFeedback({ page: null, error: "wrongPassword" });
      } else {
        checkExpiry(cause);
        setFeedback({ page: session?.authenticated ? page : null, error: requestError(cause) });
      }
    } finally {
      if (mutation.current === request) { mutation.current = null; setBusy(false); }
    }
  }

  function login(event: FormEvent) {
    event.preventDefault();
    void mutate<{ authenticated: boolean }>("/api/admin/login", adminMutation("POST", { password }), result => {
      if (result?.authenticated !== true) { setFeedback({ page: null, error: "requestError" }); return; }
      setPassword(""); setSession({ enabled: true, authenticated: true });
    });
  }

  async function logout() {
    if (mutation.current) return;
    // Neither a pending session check nor a late 401 from the list should interrupt sign-out.
    expiry.current = null;
    signingOut.current = true;
    try {
      await mutate("/api/admin/session", adminMutation("DELETE"), () => endSession({ enabled: true, authenticated: false }));
    } finally { signingOut.current = false; }
  }

  function saveProviders(event: FormEvent) {
    event.preventDefault();
    if (!forms) return;
    void mutate<ProviderSettings>("/api/admin/settings", adminMutation("PUT", {
      asr: stagePayload(forms.asr), vision: stagePayload(forms.vision)
    }), next => {
      setSettings(next); setForms(formsFromSettings(next)); setFeedback({ page, notice: "saved" });
    });
  }

  const changed = Boolean(confirm && confirm !== "reset" &&
    !sameDeleteTarget(confirm, jobs?.find(job => job.id === confirm.id)));

  function confirmAction() {
    if (!confirm || changed) return;
    if (confirm === "reset") {
      void mutate<ProviderSettings>("/api/admin/settings/reset", adminMutation("POST"), next => {
        setSettings(next); setForms(formsFromSettings(next)); setFeedback({ page, notice: "resetDone" }); setConfirm(null);
      });
      return;
    }
    const { id } = confirm;
    void mutate("/api/admin/jobs/" + encodeURIComponent(id), adminMutation("DELETE"), () => {
      setJobs(current => current?.filter(job => job.id !== id) ?? null);
      setConfirm(null); setFeedback({ page, notice: "removed" });
      setExpandedJobId(current => current === id ? null : current);
      if (adminPage(window.location.hash) === "jobs") void loadPage(true);
    });
  }

  const selectedJob = jobs?.find(job => job.id === selectedJobId);
  useEffect(() => {
    if (!selectedJobId) { setJobDetail(null); setDetailError(""); return; }
    void loadDetail(selectedJobId);
    return () => detailRequest.current?.abort();
  }, [selectedJobId, selectedJob?.updatedAt]);

  async function loadDetail(id: string) {
    detailRequest.current?.abort();
    const request = new AbortController();
    detailRequest.current = request;
    setDetailLoading(true); setDetailError("");
    try {
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(15000)]);
      const detail = await fetchJson<AdminJobDetail>("/api/admin/jobs/" + encodeURIComponent(id), { signal });
      signal.throwIfAborted();
      if (detail.id !== id) throw new Error("Unexpected job");
      if (!request.signal.aborted) setJobDetail(detail);
    } catch (cause) {
      if (request.signal.aborted) return;
      checkExpiry(cause);
      setDetailError(requestError(cause));
    } finally { if (!request.signal.aborted) setDetailLoading(false); }
  }

  function selectUser(user: AdminUser) {
    setOwner(user); setAccountLink(true);
    fromAccount(user.id);
  }

  function updateStage(stage: StageName, patch: Partial<ProviderForm>) {
    setFeedback(current => current?.notice ? null : current);
    setForms((current) => current ? { ...current, [stage]: { ...current[stage], ...patch } } : current);
  }

  function selectProvider(stage: StageName, provider: string) {
    const saved = settings?.providers[stage];
    const preset = saved?.provider === provider ? saved : settings?.presets[stage]?.[provider] || { baseUrl: "", model: "" };
    updateStage(stage, { provider, baseUrl: preset.baseUrl, model: preset.model, apiKey: "", keyConfigured: saved?.provider === provider && saved.keyConfigured, keyHint: saved?.provider === provider ? saved.keyHint : null });
  }

  const groups = useMemo(() => groupAdminJobs(jobs ?? [], jobQuery, userFilter, job => [
    statusLabel(job.status, t), jobProgress(job.status, job.stage, job.percent, language)?.stage,
    translateServerError(job.error, language, { preserveUnknown: true })
  ].join(" ")), [jobs, jobQuery, userFilter, language, t]);
  const visibleJobs = groups[statusFilter];
  const visibleUsers = useMemo(() => filterAdminUsers(users ?? [], userQuery), [users, userQuery]);
  const statusOptions = { all: t.allStatuses, failed: t.filterFailed, processing: t.processing, queued: t.queued, done: t.filterDone };
  const hasFilters = Boolean(jobQuery || userFilter || statusFilter !== "all");

  function clearFilters() {
    setJobQuery(""); setOwner(null); setStatusFilter("all"); setAccountLink(false);
    document.querySelector<HTMLInputElement>(".admin-search input")?.focus();
  }

  const dirty = settings && forms && (["asr", "vision"] as const).some((stage) => {
    const form = forms[stage], current = settings.providers[stage];
    return form.provider !== current.provider || form.model !== current.model || form.baseUrl !== current.baseUrl || Boolean(form.apiKey.trim());
  });
  const videoLabels = { missing: t.videoMissing, loading: t.videoLoading, unsupported: t.videoUnsupported, unauthorized: t.videoUnauthorized, failed: t.videoFailed };

  if (session === null) return <SessionShell language={language} failure="admin"
    onRetry={sessionError ? () => setSessionRetry(value => value + 1) : undefined} />;


  return <div className="admin-shell">
    <header className="site-header">
      <div className="header-inner">
        <a className="admin-brand" href={language === "zh" ? "/zh/" : "/"}>
          <img src="/koma-mark.webp" alt="" width="38" height="38" decoding="async" />
          <strong>Koma</strong><span>{t.title}</span>
        </a>
        {session.authenticated && <nav aria-label={t.subtitle}>
          {(["jobs", "users", "providers"] as const).map((id) =>
            <a key={id} href={`#admin-${id}`} aria-current={page === id ? "page" : undefined}>{t[id]}</a>)}
        </nav>}
        <div className="header-actions">
          <button className="header-button" type="button" onClick={() => setLanguage(language === "en" ? "zh" : "en")}>{t.language}</button>
          <ThemeToggle language={language} />
          <a className="header-button back-link" href={language === "zh" ? "/zh/" : "/"} aria-label={t.back}><span>{t.back}</span><Icon name="arrow-up-right" size={16} /></a>
          {session.authenticated && <button className="header-button" type="button" onClick={logout} disabled={busy} aria-label={t.logout}><Icon name="sign-out" size={16} /><span>{t.logout}</span></button>}
        </div>
      </div>
    </header>
    {!session.enabled ? <main className="admin-centered"><AdminMessage title={t.disabled} text={t.disabledText} /></main>
      : !session.authenticated ? <main className="admin-centered">
        <form className="admin-login" onSubmit={login}>
          <img src="/koma-mark.webp" alt="" width="74" height="74" decoding="async" />
          <h1>{t.loginTitle}</h1><p>{t.loginText}</p>
          <label><strong>{t.password}</strong>
            <input name="password" type="password" disabled={busy} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" autoFocus required />
          </label>
          {error && <p className="admin-error" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={busy}>{busy ? t.signingIn : t.signIn}<Icon name="arrow-right" /></button>
        </form>
      </main>
      : <main className="admin-main">
        <div className="admin-heading">
          <div>
            <h1 tabIndex={-1} aria-live="polite" aria-atomic="true">{t[page]}{page !== "providers" && loaded &&
              <small>{page === "jobs" ? visibleJobs.length : visibleUsers.length}</small>}</h1>
            <p>{page === "jobs" ? t.jobsText : page === "users" ? t.usersText : t.providersText}</p>
          </div>
          {page === "providers" ? settings && <div className="admin-source">
            {settings.source === "admin" ? t.sourceAdmin : t.sourceEnvironment}
            {settings.updatedAt && <small>{t.updated} · {formatDate(settings.updatedAt, language)}</small>}
          </div> : <button className="secondary-button" type="button" disabled={refreshing || busy}
            title={t.refreshHint} onClick={() => void loadPage(true)}>
            <Icon name="refresh" size={16} />{refreshing ? t.refreshing : t.refresh}
          </button>}
        </div>
        {!confirm && error && <div className="admin-error" role="alert">{error}
          <button type="button" className="modal-close" aria-label={t.closeDetails} onClick={clearError}><Icon name="close" /></button>
        </div>}
        {syncError && <div className="admin-error" role="alert">
          {loaded ? t.refreshError : syncError}
          <button type="button" className="secondary-button" disabled={refreshing} onClick={() => void loadPage(true)}>{t.retry}</button>
        </div>}
        {!loaded && !syncError && <p role="status">{t.loading}</p>}
        {page === "providers" && settings && forms && <form className="provider-grid" onSubmit={saveProviders}>
          {(["asr", "vision"] as const).map((stage) => <ProviderEditor key={stage} stage={stage}
            title={t[stage]} disabled={busy} value={forms[stage]} options={settings.options[stage]} t={t}
            onChange={(patch) => updateStage(stage, patch)} onSelect={(provider) => selectProvider(stage, provider)} />)}
          <div className="provider-actions">
            <button className="secondary-button" type="button" onClick={() => { clearError(); setConfirm("reset"); }} disabled={busy}>{t.reset}</button>
            <span role="status">{notice || (dirty ? t.changes : "")}</span>
            <button className="primary-button" type="submit" disabled={busy || !dirty}>{busy ? t.saving : t.save}</button>
          </div>
        </form>}

        {page === "users" && users && <section className="admin-section" aria-label={t.users}>
          <div className="admin-toolbar">
            <label className="admin-search"><Icon name="search" size={17} /><input type="search" aria-label={t.searchUsers} value={userQuery} onChange={(event) => setUserQuery(event.target.value)} placeholder={t.searchUsers} /></label>
          </div>
          <div className="job-table-wrap"><table className="job-table user-table">
            <thead><tr><th>{t.owner}</th><th>{t.jobsCount}</th><th>{t.lastActive}</th><th>{t.status}</th></tr></thead>
            <tbody>{visibleUsers.map((user) => <tr key={user.id} onClick={() => selectUser(user)}>
              <td><button className="admin-user-cell" data-account={user.id} type="button" onClick={(event) => { event.stopPropagation(); selectUser(user); }}>
                <AdminAvatar owner={user} /><span><strong>{ownerLabel(user, user.login)}</strong><small>@{user.login} · {user.id}</small></span>
              </button></td>
              <td data-label={t.jobsCount}><span className="job-date">{user.jobCount}<small>{user.videoCount} {t.videos} · {user.failedJobCount} {t.failed}</small></span></td>
              <td data-label={t.lastActive}><span className="job-date">{formatDate(user.lastActiveAt, language)}<small>{t.signedIn} {formatDate(user.updatedAt, language)}</small></span></td>
              <td><span className={`session-pill ${user.hasActiveSession ? "online" : ""}`}>{user.hasActiveSession ? t.sessionActive : t.sessionIdle}</span><Icon name="chevron-right" size={16} /></td>
            </tr>)}
            {!visibleUsers.length && <tr><td className="empty-cell" colSpan={4}>{users.length ? t.noMatches : t.emptyUsers}
              {userQuery && <button type="button" className="secondary-button" onClick={() => { setUserQuery(""); document.querySelector<HTMLInputElement>(".admin-search input")?.focus(); }}>{t.resetFilters}</button>}
            </td></tr>}</tbody>
          </table></div>
        </section>}

        {page === "jobs" && jobs && <section className="admin-section" aria-label={t.jobs}>
          <div className="admin-toolbar">
            <div className="admin-filters" role="group" aria-label={t.status}>
              {(Object.keys(statusOptions) as (keyof typeof statusOptions)[]).map((status) =>
                <button key={status} type="button" aria-pressed={status === statusFilter} onClick={() => setStatusFilter(status)}>
                  {statusOptions[status]} <span>{groups[status].length}</span>
                </button>)}
            </div>
            <label className="admin-search"><Icon name="search" size={17} />
              <input type="search" aria-label={t.searchJobs} value={jobQuery} onChange={(event) => setJobQuery(event.target.value)} placeholder={t.searchJobs} />
            </label>
            <select value={userFilter || ""} onChange={(event) => {
              const id = event.target.value;
              setOwner(id === "unowned" ? id : owners.find(item => item.id === id) ?? null);
              setAccountLink(false);
            }} aria-label={t.owner}>
              <option value="">{t.allUsers}</option><option value="unowned">{t.unclaimed}</option>
              {owners.map(user => <option value={user.id} key={user.id}>{user.name ? user.name + " · " : ""}@{user.login}</option>)}
            </select>
          </div>
          {(accountLink || hasFilters || notice) && <div className="admin-context">
            {accountLink && <a href="#admin-users"><Icon name="arrow-left" size={15} />{t.backToUsers}</a>}
            <span role="status">{notice}</span>
            {hasFilters && <button type="button" onClick={clearFilters}><Icon name="close" size={15} />{t.resetFilters}</button>}
          </div>}
          <div className="job-table-wrap"><table className="job-table admin-job-table">
            <thead><tr><th>{t.video}</th><th>{t.status}</th><th>{t.owner}</th><th>{t.updated}</th><th>{t.action}</th></tr></thead>
            <tbody>{visibleJobs.map((job) => <AdminJobRows key={job.id} job={job} language={language} t={t} videoLabels={videoLabels}
              expanded={expandedJobId === job.id} onTogglePlay={() => setExpandedJobId((current) => current === job.id ? null : job.id)}
              onDetails={(button) => { setExpandedJobId(null); showDetails(job.id, button); }}
              onDelete={() => { clearError(); setConfirm(job); }} />)}
              {!visibleJobs.length && <tr><td className="empty-cell" colSpan={5}>
                {hasFilters ? t.noMatches : t.empty}
              </td></tr>}
            </tbody>
          </table></div>
        </section>}
      </main>}
    {session.authenticated && selectedJobId && <JobDetailModal detail={jobDetail?.id === selectedJobId ? jobDetail : null}
      loading={detailLoading} error={detailError} language={language} t={t} jobId={selectedJobId} jobTitle={selectedJob?.title}
      videoLabels={videoLabels} onClose={closeDetails} onRetry={() => void loadDetail(selectedJobId)} />}
    {session.authenticated && confirm && <ConfirmAction target={confirm} t={t} busy={busy} error={error} changed={changed}
      onClose={() => { if (!busy) { setConfirm(null); clearError(); } }} onConfirm={confirmAction} />}
  </div>;
}


function statusLabel(status: string, t: Labels) {
  switch (status) {
    case "queued": return t.queued;
    case "processing": return t.processing;
    case "done": return t.filterDone;
    case "failed": return t.filterFailed;
    default: return status;
  }
}

function JobState({ status, stage, percent, error, language, t }: {
  status: string; stage: string; percent: number; error: string | null; language: Language; t: Labels;
}) {
  const progress = jobProgress(status, stage, percent, language);
  return <div className="job-state">
    <strong><StatusDot status={status} />{statusLabel(status, t)}</strong>
    {progress && <div className="job-progress">
      <span>{progress.stage}</span>
      {progress.percent !== null && <>
        <span>{progress.percent}%</span>
        <progress value={progress.percent} max={100} aria-label={progress.stage || t.processing} />
      </>}
    </div>}
    {status === "failed" && <small className="failure">
      {translateServerError(diagnosticText(error), language, { preserveUnknown: true }) || t.failure}
    </small>}
  </div>;
}

type VideoLabels = { missing: string; loading: string; unsupported: string; unauthorized: string; failed: string };

function AdminJobRows({ job, language, t, videoLabels, expanded, onTogglePlay, onDetails, onDelete }: {
  job: AdminJob; language: Language; t: Labels; videoLabels: VideoLabels; expanded: boolean;
  onTogglePlay: () => void; onDetails: (button: HTMLElement) => void; onDelete: () => void;
}) {
  return <>
    <tr className={expanded ? "admin-job-expanded" : undefined}>
      <td><div className="job-title">
        <strong>{job.title}</strong>
        <small>{t[job.source]}{job.durationMs != null && " · " + formatDuration(job.durationMs)} · {job.id}</small>
      </div></td>
      <td><JobState status={job.status} stage={job.stage} percent={job.percent} error={job.error} language={language} t={t} /></td>
      <td data-label={t.owner}><span className="admin-owner-cell">
        <AdminAvatar owner={job.owner} size={28} fallback={t.unclaimed} />
        <span><strong>{ownerLabel(job.owner, t.unclaimed)}</strong>{job.owner && <small>@{job.owner.login}</small>}</span>
      </span></td>
      <td data-label={t.updated}><span className="job-date">{formatDate(job.updatedAt, language)}
        {job.mediaAvailable ? <small>{job.inputMimeType || t.video}</small> :
          job.status === "done" && <small>{t.playUnavailable}</small>}
      </span></td>
      <td><span className="job-actions">
        <button className="secondary-button" type="button" onClick={event => onDetails(event.currentTarget)}
          aria-haspopup="dialog" aria-label={t.details + " · " + job.title + " · " + job.id}>{t.details}</button>
        {job.mediaAvailable && <button className="secondary-button" type="button" onClick={onTogglePlay}
          aria-expanded={expanded} title={t.playVideo}>{expanded ? t.collapse : t.play}</button>}
        <button className="danger-button" type="button" onClick={onDelete}
          aria-label={t.clear + " · " + job.title + " · " + job.id} aria-haspopup="dialog">{t.clear}</button>
      </span></td>
    </tr>
    {expanded && <tr className="admin-job-player-row"><td colSpan={5}><div className="admin-inline-player"><AdminVideoPlayer language={language} jobId={job.id} mediaAvailable={job.mediaAvailable} mimeType={job.inputMimeType} videoUrl={job.videoUrl} labels={videoLabels} /></div></td></tr>}
  </>;
}

function useModal() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    const previous = document.body.style.overflow;
    const trigger = document.activeElement;
    document.body.style.overflow = "hidden";
    node.showModal();
    node.querySelector<HTMLElement>("[data-initial-focus]")?.focus({ preventScroll: true });
    return () => {
      node.close();
      document.body.style.overflow = previous;
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
      else document.querySelector<HTMLInputElement>(".admin-search input")?.focus();
    };
  }, []);
  return dialog;
}

function ConfirmAction({ target, busy, error, changed, t, onConfirm, onClose }: {
  target: AdminJob | "reset"; busy: boolean; error: string; changed: boolean; t: Labels; onConfirm: () => void; onClose: () => void;
}) {
  const dialog = useModal();
  const job = target === "reset" ? null : target;
  return <dialog ref={dialog} className="admin-detail-backdrop admin-confirm" aria-labelledby="confirm-title" aria-describedby="confirm-body"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <article>
      <h2 id="confirm-title">{job ? t.clear + " · " + job.title : t.reset}</h2>
      <div id="confirm-body">
        {job && <dl>
          <dt>{t.taskId}</dt><dd>{job.id}</dd>
          <dt>{t.owner}</dt><dd>{job.owner ? "@" + job.owner.login + " · " + job.owner.id : t.unclaimed}</dd>
          <dt>{t.status}</dt><dd>{statusLabel(job.status, t)}</dd>
        </dl>}
        {job && (job.status === "processing" || job.status === "queued") && <strong>{t.stopJob}</strong>}
        <p>{job ? t.confirmDelete : t.confirmReset}</p>
      </div>
      {(changed || error) && <p role="alert" className="admin-error">{changed ? t.changed : error}</p>}
      <footer>
        <button type="button" className="secondary-button" disabled={busy} data-initial-focus onClick={onClose}>{t.cancel}</button>
        <button type="button" className="danger-button" disabled={busy || changed} onClick={onConfirm}>
          {job ? (busy ? t.deleting : t.clear) : (busy ? t.saving : t.reset)}
        </button>
      </footer>
    </article>
  </dialog>;
}


function JobDetailModal({ detail, loading, error, language, t, jobId, jobTitle, videoLabels, onClose, onRetry }: {
  detail: AdminJobDetail | null; loading: boolean; error: string; language: Language; t: Labels;
  jobId: string; jobTitle?: string; videoLabels: VideoLabels; onClose: () => void; onRetry: () => void;
}) {
  const spec = detail?.analysisSpec || {};
  const custom = Boolean(spec.instruction || spec.outputSchema !== undefined || spec.artifactFormats?.length);
  const result = detail?.result;
  const dialog = useModal();
  return <dialog ref={dialog} className="admin-detail-backdrop" aria-labelledby="job-detail-action job-detail-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <article className="job-detail-modal">
      <header className="job-detail-header">
        <div>
          <span id="job-detail-action">{t.jobDetails}</span>
          <h2 id="job-detail-title">{detail?.title || jobTitle || t.video}</h2>
          <p>{t.taskId} · {jobId}</p>
        </div>
        <div className="job-detail-header-actions">{detail && <a className="secondary-button" href={`/jobs/${encodeURIComponent(detail.id)}`} target="_blank" rel="noreferrer">{t.fullReplay}</a>}<button className="modal-close" type="button" data-initial-focus onClick={onClose} aria-label={t.closeDetails}><Icon name="close" size={18} /></button></div>
      </header>
      <div className="job-detail-body">
        {loading && !detail && <div className="job-detail-loading" role="status"><p>{t.loadingDetails}</p></div>}
        {error && <div className="admin-error job-detail-error" role="alert">{error}
          <button className="secondary-button" type="button" onClick={onRetry}>{t.retry}</button>
        </div>}
        {detail && <>
            <div className="admin-detail-state">
              <JobState status={detail.status} stage={detail.progress.stage} percent={detail.progress.percent}
                error={detail.error} language={language} t={t} />
            <div className="admin-player-owner"><AdminAvatar owner={detail.owner} fallback={t.unclaimed} /><span><strong>{ownerLabel(detail.owner, t.unclaimed)}</strong><small>{detail.owner ? `@${detail.owner.login}` : t.unclaimed}</small></span></div>
            </div>
            {detail.mediaAvailable && <AdminVideoPlayer language={language} jobId={detail.id}
              mediaAvailable mimeType={detail.inputMimeType} videoUrl={detail.videoUrl} labels={videoLabels} />}
            <div className="job-detail-meta">
              <DetailMetric label={t.updated} value={formatDate(detail.updatedAt, language)} />
              <DetailMetric label={t.source} value={t[detail.source]} />
              <DetailMetric label={t.outputLanguage} value={detail.language === "zh" ? "中文" : "English"} />
              <DetailMetric label={t.created} value={formatDate(detail.createdAt, language)} />
              <DetailMetric label={t.completed} value={detail.completedAt ? formatDate(detail.completedAt, language) : "—"} />
              <DetailMetric label={t.duration} value={result ? formatDuration(result.durationMs) : "—"} />
              <DetailMetric label={t.fileSize} value={detail.sizeBytes != null ? formatBytes(detail.sizeBytes) : "—"} />
              <DetailMetric label={t.mimeType} value={detail.inputMimeType || "—"} />
            </div>

            <section className="job-detail-section">
              <div className="job-detail-section-head"><div><h3>{t.providerSnapshot}</h3><p>{t.providerSnapshotText}</p></div></div>
              <div className="job-provider-snapshot"><ProviderSnapshot label={t.asr} value={detail.providers.asr} /><ProviderSnapshot label={t.vision} value={detail.providers.vision} /></div>
            </section>

            <section className="job-detail-section">
              <div className="job-detail-section-head"><div><h3>{t.requestConfig}</h3><p>{t.requestConfigText}</p></div><strong className={custom ? "custom" : ""}>{custom ? t.customAnalysis : t.defaultAnalysis}</strong></div>
              {!custom && <p className="job-detail-default">{t.defaultAnalysisText}</p>}
              {spec.instruction && <DetailBlock label={t.instruction}><p className="job-detail-instruction">{spec.instruction}</p></DetailBlock>}
              {spec.outputSchema !== undefined && <DetailBlock label={t.outputShape}><pre>{prettyJson(spec.outputSchema)}</pre></DetailBlock>}
              <DetailBlock label={t.outputFiles}>{spec.artifactFormats?.length ? <div className="job-detail-chips">{spec.artifactFormats.map((format) => <span key={format}>{format}</span>)}</div> : <p className="job-detail-muted">{t.noOutputFiles}</p>}</DetailBlock>
            </section>

            <section className="job-detail-section">
              <div className="job-detail-section-head"><div><h3>{t.result}</h3></div></div>
              {result ? <>
                <p className="job-result-summary">{result.summary}</p>
                <div className="job-result-stats"><DetailMetric label={t.chapters} value={result.chapters?.length || 0} /><DetailMetric label={t.subtitles} value={result.transcript?.length || 0} /><DetailMetric label={t.frames} value={result.frames?.length || 0} /><DetailMetric label={t.tags} value={result.tags?.length || 0} /></div>
                {Object.prototype.hasOwnProperty.call(result, "extractedData") && <DetailBlock label={t.requestedData}><pre>{prettyJson(result.extractedData)}</pre></DetailBlock>}
                {result.artifacts?.length ? <DetailBlock label={t.generatedFiles}><div className="job-artifact-list">{result.artifacts.map((artifact) => artifact.downloadUrl ? <a key={artifact.id} href={artifact.downloadUrl}><span><strong>{artifact.name}</strong><small>{artifact.format.toUpperCase()} · {formatBytes(artifact.sizeBytes)}</small></span><Icon name="download" size={18} /></a> : <span key={artifact.id}>{artifact.name}</span>)}</div></DetailBlock> : null}
                <details className="job-result-json"><summary>{t.resultJson}</summary><pre>{prettyJson(result)}</pre></details>
              </> : <p className="job-detail-muted">{t.resultPending}</p>}
            </section>
          </>}
      </div>
    </article>
  </dialog>;
}

function DetailMetric({ label, value }: { label: string; value: ReactNode }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
}

function DetailBlock({ label, children }: { label: string; children: ReactNode }) {
  return <div className="job-detail-block"><h4>{label}</h4>{children}</div>;
}

function ProviderSnapshot({ label, value }: { label: string; value: { provider: string; model: string } }) {
  return <div><span>{label}</span><strong>{value.provider}</strong><small>{value.model || "mock"}</small></div>;
}

function ProviderEditor({ stage, title, value, options, t, disabled, onChange, onSelect }: { disabled: boolean; stage: StageName; title: string; value: ProviderForm; options: readonly string[]; t: typeof copy.en | typeof copy.zh; onChange: (patch: Partial<ProviderForm>) => void; onSelect: (provider: string) => void }) {
  const mock = value.provider === "mock";
  return <fieldset className="provider-card" disabled={disabled}>
    <legend><strong>{title}</strong></legend>
    <div className={`key-state ${value.keyConfigured || mock ? "configured" : ""}`}>
      {mock ? t.demo : value.apiKey.trim() ? t.changes : value.keyConfigured ? `${t.configured} ${value.keyHint || ""}` : t.missing}
    </div>
    <label><span>{t.provider}</span>
      <select value={value.provider} onChange={(event) => onSelect(event.target.value)}>
        {options.map((provider) => <option value={provider} key={provider}>{provider}</option>)}
      </select>
    </label>
    {mock ? <p className="provider-mock-note">{t.mockHint}</p> : <>
      <label><span>{t.model}</span><input value={value.model} onChange={(event) => onChange({ model: event.target.value })} required /></label>
      <label><span>{t.baseUrl}</span><input type="url" value={value.baseUrl} onChange={(event) => onChange({ baseUrl: event.target.value })} required /></label>
      <label><span>{t.apiKey}</span><input type="password" name={stage + "-api-key"} value={value.apiKey}
        onChange={(event) => onChange({ apiKey: event.target.value })} placeholder={value.keyConfigured ? t.keyKeep : t.keyNew} autoComplete="new-password" />
      </label>
    </>}
  </fieldset>;
}

function AdminMessage({ title, text }: { title: string; text: string }) {
  return <div className="admin-message"><div className="admin-message-icon"><Icon name="close" size={24} /></div><h1>{title}</h1><p>{text}</p><a className="primary-button" href="/">Koma</a></div>;
}

function StatusDot({ status }: { status: string }) {
  return <i className={`status-dot ${status}`} aria-hidden="true" />;
}

function formsFromSettings(settings: ProviderSettings): Record<StageName, ProviderForm> {
  return { asr: { ...settings.providers.asr, apiKey: "" }, vision: { ...settings.providers.vision, apiKey: "" } };
}

function stagePayload(value: ProviderForm) {
  return { provider: value.provider, model: value.model, baseUrl: value.baseUrl, ...(value.apiKey.trim() ? { apiKey: value.apiKey.trim() } : {}) };
}

async function readAdminSession(signal: AbortSignal): Promise<AdminSession> {
  const response = await readSessionResponse("/api/admin/session", signal);
  if (!response.ok) throw new HttpError(response.status, "Session unavailable");
  const session = await response.json() as AdminSession;
  if (typeof session?.enabled !== "boolean" || typeof session?.authenticated !== "boolean") throw new Error("Session unavailable");
  return session;
}

async function fetchJson<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, credentials: "same-origin", cache: "no-store" });
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => ({})) as { error?: string } & T;
  if (!response.ok) throw new HttpError(response.status, body.error || `HTTP ${response.status}`);
  return body;
}

class HttpError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}


function errorText(error: AdminError, language: Language): string {
  return typeof error === "string" ? error && copy[language][error] : error[language];
}

function requestError(value: unknown): AdminError {
  if (!(value instanceof HttpError)) return "requestError";
  // Prefer the service's known localized messages; never print arbitrary response bodies.
  const text = diagnosticText(value.message);
  const english = translateServerError(text, "en", { preserveUnknown: true });
  if (english && english !== text) return { zh: text, en: english };
  const suffix = " (HTTP " + value.status + ")";
  return { zh: copy.zh.requestError + suffix, en: copy.en.requestError + suffix };
}


function formatDate(timestamp: number, language: Language): string {
  return Number.isFinite(timestamp) ? dateFormatters[language].format(new Date(timestamp)) : "—";
}

const dateFormatters: Record<Language, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }),
  zh: new Intl.DateTimeFormat("zh-CN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
};

function formatDuration(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.round(durationMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}` : `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function prettyJson(value: unknown): string {
  try { return JSON.stringify(value, null, 2); } catch { return String(value); }
}
