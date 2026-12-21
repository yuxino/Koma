import { config, type VisionProvider } from "../config/config.js";
import { getRuntimeProviders, type RuntimeProvider } from "./provider-runtime.js";
import {
  requestChatCompletion,
  type ChatCompletionContent,
  type ChatCompletionRequest
} from "./chat-completion.js";
import {
  detectTranscriptLanguage,
  needsSubtitleTranslation,
  originalCues,
  parseSubtitleLanguage,
  SUBTITLE_LANGUAGE_LABELS,
  type DetectedSubtitleLanguage,
  type SubtitleCue,
  type SubtitleLanguage
} from "../shared/subtitles.js";

const BATCH_SIZE = 40;

export interface TranslateSubtitlesInput {
  cues: readonly SubtitleCue[];
  targetLanguage: unknown;
  provider?: RuntimeProvider<VisionProvider>;
  signal?: AbortSignal;
}

export interface TranslatedSubtitles {
  sourceLanguage: DetectedSubtitleLanguage | null;
  targetLanguage: SubtitleLanguage;
  translated: boolean;
  empty: boolean;
  cues: SubtitleCue[];
}

interface TranslateDependencies {
  requestChatCompletion?: (request: ChatCompletionRequest) => Promise<ChatCompletionContent>;
}

export async function translateSubtitles(
  { cues, targetLanguage: rawTarget, provider = getRuntimeProviders().vision, signal }: TranslateSubtitlesInput,
  dependencies: TranslateDependencies = {}
): Promise<TranslatedSubtitles> {
  const targetLanguage = parseSubtitleLanguage(rawTarget);
  const sourceCues = originalCues(cues);
  if (!sourceCues.length) {
    return { sourceLanguage: null, targetLanguage, translated: false, empty: true, cues: [] };
  }

  const sourceLanguage = detectTranscriptLanguage(sourceCues);
  if (!needsSubtitleTranslation(sourceLanguage, targetLanguage)) {
    return { sourceLanguage, targetLanguage, translated: false, empty: false, cues: sourceCues };
  }

  const translatedTexts = provider.provider === "mock"
    ? sourceCues.map((cue) => mockTranslate(cue.text, targetLanguage))
    : await translateWithModel(sourceCues, targetLanguage, provider, signal, dependencies.requestChatCompletion || requestChatCompletion);

  return {
    sourceLanguage,
    targetLanguage,
    translated: true,
    empty: false,
    cues: sourceCues.map((cue, index) => ({
      ...cue,
      text: translatedTexts[index] || cue.text,
      originalText: cue.text
    }))
  };
}

async function translateWithModel(
  cues: readonly SubtitleCue[],
  targetLanguage: SubtitleLanguage,
  provider: RuntimeProvider<VisionProvider>,
  signal: AbortSignal | undefined,
  complete: (request: ChatCompletionRequest) => Promise<ChatCompletionContent>
): Promise<string[]> {
  if (!provider.apiKey || !provider.baseUrl || !provider.model) {
    throw Object.assign(new Error("翻译字幕需要可用的视觉/对话模型配置。"), { statusCode: 503 });
  }
  const output: string[] = [];
  for (let offset = 0; offset < cues.length; offset += BATCH_SIZE) {
    if (signal?.aborted) throw new DOMException("字幕翻译已取消。", "AbortError");
    const batch = cues.slice(offset, offset + BATCH_SIZE);
    const content = await complete({
      provider,
      userContent: buildTranslatePrompt(batch, targetLanguage, offset),
      temperature: 0.1,
      maxTokens: Math.max(config.visionMaxTokens, 2000),
      signal
    });
    const parsed = parseTranslatedBatch(content, batch.length);
    output.push(...parsed);
  }
  return output;
}

export function buildTranslatePrompt(cues: readonly SubtitleCue[], targetLanguage: SubtitleLanguage, offset = 0): string {
  const label = SUBTITLE_LANGUAGE_LABELS[targetLanguage];
  return [
    `Translate each subtitle cue into ${label.native} (${label.en}).`,
    "Return JSON only, with this exact shape: {\"cues\":[{\"i\":0,\"text\":\"...\"}]}",
    "Keep the same number of cues and the same order. Do not merge, split, drop, or add cues.",
    "Preserve meaning, names, and numbers. Do not add commentary or speaker labels.",
    "If a cue is already in the target language, return it unchanged.",
    JSON.stringify({
      cues: cues.map((cue, index) => ({ i: offset + index, text: cue.text }))
    })
  ].join("\n");
}

export function parseTranslatedBatch(content: ChatCompletionContent, expected: number): string[] {
  const raw = contentToText(content);
  const json = extractJson(raw);
  const record = json && typeof json === "object" && !Array.isArray(json) ? json as { cues?: unknown } : null;
  const list = Array.isArray(record?.cues) ? record.cues : Array.isArray(json) ? json : null;
  if (!list) throw Object.assign(new Error("字幕翻译结果无法解析。"), { statusCode: 502 });
  const texts = Array.from({ length: expected }, (_, index) => {
    const item = list[index];
    if (typeof item === "string") return item.trim();
    if (item && typeof item === "object" && typeof (item as { text?: unknown }).text === "string") {
      return String((item as { text: string }).text).trim();
    }
    return "";
  });
  if (!texts.some(Boolean)) throw Object.assign(new Error("字幕翻译结果无法解析。"), { statusCode: 502 });
  return texts;
}

function mockTranslate(text: string, targetLanguage: SubtitleLanguage): string {
  return `[${targetLanguage}] ${text}`;
}

function contentToText(content: ChatCompletionContent): string {
  if (typeof content === "string") return content;
  return content.map((part) => {
    if (typeof part === "string") return part;
    if (part && typeof part === "object" && "text" in part && typeof (part as { text?: unknown }).text === "string") {
      return (part as { text: string }).text;
    }
    return "";
  }).join("");
}

function extractJson(value: string): unknown {
  const trimmed = value.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try { return JSON.parse(trimmed.slice(start, end + 1)) as unknown; } catch { return null; }
    }
    return null;
  }
}
