import { ThemeToggle } from "../../shared/ThemeToggle.js";
import { adminMutation } from "./admin-request.js";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Icon } from "../../shared/Icon.js";
import { translateServerError } from "../../shared/errors.js";
import { AdminAvatar } from "./AdminAvatar.js";
import { AdminVideoPlayer } from "./AdminVideoPlayer.js";
import { adminPage, groupAdminJobs, filterAdminUsers, ownerLabel, type AdminOwner, type AdminUser, type JobStatusFilter } from "./admin-dashboard.js";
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
    title: "Admin", subtitle: "Manage Koma", loading: "Loading…", retry: "Try again", resetFilters: "Clear filters",
    queued: "Queued", processing: "Processing", upload: "Upload", url: "Link", demo: "Demo", wrongPassword: "Incorrect administrator password.", expired: "Your session expired. Sign in again.",
    refreshing: "Refreshing…", updated: "Updated", changes: "Unsaved changes",
    back: "Back to Koma", language: "中文", loginTitle: "Administrator sign-in", loginText: "Review jobs and accounts, or change model settings.",
    password: "Administrator password", signIn: "Sign in", signingIn: "Signing in…", disabled: "Administration is disabled",
    disabledText: "Set ADMIN_PASSWORD in the deployment environment and restart Koma. No default password is provided.",
    providers: "Model settings", providersText: "Changes only affect new jobs.",
    jobs: "Analysis jobs", jobsText: "Up to 200 recent jobs. The list refreshes every five seconds.",
    users: "Accounts", usersText: "Select a GitHub account to see its recent jobs.",
    save: "Save settings", saving: "Saving…", reset: "Use environment defaults", refresh: "Refresh", logout: "Sign out",
    asr: "Speech transcription", vision: "Vision analysis", provider: "Provider", model: "Model", baseUrl: "Base URL", apiKey: "API Key",
    keyKeep: "Leave blank to keep the configured key", keyNew: "Paste a server-side API key", configured: "Key configured", missing: "No key",
    sourceAdmin: "Managed in Koma", sourceEnvironment: "Environment defaults", failed: "Failed",
    status: "Status", created: "Created", pipeline: "Models", action: "Action", view: "Replay", details: "Details", play: "Play", collapse: "Hide player", clear: "Delete", empty: "No jobs have been recorded yet.", emptyUsers: "No GitHub accounts have signed in yet.", noMatches: "No records match these filters.",
    owner: "Owner", unclaimed: "Unclaimed / legacy", lastActive: "Last active", signedIn: "Signed in", sessionActive: "Active session", sessionIdle: "No active session", jobsCount: "Jobs", videos: "Videos", searchJobs: "Search jobs, accounts, models or errors", searchUsers: "Search accounts", allStatuses: "All", allUsers: "All accounts", filterActive: "In progress", filterDone: "Complete", filterFailed: "Failed",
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
    title: "管理后台", subtitle: "管理 Koma", loading: "正在加载…", retry: "重试", resetFilters: "清空筛选",
    queued: "排队中", processing: "处理中", upload: "上传", url: "链接", demo: "演示", wrongPassword: "管理员密码不正确。", expired: "登录已过期，请重新登录。",
    refreshing: "正在刷新…", updated: "最近更新", changes: "更改尚未保存",
    back: "返回 Koma", language: "EN", loginTitle: "管理员登录", loginText: "查看分析任务和账号，调整模型设置。",
    password: "管理员密码", signIn: "登录后台", signingIn: "正在登录…", disabled: "管理后台尚未启用",
    disabledText: "请设置服务器环境变量 ADMIN_PASSWORD，然后重启 Koma。",
    providers: "模型设置", providersText: "修改只对新任务生效。",
    jobs: "分析任务", jobsText: "最多显示最近 200 条，每 5 秒刷新。",
    users: "账号", usersText: "点选 GitHub 账号查看最近任务。",
    save: "保存设置", saving: "正在保存…", reset: "恢复服务器默认设置", refresh: "刷新", logout: "退出登录",
    asr: "语音转文字", vision: "画面分析", provider: "服务商", model: "模型", baseUrl: "接口地址", apiKey: "API 密钥",
    keyKeep: "留空保留原密钥", keyNew: "输入服务商提供的 API Key", configured: "已设置密钥", missing: "未设置密钥",
    sourceAdmin: "来自后台设置", sourceEnvironment: "来自服务器默认设置", failed: "失败任务",
    status: "状态", created: "创建时间", pipeline: "使用的模型", action: "操作", view: "回看", details: "详情", play: "播放", collapse: "收起", clear: "删除", empty: "暂无分析任务。", emptyUsers: "暂无 GitHub 登录记录。", noMatches: "没有符合当前筛选的记录。",
    owner: "所属账号", unclaimed: "未认领", lastActive: "最近活跃", signedIn: "最近登录", sessionActive: "会话有效", sessionIdle: "无有效会话", jobsCount: "任务", videos: "视频", searchJobs: "搜索任务、账号、模型或失败原因", searchUsers: "搜索账号", allStatuses: "全部", allUsers: "全部账号", filterActive: "进行中", filterDone: "已完成", filterFailed: "失败",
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

export default function AdminApp() {
  const [language, setLanguage] = useState<Language>(() => window.localStorage.getItem("koma-language") === "zh" ? "zh" : "en");
  const t = copy[language];
  const [session, setSession] = useState<AdminSession | null>(null);
  const [sessionError, setSessionError] = useState(false);
  const [sessionRetry, setSessionRetry] = useState(0);
  const [page, setPage] = useState(() => adminPage(window.location.hash));
  const [refreshing, setRefreshing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const listRequest = useRef<AbortController | null>(null);
  const detailRequest = useRef<AbortController | null>(null);
  const [password, setPassword] = useState("");
  const [settings, setSettings] = useState<ProviderSettings | null>(null);
  const loaded = settings !== null;
  const [forms, setForms] = useState<Record<StageName, ProviderForm> | null>(null);
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [jobQuery, setJobQuery] = useState("");
  const [userQuery, setUserQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<JobStatusFilter>("all");
  const [userFilter, setUserFilter] = useState<string | null>(null);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [jobDetail, setJobDetail] = useState<AdminJobDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const onHashChange = () => {
      setPage(adminPage(window.location.hash));
      setExpandedJobId(null);
      closeJobDetail();
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("koma-language", language);
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    document.title = language === "zh" ? "Koma 管理后台" : "Koma Administration";
  }, [language]);

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]);
    setSessionError(false);
    void readAdminSession(signal)
      .then((value) => { if (!controller.signal.aborted) { setSession(value); if (value.authenticated) void loadDashboard(); } })
      .catch(() => { if (!controller.signal.aborted) setSessionError(true); });
    return () => {
      controller.abort();
      listRequest.current?.abort();
      detailRequest.current?.abort();
    };
  }, [sessionRetry]);

  useEffect(() => {
    if (!session?.authenticated || !settings) return undefined;
    const timer = window.setInterval(() => { void loadJobs(); }, 5000);
    return () => window.clearInterval(timer);
  }, [session?.authenticated, settings]);

  useEffect(() => {
    if (!selectedJobId) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [selectedJobId]);

  async function loadDashboard() {
    setError(""); setRefreshing(true);
    listRequest.current?.abort();
    const request = new AbortController();
    listRequest.current = request;
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(15000)]);
    try {
      const [nextSettings, nextJobs, nextUsers] = await Promise.all([
        fetchJson<ProviderSettings>("/api/admin/settings", { signal }),
        fetchJson<{ jobs: AdminJob[] }>("/api/admin/jobs", { signal }),
        fetchJson<{ users: AdminUser[] }>("/api/admin/users", { signal })
      ]);
      if (request.signal.aborted) return;
      setSettings(nextSettings);
      setForms(formsFromSettings(nextSettings));
      setJobs(nextJobs.jobs);
      setUsers(nextUsers.users);
      setSyncError("");
    } catch (cause) {
      if (!request.signal.aborted) actionError(cause);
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
    setRefreshing(false);
    setSession(next);
    setSettings(null); setForms(null); setJobs([]); setUsers([]);
    setExpandedJobId(null); closeJobDetail();
    setSyncError(""); setError(""); setNotice("");
    setJobQuery(""); setUserQuery(""); setStatusFilter("all"); setUserFilter(null);
  }

  async function confirmSessionExpiry() {
    try {
      const next = await readAdminSession(AbortSignal.timeout(8000));
      // A malformed/transient response is not evidence of expiry.
      if (!next.authenticated) { endSession(next); setError(t.expired); }
    } catch { /* keep the current view; protected API access is still denied */ }
  }

  async function loadJobs(manual = false) {
    if (listRequest.current && !manual) return;
    listRequest.current?.abort();
    const request = new AbortController();
    listRequest.current = request;
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(15000)]);
    if (manual) setRefreshing(true);
    try {
      const [nextJobs, nextUsers] = await Promise.all([
        fetchJson<{ jobs: AdminJob[] }>("/api/admin/jobs", { signal }),
        fetchJson<{ users: AdminUser[] }>("/api/admin/users", { signal })
      ]);
      if (request.signal.aborted) return;
      setJobs(nextJobs.jobs);
      setUsers(nextUsers.users);
      setSyncError("");
      setExpandedJobId((current) => current && nextJobs.jobs.some((job) => job.id === current && job.mediaAvailable) ? current : null);
    } catch (cause) {
      if (request.signal.aborted) return;
      if (cause instanceof HttpError && cause.status === 401) void confirmSessionExpiry();
      setSyncError(messageOf(cause));
    } finally {
      if (listRequest.current === request) {
        listRequest.current = null;
        if (manual) setRefreshing(false);
      }
    }
  }

  async function login(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await fetchJson("/api/admin/login", adminMutation("POST", { password }));
      setPassword(""); setSession({ enabled: true, authenticated: true }); await loadDashboard();
    } catch (cause) { setError(cause instanceof HttpError && cause.status === 401 ? t.wrongPassword : messageOf(cause)); }
    finally { setBusy(false); }
  }

  async function logout() {
    setBusy(true);
    try {
      await fetchJson("/api/admin/session", adminMutation("DELETE"));
      endSession({ enabled: true, authenticated: false });
    } catch (cause) { actionError(cause); }
    finally { setBusy(false); }
  }

  function actionError(cause: unknown) {
    if (cause instanceof HttpError && cause.status === 401) void confirmSessionExpiry();
    setError(messageOf(cause));
  }

  async function saveProviders(event: FormEvent) {
    event.preventDefault(); if (!forms) return; setBusy(true); setError(""); setNotice("");
    try {
      const next = await fetchJson<ProviderSettings>("/api/admin/settings", adminMutation("PUT", {
        asr: stagePayload(forms.asr), vision: stagePayload(forms.vision)
      }));
      setSettings(next); setForms(formsFromSettings(next)); setNotice(t.saved);
    } catch (cause) { actionError(cause); }
    finally { setBusy(false); }
  }

  async function resetProviders() {
    if (!window.confirm(t.confirmReset)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const next = await fetchJson<ProviderSettings>("/api/admin/settings/reset", adminMutation("POST"));
      setSettings(next); setForms(formsFromSettings(next)); setNotice(t.resetDone);
    } catch (cause) { actionError(cause); }
    finally { setBusy(false); }
  }

  async function clearJob({ id, title }: AdminJob) {
    if (!window.confirm(title + "\n\n" + t.confirmDelete)) return;
    setError("");
    try {
      await fetchJson(`/api/admin/jobs/${encodeURIComponent(id)}`, adminMutation("DELETE"));
      setJobs((current) => current.filter((job) => job.id !== id));
      if (selectedJobId === id) closeJobDetail();
      if (expandedJobId === id) setExpandedJobId(null);
      void loadJobs(true);
    } catch (cause) { actionError(cause); }
  }

  async function openJobDetail(id: string) {
    detailRequest.current?.abort();
    const request = new AbortController();
    detailRequest.current = request;
    setSelectedJobId(id); setJobDetail(null); setDetailLoading(true); setDetailError("");
    try {
      const detail = await fetchJson<AdminJobDetail>(`/api/admin/jobs/${encodeURIComponent(id)}`, { signal: request.signal });
      if (!request.signal.aborted) setJobDetail(detail);
    } catch (cause) {
      if (request.signal.aborted) return;
      if (cause instanceof HttpError && cause.status === 401) void confirmSessionExpiry();
      setDetailError(messageOf(cause));
    } finally { if (!request.signal.aborted) setDetailLoading(false); }
  }

  function closeJobDetail() {
    detailRequest.current?.abort();
    detailRequest.current = null;
    setSelectedJobId(null); setJobDetail(null); setDetailError(""); setDetailLoading(false);
  }

  function selectUser(id: string) {
    setUserFilter(id);
    setJobQuery(""); setStatusFilter("all");
    window.location.hash = "admin-jobs";
  }

  function updateStage(stage: StageName, patch: Partial<ProviderForm>) {
    setNotice("");
    setForms((current) => current ? { ...current, [stage]: { ...current[stage], ...patch } } : current);
  }

  function selectProvider(stage: StageName, provider: string) {
    const saved = settings?.providers[stage];
    const preset = saved?.provider === provider ? saved : settings?.presets[stage]?.[provider] || { baseUrl: "", model: "" };
    updateStage(stage, { provider, baseUrl: preset.baseUrl, model: preset.model, apiKey: "", keyConfigured: saved?.provider === provider && saved.keyConfigured, keyHint: saved?.provider === provider ? saved.keyHint : null });
  }

  const groups = useMemo(() => groupAdminJobs(jobs, jobQuery, userFilter), [jobs, jobQuery, userFilter]);
  const visibleJobs = groups[statusFilter];
  const visibleUsers = useMemo(() => filterAdminUsers(users, userQuery), [users, userQuery]);
  const statusOptions = { all: t.allStatuses, active: t.filterActive, done: t.filterDone, failed: t.filterFailed };
  const hasFilters = Boolean(jobQuery || userFilter || statusFilter !== "all");
  const dirty = settings && forms && (["asr", "vision"] as const).some((stage) => {
    const form = forms[stage], current = settings.providers[stage];
    return form.provider !== current.provider || form.model !== current.model || form.baseUrl !== current.baseUrl || Boolean(form.apiKey.trim());
  });
  const videoLabels = { missing: t.videoMissing, loading: t.videoLoading, unsupported: t.videoUnsupported, unauthorized: t.videoUnauthorized, failed: t.videoFailed };

  if (session === null) return <div className="session-bootstrap-shell"><header className="session-bootstrap-header"><img src="/koma-family-logo-256.webp?v=4" width="36" height="36" alt="" /><strong>Koma</strong></header><main className="session-bootstrap-main" aria-busy={!sessionError}>{sessionError ? <section className="session-bootstrap-retry" role="status"><h1>{language === "zh" ? "暂时无法读取管理员会话" : "Couldn't restore administrator session"}</h1><p>{language === "zh" ? "连接可能暂时中断，请重试。" : "The connection may be temporarily unavailable. Please retry."}</p><button type="button" onClick={() => setSessionRetry(value => value + 1)}>{language === "zh" ? "重试连接" : "Retry connection"}</button></section> : <div className="session-bootstrap-status" role="status" aria-label={language === "zh" ? "正在恢复管理员会话" : "Restoring administrator session"}><span /></div>}</main></div>;

  return <div className="admin-shell">
    <header className="site-header">
      <div className="header-inner">
        <a className="admin-brand" href={language === "zh" ? "/zh/" : "/"}>
          <img src="/koma-family-logo-256.webp?v=4" alt="" width="38" height="38" decoding="async" />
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
          <img src="/koma-family-logo-256.webp?v=4" alt="" width="74" height="74" decoding="async" />
          <h1>{t.loginTitle}</h1><p>{t.loginText}</p>
          <label><strong>{t.password}</strong>
            <input name="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" autoFocus required />
          </label>
          {error && <p className="admin-error" role="alert">{translateServerError(error, language)}</p>}
          <button className="primary-button" type="submit" disabled={busy}>{busy ? t.signingIn : t.signIn}<Icon name="arrow-right" /></button>
        </form>
      </main>
      : <main className="admin-main">
        <div className="admin-heading">
          <div>
            <h1>{t[page]}{page !== "providers" && loaded && <small>{page === "jobs" ? jobs.length : users.length}</small>}</h1>
            <p>{page === "jobs" ? t.jobsText : page === "users" ? t.usersText : t.providersText}</p>
          </div>
          {page === "providers" && settings ? <div className="admin-source">
            {settings.source === "admin" ? t.sourceAdmin : t.sourceEnvironment}
            {settings.updatedAt && <small>{t.updated} · {formatDate(settings.updatedAt, language)}</small>}
          </div> : <button className="secondary-button" type="button" disabled={refreshing}
            onClick={() => void (settings ? loadJobs(true) : loadDashboard())}>
            <Icon name="refresh" size={16} />{refreshing ? t.refreshing : t.refresh}
          </button>}
        </div>
        {(error || syncError) && <div className="admin-error" role="alert">
          {translateServerError(error || syncError, language, { preserveUnknown: true })}
          {error && loaded
            ? <button type="button" className="modal-close" aria-label={t.closeDetails} onClick={() => setError("")}><Icon name="close" /></button>
            : <button type="button" className="secondary-button" onClick={() => void (loaded ? loadJobs(true) : loadDashboard())}>{t.retry}</button>}

        </div>}
        {!loaded && !error && <p role="status">{t.loading}</p>}
        {page === "providers" && settings && forms && <form className="provider-grid" onSubmit={saveProviders}>
          {(["asr", "vision"] as const).map((stage) => <ProviderEditor key={stage} stage={stage}
            title={t[stage]} value={forms[stage]} options={settings.options[stage]} t={t}
            onChange={(patch) => updateStage(stage, patch)} onSelect={(provider) => selectProvider(stage, provider)} />)}
          <div className="provider-actions">
            <button className="secondary-button" type="button" onClick={resetProviders} disabled={busy}>{t.reset}</button>
            <span role="status">{notice || (dirty ? t.changes : "")}</span>
            <button className="primary-button" type="submit" disabled={busy || !dirty}>{busy ? t.saving : t.save}</button>
          </div>
        </form>}

        {page === "users" && loaded && <section className="admin-section" aria-label={t.users}>
          <div className="admin-toolbar">
            <label className="admin-search"><Icon name="search" size={17} /><input type="search" aria-label={t.searchUsers} value={userQuery} onChange={(event) => setUserQuery(event.target.value)} placeholder={t.searchUsers} /></label>
          </div>
          <div className="job-table-wrap"><table className="job-table user-table">
            <thead><tr><th>{t.owner}</th><th>{t.jobsCount}</th><th>{t.lastActive}</th><th>{t.status}</th></tr></thead>
            <tbody>{visibleUsers.map((user) => <tr key={user.id} onClick={() => selectUser(user.id)}>
              <td><button className="admin-user-cell" type="button" onClick={(event) => { event.stopPropagation(); selectUser(user.id); }}>
                <AdminAvatar owner={user} /><span><strong>{ownerLabel(user, user.login)}</strong><small>@{user.login} · {user.id}</small></span>
              </button></td>
              <td data-label={t.jobsCount}><span className="job-date">{user.jobCount}<small>{user.videoCount} {t.videos} · {user.failedJobCount} {t.failed}</small></span></td>
              <td data-label={t.lastActive}><span className="job-date">{formatDate(user.lastActiveAt, language)}<small>{t.signedIn} {formatDate(user.updatedAt, language)}</small></span></td>
              <td><span className={`session-pill ${user.hasActiveSession ? "online" : ""}`}>{user.hasActiveSession ? t.sessionActive : t.sessionIdle}</span><Icon name="chevron-right" size={16} /></td>
            </tr>)}
            {!visibleUsers.length && <tr><td className="empty-cell" colSpan={4}>{users.length ? t.noMatches : t.emptyUsers}
              {userQuery && <button type="button" className="secondary-button" onClick={() => setUserQuery("")}>{t.resetFilters}</button>}
            </td></tr>}</tbody>
          </table></div>
        </section>}

        {page === "jobs" && loaded && <section className="admin-section" aria-label={t.jobs}>
          <div className="admin-toolbar">
            <div className="admin-filters" role="group" aria-label={t.status}>
              {(Object.keys(statusOptions) as JobStatusFilter[]).map((status) =>
                <button key={status} type="button" aria-pressed={status === statusFilter} onClick={() => setStatusFilter(status)}>
                  {statusOptions[status]} <span>{groups[status].length}</span>
                </button>)}
            </div>
            <label className="admin-search"><Icon name="search" size={17} />
              <input type="search" aria-label={t.searchJobs} value={jobQuery} onChange={(event) => setJobQuery(event.target.value)} placeholder={t.searchJobs} />
            </label>
            <select value={userFilter || ""} onChange={(event) => setUserFilter(event.target.value || null)} aria-label={t.owner}>
              <option value="">{t.allUsers}</option><option value="unowned">{t.unclaimed}</option>
              {users.map((user) => <option value={user.id} key={user.id}>{ownerLabel(user, user.login)}</option>)}
            </select>
          </div>
          <div className="job-table-wrap"><table className="job-table admin-job-table">
            <thead><tr><th>{t.video}</th><th>{t.owner}</th><th>{t.created}</th><th>{t.pipeline}</th><th>{t.action}</th></tr></thead>
            <tbody>{visibleJobs.map((job) => <AdminJobRows key={job.id} job={job} language={language} t={t} videoLabels={videoLabels}
              expanded={expandedJobId === job.id} onTogglePlay={() => setExpandedJobId((current) => current === job.id ? null : job.id)}
              onDetails={() => void openJobDetail(job.id)} onDelete={() => void clearJob(job)} />)}
              {!visibleJobs.length && <tr><td className="empty-cell" colSpan={5}>{hasFilters ? t.noMatches : t.empty}
                {hasFilters && <button type="button" className="secondary-button" onClick={() => {
                  setUserFilter(null); setJobQuery(""); setStatusFilter("all");
                }}>{t.resetFilters}</button>}
              </td></tr>}
            </tbody>
          </table></div>
        </section>}
      </main>}
    {session.authenticated && selectedJobId && <JobDetailModal detail={jobDetail} loading={detailLoading} error={detailError} language={language}
      t={t} jobId={selectedJobId} videoLabels={videoLabels} onClose={closeJobDetail} />}
  </div>;
}

function statusLabel(status: string, t: typeof copy.en | typeof copy.zh) {
  switch (status) {
    case "queued": return t.queued;
    case "processing": return t.processing;
    case "done": return t.filterDone;
    case "failed": return t.filterFailed;
    default: return status;
  }
}

function AdminJobRows({ job, language, t, videoLabels, expanded, onTogglePlay, onDetails, onDelete }: { job: AdminJob; language: Language; t: typeof copy.en | typeof copy.zh; videoLabels: { missing: string; loading: string; unsupported: string; unauthorized: string; failed: string }; expanded: boolean; onTogglePlay: () => void; onDetails: () => void; onDelete: () => void }) {
  return <>
    <tr className={expanded ? "admin-job-expanded" : undefined}>
      <td><div className="job-title"><StatusDot status={job.status} /><span>
        <strong>{job.title}</strong>
        <small>{statusLabel(job.status, t)} · {job.percent}% · {t[job.source]}{job.durationMs ? ` · ${formatDuration(job.durationMs)}` : ""}</small>
        {job.error && <small className="failure">{translateServerError(job.error, language, { preserveUnknown: true })}</small>}
      </span></div></td>
      <td data-label={t.owner}><span className="admin-owner-cell"><AdminAvatar owner={job.owner} size={28} fallback={t.unclaimed} /><span><strong>{ownerLabel(job.owner, t.unclaimed)}</strong><small>{job.owner ? `@${job.owner.login}` : job.id}</small></span></span></td>
      <td data-label={t.created}><span className="job-date">{formatDate(job.createdAt, language)}<small>{job.mediaAvailable ? (job.inputMimeType || "video") : t.videoMissing}</small></span></td>
      <td data-label={t.pipeline}><span className="job-pipeline">{job.asrProvider} <Icon name="arrow-right" size={13} /> {job.visionProvider}<small>{job.visionModel || t.demo}</small></span></td>
      <td><span className="job-actions"><button className="secondary-button" type="button" onClick={onTogglePlay} disabled={!job.mediaAvailable} aria-expanded={expanded} title={job.mediaAvailable ? t.playVideo : t.playUnavailable}>{expanded ? t.collapse : t.play}</button><button className="secondary-button" type="button" onClick={onDetails}>{t.details}</button><a className="secondary-button" href={`/jobs/${job.id}`} target="_blank" rel="noreferrer">{t.view}</a><button className="danger-button" type="button" onClick={onDelete}>{t.clear}</button></span></td>
    </tr>
    {expanded && <tr className="admin-job-player-row"><td colSpan={5}><div className="admin-inline-player"><AdminVideoPlayer language={language} jobId={job.id} mediaAvailable={job.mediaAvailable} mimeType={job.inputMimeType} videoUrl={job.videoUrl} labels={videoLabels} /></div></td></tr>}
  </>;
}

function JobDetailModal({ detail, loading, error, language, t, jobId, videoLabels, onClose }: { detail: AdminJobDetail | null; loading: boolean; error: string; language: Language; t: typeof copy.en | typeof copy.zh; jobId: string; videoLabels: { missing: string; loading: string; unsupported: string; unauthorized: string; failed: string }; onClose: () => void }) {
  const spec = detail?.analysisSpec || {};
  const custom = Boolean(spec.instruction || spec.outputSchema !== undefined || spec.artifactFormats?.length);
  const result = detail?.result;
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} className="admin-detail-backdrop" aria-labelledby="job-detail-title" onCancel={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <article className="job-detail-modal">
      <header className="job-detail-header">
        <div><span>{t.jobDetails}</span><h2 id="job-detail-title">{detail?.title || jobId}</h2><p>{detail?.id || jobId}</p></div>
        <div className="job-detail-header-actions">{detail && <a className="secondary-button" href={`/jobs/${detail.id}`} target="_blank" rel="noreferrer">{t.fullReplay}</a>}<button className="modal-close" type="button" onClick={onClose} aria-label={t.closeDetails}><Icon name="close" size={18} /></button></div>
      </header>
      <div className="job-detail-body">
        {loading ? <div className="job-detail-loading"><div className="admin-loader" /><p>{t.loadingDetails}</p></div>
          : error ? <p className="admin-error job-detail-error" role="alert">{translateServerError(error, language, { preserveUnknown: true })}</p>
          : detail && <>
            <div className="admin-player-owner"><AdminAvatar owner={detail.owner} fallback={t.unclaimed} /><span><strong>{ownerLabel(detail.owner, t.unclaimed)}</strong><small>{detail.owner ? `@${detail.owner.login}` : t.unclaimed}</small></span></div>
            <AdminVideoPlayer language={language} jobId={detail.id} mediaAvailable={detail.mediaAvailable} mimeType={detail.inputMimeType} videoUrl={detail.videoUrl} labels={videoLabels} />
            <div className="job-detail-meta">
              <DetailMetric label={t.status} value={`${statusLabel(detail.status, t)} · ${detail.progress.percent}%`} />
              <DetailMetric label={t.source} value={t[detail.source]} />
              <DetailMetric label={t.outputLanguage} value={detail.language === "zh" ? "中文" : "English"} />
              <DetailMetric label={t.created} value={formatDate(detail.createdAt, language)} />
              <DetailMetric label={t.completed} value={detail.completedAt ? formatDate(detail.completedAt, language) : "—"} />
              <DetailMetric label={t.duration} value={result ? formatDuration(result.durationMs) : "—"} />
              <DetailMetric label={t.fileSize} value={detail.sizeBytes != null ? formatBytes(detail.sizeBytes) : "—"} />
              <DetailMetric label={t.mimeType} value={detail.inputMimeType || "—"} />
            </div>

            <section className="job-detail-section">
              <div className="job-detail-section-head"><div><h3>{t.requestConfig}</h3><p>{t.requestConfigText}</p></div><strong className={custom ? "custom" : ""}>{custom ? t.customAnalysis : t.defaultAnalysis}</strong></div>
              {!custom && <p className="job-detail-default">{t.defaultAnalysisText}</p>}
              {spec.instruction && <DetailBlock label={t.instruction}><p className="job-detail-instruction">{spec.instruction}</p></DetailBlock>}
              {spec.outputSchema !== undefined && <DetailBlock label={t.outputShape}><pre>{prettyJson(spec.outputSchema)}</pre></DetailBlock>}
              <DetailBlock label={t.outputFiles}>{spec.artifactFormats?.length ? <div className="job-detail-chips">{spec.artifactFormats.map((format) => <span key={format}>{format}</span>)}</div> : <p className="job-detail-muted">{t.noOutputFiles}</p>}</DetailBlock>
            </section>

            <section className="job-detail-section">
              <div className="job-detail-section-head"><div><h3>{t.providerSnapshot}</h3><p>{t.providerSnapshotText}</p></div></div>
              <div className="job-provider-snapshot"><ProviderSnapshot label={t.asr} value={detail.providers.asr} /><ProviderSnapshot label={t.vision} value={detail.providers.vision} /></div>
            </section>

            <section className="job-detail-section">
              <div className="job-detail-section-head"><div><h3>{t.result}</h3><p>{detail.progress.detail}</p></div><StatusDot status={detail.status} /></div>
              {result ? <>
                <p className="job-result-summary">{result.summary}</p>
                <div className="job-result-stats"><DetailMetric label={t.chapters} value={result.chapters?.length || 0} /><DetailMetric label={t.subtitles} value={result.transcript?.length || 0} /><DetailMetric label={t.frames} value={result.frames?.length || 0} /><DetailMetric label={t.tags} value={result.tags?.length || 0} /></div>
                {Object.prototype.hasOwnProperty.call(result, "extractedData") && <DetailBlock label={t.requestedData}><pre>{prettyJson(result.extractedData)}</pre></DetailBlock>}
                {result.artifacts?.length ? <DetailBlock label={t.generatedFiles}><div className="job-artifact-list">{result.artifacts.map((artifact) => artifact.downloadUrl ? <a key={artifact.id} href={artifact.downloadUrl}><span><strong>{artifact.name}</strong><small>{artifact.format.toUpperCase()} · {formatBytes(artifact.sizeBytes)}</small></span><Icon name="download" size={18} /></a> : <span key={artifact.id}>{artifact.name}</span>)}</div></DetailBlock> : null}
                <details className="job-result-json"><summary>{t.resultJson}</summary><pre>{prettyJson(result)}</pre></details>
              </> : <div className={`job-result-empty ${detail.status === "failed" ? "failed" : ""}`}><strong>{detail.error ? translateServerError(detail.error, language, { preserveUnknown: true }) : detail.progress.detail || t.resultPending}</strong></div>}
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

function ProviderEditor({ stage, title, value, options, t, onChange, onSelect }: { stage: StageName; title: string; value: ProviderForm; options: readonly string[]; t: typeof copy.en | typeof copy.zh; onChange: (patch: Partial<ProviderForm>) => void; onSelect: (provider: string) => void }) {
  const mock = value.provider === "mock";
  return <fieldset className="provider-card">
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
  return <i className={`status-dot ${status}`} aria-label={status} />;
}

function formsFromSettings(settings: ProviderSettings): Record<StageName, ProviderForm> {
  return { asr: { ...settings.providers.asr, apiKey: "" }, vision: { ...settings.providers.vision, apiKey: "" } };
}

function stagePayload(value: ProviderForm) {
  return { provider: value.provider, model: value.model, baseUrl: value.baseUrl, ...(value.apiKey.trim() ? { apiKey: value.apiKey.trim() } : {}) };
}

async function readAdminSession(signal: AbortSignal): Promise<AdminSession> {
  const session = await fetchJson<AdminSession>("/api/admin/session", { signal });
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

function messageOf(value: unknown): string {
  return value instanceof Error ? value.message : String(value);
}

function formatDate(timestamp: number, language: Language): string {
  return dateFormatters[language].format(new Date(timestamp));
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
