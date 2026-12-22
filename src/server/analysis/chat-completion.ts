import { config } from "../config/config.js";
import type { RuntimeProvider } from "./provider-runtime.js";

export type ChatCompletionUserContent = string | readonly Record<string, unknown>[];
export type ChatCompletionContent = string | unknown[];

export interface ChatCompletionRequest {
  provider: RuntimeProvider<string>;
  userContent: ChatCompletionUserContent;
  temperature: number;
  maxTokens: number;
  signal?: AbortSignal;
}

export interface ChatCompletionBody {
  model: string;
  messages: Array<{ role: "user"; content: ChatCompletionUserContent }>;
  temperature?: number;
  max_tokens?: number;
  max_completion_tokens?: number;
  reasoning_effort?: "none";
  enable_thinking?: boolean;
  thinking?: { type: "disabled" };
}

export class ChatCompletionUpstreamError extends Error {
  readonly upstreamStatus: number;

  constructor(message: string, upstreamStatus: number) {
    super(message);
    this.name = "ChatCompletionUpstreamError";
    this.upstreamStatus = upstreamStatus;
  }
}

/** Build a provider-safe Chat Completions payload without leaking secrets. */
export function buildChatCompletionBody({
  provider,
  userContent,
  temperature,
  maxTokens
}: Pick<ChatCompletionRequest, "provider" | "userContent" | "temperature" | "maxTokens">): ChatCompletionBody {
  const model = provider.model.trim();
  const body: ChatCompletionBody = {
    model,
    messages: [{ role: "user", content: userContent }]
  };
  const disableOpenAIReasoning = supportsOpenAIReasoningNone(model);

  const outputLimit = provider.provider === "anthropic" || model.startsWith("claude-")
    ? Math.max(maxTokens, 8000)
    : maxTokens;
  if (usesMaxCompletionTokens(provider, model)) body.max_completion_tokens = outputLimit;
  else body.max_tokens = outputLimit;

  if (disableOpenAIReasoning) body.reasoning_effort = "none";
  if (!shouldOmitTemperature(provider, model, disableOpenAIReasoning)) body.temperature = temperature;
  if (shouldDisableDashScopeThinking(provider, model)) body.enable_thinking = false;
  if (shouldDisableDeepSeekThinking(provider, model)) body.thinking = { type: "disabled" };
  return body;
}

/** Send one OpenAI-compatible chat completion without exposing provider secrets. */
export async function requestChatCompletion({
  provider,
  userContent,
  temperature,
  maxTokens,
  signal
}: ChatCompletionRequest): Promise<ChatCompletionContent> {
  const timeoutSignal = AbortSignal.timeout(config.aiTimeoutMs);
  const requestSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
  const response = await fetch(chatCompletionUrl(provider.baseUrl), {
    method: "POST",
    redirect: "error",
    headers: {
      Authorization: `Bearer ${provider.apiKey}`,
      "content-type": "application/json",
      ...(provider.provider === "openrouter"
        ? { "HTTP-Referer": "https://github.com/yuxino/Koma", "X-Title": "Koma" }
        : {})
    },
    body: JSON.stringify(buildChatCompletionBody({ provider, userContent, temperature, maxTokens })),
    signal: requestSignal
  });
  const body = await response.json().catch(() => ({})) as ChatCompletionResponse;
  if (!response.ok) {
    throw new ChatCompletionUpstreamError(
      sanitizedUpstreamMessage(response.status, body, provider.apiKey),
      response.status
    );
  }
  const content = body.choices?.[0]?.message?.content;
  return typeof content === "string" || Array.isArray(content) ? content : "";
}

interface ChatCompletionResponse {
  error?: { message?: unknown };
  message?: unknown;
  choices?: Array<{ message?: { content?: unknown } }>;
}

function chatCompletionUrl(baseUrl: string): string {
  return `${baseUrl.trim().replace(/\/+$/, "")}/chat/completions`;
}

function usesMaxCompletionTokens(provider: RuntimeProvider<string>, model: string): boolean {
  return isOpenAINativeEndpoint(provider) || isOpenAIReasoningModel(model);
}

function isOpenAINativeEndpoint(provider: RuntimeProvider<string>): boolean {
  if (provider.provider === "openai") return true;
  try {
    return new URL(provider.baseUrl).hostname === "api.openai.com";
  } catch {
    return false;
  }
}

function isOpenAIReasoningModel(model: string): boolean {
  return /^(?:o[1-9]|gpt-5|gpt-6)/i.test(model);
}

function supportsOpenAIReasoningNone(model: string): boolean {
  return /^(?:gpt-6-luna|gpt-6-sol|gpt-6\.1-terra)(?:-|$)/i.test(model);
}

function shouldOmitTemperature(provider: RuntimeProvider<string>, model: string, reasoningDisabled: boolean): boolean {
  if (isOpenAIReasoningModel(model) && !reasoningDisabled) return true;
  if (provider.provider === "anthropic" || model.toLowerCase().startsWith("claude-")) return true;
  if (provider.provider === "xai" || /^grok-4/i.test(model)) return true;
  return isGeminiSamplingDeprecated(provider, model);
}

function shouldDisableDeepSeekThinking(provider: RuntimeProvider<string>, model: string): boolean {
  if (provider.provider === "deepseek") return true;
  try {
    return new URL(provider.baseUrl).hostname === "api.deepseek.com" || /^deepseek-/i.test(model);
  } catch {
    return /^deepseek-/i.test(model);
  }
}

function isGeminiSamplingDeprecated(provider: RuntimeProvider<string>, model: string): boolean {
  const id = model.toLowerCase();
  const geminiModel = provider.provider === "gemini" || id.startsWith("gemini-");
  if (!geminiModel) return false;
  return /^gemini-(?:[3-9]|\d{2,}|4-)/.test(id) || id === "gemini-helium" || id === "gemini-neon";
}

function shouldDisableDashScopeThinking(provider: RuntimeProvider<string>, model: string): boolean {
  if (!isDashScopeEndpoint(provider)) return false;
  return /^(?:qwen3\.[5-9]|qwen3-vl|qwen4)/i.test(model);
}

function isDashScopeEndpoint(provider: RuntimeProvider<string>): boolean {
  if (provider.provider === "dashscope") return true;
  try {
    const host = new URL(provider.baseUrl).hostname;
    return host === "dashscope.aliyuncs.com" || host.endsWith(".maas.aliyuncs.com");
  } catch {
    return false;
  }
}

function sanitizedUpstreamMessage(status: number, body: ChatCompletionResponse, apiKey: string): string {
  const raw = typeof body.error?.message === "string"
    ? body.error.message
    : typeof body.message === "string" ? body.message : "";
  let safe = raw;
  if (apiKey) safe = safe.split(apiKey).join("[redacted]");
  safe = safe
    .replace(/Bearer\s+[^\s,;]+/gi, "Bearer [redacted]")
    .replace(/\b(?:sk|key|gsk|xai)-?[A-Za-z0-9._-]{8,}\b/gi, "[redacted]")
    .replace(/\bAIza[A-Za-z0-9._-]{8,}\b/g, "[redacted]")
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 400);
  const lead = status === 401 || status === 403
    ? `模型服务拒绝了这次请求（HTTP ${status}）。请检查 API Key 或模型权限`
    : status === 429
      ? `模型服务请求过于频繁（HTTP 429）。请稍后重试`
      : status >= 500
        ? `模型服务暂时不可用（HTTP ${status}）。请稍后重试`
        : `模型请求失败（HTTP ${status}）`;
  return safe ? `${lead}：${safe}` : `${lead}。`;
}
