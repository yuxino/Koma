import { useEffect, useMemo, useState, type FormEvent } from "react";
import { detectProviderFromApiKey, providerSupportsAsr } from "../../../server/config/provider-detect.js";
import { translateServerError } from "../../shared/errors.js";
import {
  clearByokConfig,
  createEmptyByokConfig,
  loadByokConfig,
  saveByokConfig,
  type ByokConfig
} from "./byok-config.js";

const SOURCE_URL = "https://github.com/yuxino/Koma";

interface ProviderCatalog {
  site: { asr: { provider: string; model: string; configured: boolean }; vision: { provider: string; model: string; configured: boolean } };
  options: { asr: readonly string[]; vision: readonly string[] };
  presets: { asr: Record<string, { baseUrl: string; model: string }>; vision: Record<string, { baseUrl: string; model: string }> };
  models: { asr: Record<string, readonly string[]>; vision: Record<string, readonly string[]> };
}

// A partial or outdated catalog must not take down the entire workspace.
export function isProviderCatalog(value: unknown): value is ProviderCatalog {
  if (!value || typeof value !== "object") return false;
  const catalog = value as Partial<ProviderCatalog>;
  const strings = (items: unknown) => Array.isArray(items) && items.every(item => typeof item === "string");
  return (["asr", "vision"] as const).every(stage => {
    const site = catalog.site?.[stage];
    const presets = catalog.presets?.[stage];
    const models = catalog.models?.[stage];
    return typeof site?.provider === "string" && typeof site.model === "string" && typeof site.configured === "boolean"
      && strings(catalog.options?.[stage])
      && Boolean(presets && typeof presets === "object" && !Array.isArray(presets)
        && Object.values(presets).every(item => typeof item?.model === "string" && typeof item.baseUrl === "string"))
      && Boolean(models && typeof models === "object" && !Array.isArray(models) && Object.values(models).every(strings));
  });
}

const copy = {
  zh: {
    title: "我的模型",
    intro: "粘贴 API Key 即可用自己的模型分析视频。常见服务商会自动识别，不必填写接口地址。",
    privacy: "API Key 只保存在你的浏览器里，不会写入服务器或日志。开始分析、生成 JSON 或重试时，才会随这次请求发送，用于调用你的模型。",
    inspect: "查看开源代码",
    current: "当前使用",
    siteDefault: "站点默认",
    yours: "我的 Key",
    apiKey: "API Key",
    apiKeyPlaceholder: "粘贴 OpenAI、Claude、Gemini 等 Key",
    detected: "已识别",
    chooseProvider: "请选择服务商",
    ambiguous: "这个 Key 可能属于多家服务商，请选择一家。",
    unknown: "无法自动识别，请选择服务商。",
    visionModel: "视觉模型",
    asrNote: "这个 Key 也会用于听写。",
    asrFallback: "这个服务商不提供听写，字幕会继续使用站点默认听写。",
    save: "保存并使用我的模型",
    saving: "正在保存…",
    reset: "恢复站点默认",
    saved: "已保存在此浏览器。之后的分析会使用你的模型。",
    resetDone: "已恢复站点默认模型。",
    advanced: "自定义 / 高级",
    customProvider: "服务商",
    customBaseUrl: "自定义 Base URL",
    customHint: "只有自定义 OpenAI 兼容接口才需要填写。常见服务商留空即可。",
    asrProvider: "听写服务商",
    asrModel: "听写模型",
    asrKey: "听写 API Key（可选）",
    keyHint: "已保存在此浏览器",
    loadFailed: "暂时无法读取模型设置。",
    saveFailed: "无法把 Key 保存在此浏览器。",
    needKey: "请先粘贴 API Key。"
  },
  en: {
    title: "My models",
    intro: "Paste an API key to analyze videos with your own model. Common providers are detected automatically, and no base URL is required.",
    privacy: "Your API key stays in this browser. It is not stored on the server or written to logs. It is sent only with an analysis, JSON generation, or retry request so Koma can call your model.",
    inspect: "Inspect the source",
    current: "Currently using",
    siteDefault: "Site default",
    yours: "Your key",
    apiKey: "API Key",
    apiKeyPlaceholder: "Paste an OpenAI, Claude, Gemini, or similar key",
    detected: "Detected",
    chooseProvider: "Choose a provider",
    ambiguous: "This key could belong to more than one provider. Choose one.",
    unknown: "This key could not be detected. Choose a provider.",
    visionModel: "Vision model",
    asrNote: "This key will also be used for transcription.",
    asrFallback: "This provider does not transcribe audio, so subtitles will keep using the site default.",
    save: "Save and use my model",
    saving: "Saving…",
    reset: "Use site default",
    saved: "Saved in this browser. Future analyses will use your model.",
    resetDone: "Site default models restored.",
    advanced: "Custom / Advanced",
    customProvider: "Provider",
    customBaseUrl: "Custom base URL",
    customHint: "Only needed for a custom OpenAI-compatible endpoint. Leave this empty for common providers.",
    asrProvider: "Transcription provider",
    asrModel: "Transcription model",
    asrKey: "Transcription API key (optional)",
    keyHint: "Saved in this browser",
    loadFailed: "Could not load model settings.",
    saveFailed: "Could not save the key in this browser.",
    needKey: "Paste an API key first."
  }
} as const;

export function UserProviders({ language, accountId, onUnauthorized }: { language: "zh" | "en"; accountId: string; onUnauthorized: () => void }) {
  const t = copy[language];
  const [settings, setSettings] = useState<ProviderCatalog | null>(null);
  const [saved, setSaved] = useState<ByokConfig>(createEmptyByokConfig);
  const [apiKey, setApiKey] = useState("");
  const [provider, setProvider] = useState("");
  const [visionModel, setVisionModel] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [model, setModel] = useState("");
  const [asrProvider, setAsrProvider] = useState("");
  const [asrModel, setAsrModel] = useState("");
  const [asrApiKey, setAsrApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const local = loadByokConfig(window.localStorage, accountId);
    setSaved(local);
    setApiKey(local.apiKey);
    setProvider(local.provider);
    setVisionModel(local.visionModel);
    setBaseUrl(local.baseUrl);
    setModel(local.model);
    setAsrProvider(local.asrProvider);
    setAsrModel(local.asrModel);
    setAsrApiKey(local.asrApiKey);
  }, [accountId]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/my/providers", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) { onUnauthorized(); return null; }
        if (!response.ok) throw new Error(t.loadFailed);
        const catalog: unknown = await response.json();
        if (!isProviderCatalog(catalog)) throw new Error(t.loadFailed);
        if (!controller.signal.aborted) setSettings(catalog);
      })
      .catch(() => { if (!controller.signal.aborted) setError(t.loadFailed); });
    return () => controller.abort();
  }, [onUnauthorized, t.loadFailed]);

  const detection = useMemo(() => detectProviderFromApiKey(apiKey), [apiKey]);
  const selectedProvider = provider || detection.provider || "";
  const visionModels = selectedProvider ? settings?.models.vision[selectedProvider] || [] : [];
  const selectedVisionModel = visionModel || model || settings?.presets.vision[selectedProvider]?.model || "";
  const asrReady = providerSupportsAsr(selectedProvider);
  const usingOwnKey = Boolean(saved.apiKey);
  const currentProvider = usingOwnKey ? (saved.provider || detectProviderFromApiKey(saved.apiKey).provider || settings?.site.vision.provider || "") : (settings?.site.vision.provider || "");
  const currentModel = usingOwnKey ? (saved.visionModel || saved.model || settings?.presets.vision[currentProvider]?.model || "") : (settings?.site.vision.model || "");

  function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      if (!apiKey.trim()) throw new Error(t.needKey);
      if (!selectedProvider) throw new Error(detection.ambiguous ? t.ambiguous : t.unknown);
      const next: ByokConfig = {
        version: 1,
        apiKey: apiKey.trim(),
        provider: selectedProvider,
        visionModel: selectedVisionModel,
        baseUrl: selectedProvider === "openai-compatible" ? baseUrl.trim() : "",
        model: selectedProvider === "openai-compatible" ? selectedVisionModel : "",
        asrProvider,
        asrModel,
        asrApiKey: asrApiKey.trim()
      };
      if (!saveByokConfig(window.localStorage, accountId, next)) throw new Error(t.saveFailed);
      setSaved(next);
      setNotice(t.saved);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(message === t.needKey || message === t.ambiguous || message === t.unknown || message === t.saveFailed ? message : translateServerError(message, language) || message);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setBusy(true); setError(""); setNotice("");
    clearByokConfig(window.localStorage, accountId);
    const empty = createEmptyByokConfig();
    setSaved(empty);
    setApiKey(""); setProvider(""); setVisionModel(""); setBaseUrl(""); setModel(""); setAsrProvider(""); setAsrModel(""); setAsrApiKey("");
    setNotice(t.resetDone);
    setBusy(false);
  }

  return <section className="user-providers">
    <header>
      <h1>{t.title}</h1>
      <p>{t.intro}</p>
    </header>
    {settings && <p className="user-providers-current">{t.current}{language === "zh" ? "：" : ": "}{usingOwnKey ? t.yours : t.siteDefault} · {currentProvider}{currentModel ? ` · ${currentModel}` : ""}{usingOwnKey ? ` · ${t.keyHint}` : ""}</p>}
    <form onSubmit={save}>
      <label>
        <span>{t.apiKey}</span>
        <input type="password" autoComplete="off" value={apiKey} onChange={(event) => { setApiKey(event.target.value); setNotice(""); }} placeholder={t.apiKeyPlaceholder} />
      </label>
      <p className="user-providers-privacy">{t.privacy} <a href={SOURCE_URL} target="_blank" rel="noreferrer">{t.inspect}</a></p>
      {apiKey.trim() && detection.provider && !provider && <p className="user-providers-detected">{t.detected} {detection.provider}</p>}
      {(detection.ambiguous || (!detection.provider && apiKey.trim()) || (provider && provider !== detection.provider)) && <label>
        <span>{t.chooseProvider}</span>
        <select value={selectedProvider} onChange={(event) => { setProvider(event.target.value); setVisionModel(""); }}>
          <option value="">{t.chooseProvider}</option>
          {(settings?.options.vision || []).filter((item) => item !== "mock").map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>}
      {detection.ambiguous && !provider && error !== t.ambiguous && <p className="user-providers-hint">{t.ambiguous}</p>}
      {selectedProvider && visionModels.length > 0 && <label>
        <span>{t.visionModel}</span>
        <select value={selectedVisionModel} onChange={(event) => setVisionModel(event.target.value)}>
          {visionModels.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>}
      {selectedProvider && <p className="user-providers-hint">{asrReady ? t.asrNote : t.asrFallback}</p>}
      <details className="user-providers-advanced">
        <summary>{t.advanced}</summary>
        <label>
          <span>{t.customProvider}</span>
          <select value={selectedProvider} onChange={(event) => { setProvider(event.target.value); setVisionModel(""); }}>
            <option value="">{t.chooseProvider}</option>
            {(settings?.options.vision || []).filter((item) => item !== "mock").map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        {selectedProvider === "openai-compatible" && <>
          <label>
            <span>{t.customBaseUrl}</span>
            <input type="url" value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} placeholder="https://example.com/v1" />
          </label>
          <label>
            <span>{t.visionModel}</span>
            <input value={selectedVisionModel} onChange={(event) => { setVisionModel(event.target.value); setModel(event.target.value); }} />
          </label>
          <p className="user-providers-hint">{t.customHint}</p>
        </>}
        <label>
          <span>{t.asrProvider}</span>
          <select value={asrProvider} onChange={(event) => { setAsrProvider(event.target.value); setAsrModel(""); }}>
            <option value="">{language === "zh" ? "跟随上面的 Key 或站点默认" : "Follow the key above or the site default"}</option>
            {(settings?.options.asr || []).filter((item) => item !== "mock").map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        {asrProvider && asrProvider !== "openai-compatible" && <label>
          <span>{t.asrModel}</span>
          <select value={asrModel || settings?.presets.asr[asrProvider]?.model || ""} onChange={(event) => setAsrModel(event.target.value)}>
            {(settings?.models.asr[asrProvider] || []).map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>}
        {asrProvider && <label>
          <span>{t.asrKey}</span>
          <input type="password" autoComplete="off" value={asrApiKey} onChange={(event) => setAsrApiKey(event.target.value)} />
        </label>}
      </details>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="user-providers-notice" role="status">{notice}</p>}
      <div className="user-providers-actions">
        <button className="primary-button" type="submit" disabled={busy}>{busy ? t.saving : t.save}</button>
        <button className="secondary-button" type="button" disabled={busy} onClick={reset}>{t.reset}</button>
      </div>
    </form>
  </section>;
}
