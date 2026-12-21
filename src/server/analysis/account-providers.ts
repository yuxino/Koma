import { lookup } from "node:dns/promises";
import {
  asrProviderModels,
  asrProviderPresets,
  visionProviderModels,
  visionProviderPresets,
  type AsrProvider,
  type VisionProvider
} from "../config/config.js";
import { detectProviderFromApiKey, providerSupportsAsr } from "../config/provider-detect.js";
import {
  getRuntimeProviders,
  isPrivateProviderHost,
  normalizeStage,
  providerCatalog,
  type RuntimeProvider,
  type RuntimeProviders
} from "./provider-runtime.js";
import { scrubSecrets } from "./secret-scrub.js";

export { scrubSecrets };

export interface ByokRequestInput {
  apiKey?: unknown;
  provider?: unknown;
  visionModel?: unknown;
  asrModel?: unknown;
  asrProvider?: unknown;
  asrApiKey?: unknown;
  baseUrl?: unknown;
  model?: unknown;
}

export function getPublicProviderCatalog() {
  const defaults = getRuntimeProviders();
  return {
    defaults: {
      asr: { provider: defaults.asr.provider, model: defaults.asr.model },
      vision: { provider: defaults.vision.provider, model: defaults.vision.model }
    },
    site: {
      asr: { provider: defaults.asr.provider, model: defaults.asr.model, configured: defaults.asr.provider !== "mock" && Boolean(defaults.asr.apiKey) },
      vision: { provider: defaults.vision.provider, model: defaults.vision.model, configured: defaults.vision.provider !== "mock" && Boolean(defaults.vision.apiKey) }
    },
    models: {
      asr: asrProviderModels,
      vision: visionProviderModels
    },
    ...providerCatalog()
  };
}

/** Build in-memory providers for one request. User keys are never written to disk. */
export async function resolveProvidersFromByok(input: unknown, resolveHost: typeof lookup = lookup): Promise<RuntimeProviders> {
  const defaults = getRuntimeProviders();
  if (input === undefined || input === null || input === "") return defaults;
  const byok = parseByokInput(input);
  if (!byok.apiKey) return defaults;

  const detected = detectProviderFromApiKey(byok.apiKey);
  const provider = (byok.provider || detected.provider || "") as VisionProvider | "";
  if (!provider) {
    throw new Error(detected.ambiguous
      ? "这个 API Key 可能属于 OpenAI、DeepSeek 或通义千问，请选择对应服务商。"
      : "无法识别这个 API Key，请选择服务商，或在高级设置里填写自定义接口。");
  }
  if (detected.provider && byok.provider && detected.provider !== byok.provider && !detected.ambiguous) {
    throw new Error(`这个 API Key 看起来属于 ${detected.provider}，与所选服务商不一致。`);
  }

  const visionPreset = provider === "openai-compatible" || provider === "mock" ? undefined : visionProviderPresets[provider];
  if (provider === "openai-compatible" && !byok.baseUrl) throw new Error("自定义接口需要填写 Base URL。");

  const vision = normalizeStage("vision", {
    provider,
    apiKey: byok.apiKey,
    baseUrl: byok.baseUrl || visionPreset?.baseUrl,
    model: byok.model || byok.visionModel || visionPreset?.model
  }, emptyStage("vision"), { allowEnvironmentKey: false, publicBaseUrl: true });
  if (vision.provider !== "mock") await assertPublicProviderUrl(vision.baseUrl, resolveHost);

  let asr = defaults.asr;
  const asrProvider = (byok.asrProvider || (providerSupportsAsr(provider) ? provider : "")) as AsrProvider | "";
  if (asrProvider) {
    const asrPreset = asrProvider === "openai-compatible" || asrProvider === "mock" ? undefined : asrProviderPresets[asrProvider];
    asr = normalizeStage("asr", {
      provider: asrProvider,
      apiKey: byok.asrApiKey || (asrProvider === provider ? byok.apiKey : ""),
      model: byok.asrModel || asrPreset?.model,
      baseUrl: asrPreset?.baseUrl
    }, emptyStage("asr"), { allowEnvironmentKey: false, publicBaseUrl: true });
    if (asr.provider !== "mock") await assertPublicProviderUrl(asr.baseUrl, resolveHost);
  }

  return { asr, vision };
}

export async function assertPublicProviderUrl(value: string, resolveHost: typeof lookup = lookup): Promise<void> {
  const parsed = new URL(value);
  if (isPrivateProviderHost(parsed.hostname)) throw new Error("不支持访问本机或内网地址。");
  let records: Array<{ address: string }>;
  try {
    records = await resolveHost(parsed.hostname, { all: true });
  } catch {
    throw new Error("自定义模型的 Base URL 无法解析。");
  }
  if (!records.length || records.some((record) => isPrivateProviderHost(record.address))) {
    throw new Error("不支持访问本机或内网地址。");
  }
}

function parseByokInput(input: unknown): Required<{ [K in keyof ByokRequestInput]: string }> {
  const value = typeof input === "string" ? parseJson(input) : input;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("自定义模型配置无效。");
  const record = value as ByokRequestInput;
  return {
    apiKey: optionalString(record.apiKey, "API Key", 2048),
    provider: optionalString(record.provider, "Provider", 64).toLowerCase(),
    visionModel: optionalString(record.visionModel, "模型", 300),
    asrModel: optionalString(record.asrModel, "模型", 300),
    asrProvider: optionalString(record.asrProvider, "ASR Provider", 64).toLowerCase(),
    asrApiKey: optionalString(record.asrApiKey, "API Key", 2048),
    baseUrl: optionalString(record.baseUrl, "Base URL", 1000),
    model: optionalString(record.model, "模型", 300)
  };
}

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    throw new Error("自定义模型配置无效。");
  }
}

function emptyStage(stage: "asr"): RuntimeProvider<AsrProvider>;
function emptyStage(stage: "vision"): RuntimeProvider<VisionProvider>;
function emptyStage(stage: "asr" | "vision"): RuntimeProvider<AsrProvider | VisionProvider> {
  return { provider: "mock", apiKey: "", baseUrl: "", model: "" };
}

function optionalString(value: unknown, label: string, maxLength: number): string {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") throw new Error(`${label} 必须是字符串。`);
  const result = value.trim();
  if (result.length > maxLength) throw new Error(`${label} 过长。`);
  return result;
}
